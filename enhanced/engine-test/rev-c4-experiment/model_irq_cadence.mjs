// FCC phase-continuity sensitivity model. NOT a full ROM emulator or WCET proof.
// node model_irq_cadence.mjs
// Phase positions from docs/en/engine_control.md; timer arithmetic/priority
// from toc4-timing-audit.md. All ISR durations are explicit synthetic fixtures.
// Preserve original ROM; no patch or hardware readiness claim.
function runModel(){
const E=2000000, DIV=4, WRAP=65536*DIV, GROUPS=12;
const profiles=[
 {name:"short-fixture",ic:[240,240,240,1000],write:220,consume:850,oc1:180,pai:100,oc4:100,masked:112},
 {name:"long-fixture",ic:[450,450,450,2400],write:400,consume:2100,oc1:480,pai:160,oc4:100,masked:112},
 {name:"overload-fixture",ic:[750,750,750,6500],write:900,consume:6000,oc1:900,pai:220,oc4:100,masked:112}
];
function sim(rpm,profile,offset,accel=0,origin=0){
 const queue=[],pending={},stats={program:0,consumers:0,previous:0,stale:0,missing:0,future:0,lateProgram:0,clearedNew:0,clearedOld:0,captureOverwrite:0,phase0Missing:0,oc4:0,maxCompareLatency:0,maxCaptureLatency:0,maxSampleAge:0,wrapTargets:0,wrapPeriod:0,duplicateSamples:0,repeatUsed:0,wrongPhase0:0,oc1:0,pai:0};
 let seq=0,t=origin,busy=false,token=0,armed=null,flag=null,sample=null,phase0=null,phase0Group=null,example=null;
 const at=(time,type,v={})=>{queue.push({time,type,seq:seq++,...v})};
 let pos=origin+160, groupTime=[];
 for(let g=0;g<GROUPS;g++){let rate=rpm*(1+accel*g/(GROUPS-1)),degree=E*60/(rate*360);groupTime[g]=pos;for(let k=0;k<4;k++){let capture=Math.round(pos+20*k*degree);at(capture,"ic",{g,k,capture})}pos+=180*degree}
 let stop=Math.round(pos);
 // Cam intervals per 720 crank degrees: 210/150/150/210. Map angle to
 // time using the selected piecewise constant speed for each group.
 for(let base=offset;base<GROUPS*180;base+=720)for(let angle of [base,base+210,base+360,base+510]){let g=Math.floor(angle/180);if(g<GROUPS){let rate=rpm*(1+accel*g/(GROUPS-1));at(Math.round(groupTime[g]+(angle%180)*E*60/(rate*360)),"pai")}}at(origin+offset*17+10,"oc1");for(let n=origin+offset*13+40;n<stop;n+=21500)at(n,"mainMask");
 const mod=n=>((n%65536)+65536)%65536;
 function dispatch(){
  if(busy)return;
  let kind=["pai","ic","oc1","oc4","mainMask"].find(k=>pending[k]);if(!kind)return;
  const event=pending[kind];delete pending[kind];busy=true;
  if(kind==="ic"){
   const latency=t-event.capture;stats.maxCaptureLatency=Math.max(stats.maxCaptureLatency,latency);
   if(event.k===0){phase0=event.capture;phase0Group=event.g}
   if(event.k===3){
    if(phase0===null)stats.phase0Missing++;
    else {
     if(phase0Group!==event.g)stats.wrongPhase0++;
     let edge=Math.floor(event.capture/DIV),prior=Math.floor(phase0/DIV),p=mod(edge-prior),d=Math.floor(((2*p)%65536*170+128)/256);
     if(p>=32768)stats.wrapPeriod++;
     if(mod(edge)+d>=65536)stats.wrapTargets++;
     at(t+profile.write,"program",{g:event.g,target:mod(edge+d),ideal:(edge+d)*DIV});
     at(t+profile.consume,"consume",{g:event.g});
    }
   }
   at(t+profile.ic[event.k],"done");
  }else if(kind==="oc4"){
   const ev=event;stats.oc4++;stats.maxCompareLatency=Math.max(stats.maxCompareLatency,t-ev.time);
   flag=null;at(t+65,"sample",{g:ev.g,match:ev.time,repeat:ev.repeat});at(t+profile.oc4,"done");
  }else if(kind==="oc1"){
   stats.oc1++;at((Math.floor((t+24)/DIV)+953)*DIV,"oc1");at(t+profile.oc1,"done");
  }else if(kind==="pai"){stats.pai++;at(t+profile.pai,"done")}
  else at(t+profile.masked,"done");
 }
 while(queue.length){
  queue.sort((a,b)=>a.time-b.time||a.seq-b.seq);t=queue[0].time;if(t>=stop)break;
  let same=[];while(queue.length&&queue[0].time===t)same.push(queue.shift());
  for(let ev of same){
   switch(ev.type){
   case "ic":if(pending.ic)stats.captureOverwrite++;pending.ic=ev;break;
   case "pai":case "oc1":case "mainMask":pending[ev.type]=ev;break;
   case "done":busy=false;break;
   case "program":{
    stats.program++;let n=Math.floor(t/DIV),delta=mod(ev.target-mod(n));if(delta===0)delta=65536;
    const match=(n+delta)*DIV;token++;armed={g:ev.g,token};
    if(match!==ev.ideal)stats.lateProgram++;
    at(match,"match",{g:ev.g,token,repeat:0});at(t+6,"clear",{g:ev.g});break;
   }
   case "match":
    if(ev.token!==token)break;
    flag=ev;pending.oc4=ev;at(t+WRAP,"match",{g:ev.g,token,repeat:ev.repeat+1});break;
   case "clear":
    if(flag){if(flag.g===ev.g)stats.clearedNew++;else stats.clearedOld++;flag=null;delete pending.oc4}
    break;
   case "sample":sample={g:ev.g,time:t,match:ev.match,repeat:ev.repeat};if(ev.repeat)stats.duplicateSamples++;break;
   case "consume":
    if(ev.g===0)break;
    stats.consumers++;
    if(!sample){stats.missing++}
    else {stats.maxSampleAge=Math.max(stats.maxSampleAge,t-sample.time);if(sample.g===ev.g-1){stats.previous++;if(sample.repeat)stats.repeatUsed++;}else if(sample.g<ev.g-1)stats.stale++;else stats.future++}
    if((!sample||sample.g!==ev.g-1)&&!example)example={g:ev.g,consume:t,sample:sample&&{...sample}};
    break;
   }
  }
  dispatch();
 }
 if(stats.previous+stats.stale+stats.missing+stats.future!==stats.consumers)throw Error("classification");
 return {...stats,example};
}
const aggregate={},examples=[];
for(let p of profiles){let a={scenarios:0,program:0,consumers:0,previous:0,stale:0,missing:0,future:0,lateProgram:0,clearedNew:0,clearedOld:0,captureOverwrite:0,phase0Missing:0,oc4:0,wrapPeriod:0,wrapTargets:0,duplicateSamples:0,repeatUsed:0,wrongPhase0:0,maxCompareLatency:0,maxCaptureLatency:0,maxSampleAge:0};for(let rpm of [100,150,200,400,800,1500,3000,4500,5500,6000,6500,6600])for(let offset of [0,10,30,60,90,120,150])for(let accel of [0,.1,-.1])for(let origin of [0,262130]){let s=sim(rpm,p,offset,accel,origin);a.scenarios++;for(let k in a)if(k!=="scenarios"){if(k.startsWith("max"))a[k]=Math.max(a[k],s[k]);else a[k]+=s[k]}if(s.example&&examples.filter(x=>x.profile===p.name).length<3)examples.push({profile:p.name,rpm,offset,accel,origin,...s})}aggregate[p.name]=a}
let selected=[100,150,200,400,800,3000,6000,6600].map(rpm=>{let p=profiles[0],s=sim(rpm,p,30,0,262130);return {rpm,delayDeg:60*2*170/256,...s}});
return {assumptions:{E,DIV,groups:GROUPS,profiles,phaseAngles:[0,20,40,60],groupDegrees:180,notes:"Synthetic durations, already synchronized phases. PAI intervals 210/150/150/210 crank degrees with swept offset, no resync side effects; IC3/TOF/coil IRQ not modeled; pending compare flag, IC1 capture overwrite and nonpreemptive CPU modeled. Not hardware WCET."},aggregate,examples,selected};
}
console.log(JSON.stringify(runModel(),null,2));
