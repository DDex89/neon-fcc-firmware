// Refined TIC1 queue: selected PAI max and TOC1 rearm from TCNT.
// node model_tic1_capture_queue_rearm.mjs
function runModel(){
 const E=2000000,groups=24;
 // E cycles including nominal 12-cycle interrupt entry. Trace maxima,
 // not simultaneous reachable paths. Other sources are synthetic.
 const durations={5500:{cut:[1037,1008,1047,4307],normal:[1037,707,847,3817]},6600:{cut:[1174,1008,1047,4307],normal:[1174,707,847,3817]}};
 const profiles=[{name:"IC1-only",pai:0,oc1:0,oc4:0,mask:0},{name:"ready-short-envelope",pai:150,oc1:1678,oc4:96,mask:112},{name:"CCD-wait-envelope",pai:150,oc1:2124,oc4:160,mask:112}];
 function sim(rpm,mode,p,camOffset,ocOffset,fallAngle,priority,origin=0){
  let degree=E*60/(rpm*360),start=origin+Math.ceil(20*degree)+100,stop=Math.round(start+groups*180*degree),q=[],seq=0,t=origin,busy=false,flag=null,ic1=null,ic3=null,pending={},current=null;
  let stat={edges:0,reads:0,overwrite:0,clearUnread:0,duplicateRead:0,badPair:0,phaseLabelMismatch:0,completed:0,maxStartLag:0,maxReadLag:0,maxClearLag:0,maxFinishLag:0,overNext:0,paiServed:0,oc1Served:0,oc4Served:0,maskServed:0,mainIdle:0};
  let marks=new Map(),examples=[],lastEnd=origin;
  function note(kind,e){if(examples.length<6)examples.push({kind,t,...e})}
  function at(time,kind,v={}){q.push({time,kind,seq:seq++,...v})}
  for(let g=0;g<groups;g++)for(let k=0;k<4;k++){let id=g*4+k,rise=Math.round(start+(g*180+k*20)*degree),next=Math.round(start+(g*180+(k===3?180:(k+1)*20))*degree);at(Math.round(rise-fallAngle*degree),"fall",{id});at(rise,"rise",{id,k,rise,next})}
  if(p.pai)for(let a=camOffset;a<groups*180;a+=720)for(let b of [0,210,360,510])if(a+b<groups*180)at(Math.round(start+(a+b)*degree),"pai");
  // First OC1 stimulus synthetic. Later matches rearm from TCNT read at entry +30 cycles.
  if(p.oc1&&start+ocOffset<stop)at(start+ocOffset,"oc1");
  // Synthetic OC4 stimulus around 79.6875 degrees after phase 3.
  if(p.oc4)for(let g=0;g<groups;g++)at(Math.round(start+(g*180+60+79.6875)*degree),"oc4");
  if(p.mask)for(let u=start+ocOffset+37;u<stop;u+=21504)at(u,"mask");
  function dispatch(){
   if(busy)return;
   let order=priority==="oc1-promoted"?["oc1","ic1","oc4","pai"]:["pai","ic1","oc1","oc4"];
   let k=order.find(x=>x==="ic1"?flag!==null:pending[x]);
   if(!k)return;
   busy=true;
   if(k==="ic1"){
    current={start:t,event:null};at(t+20,"read1");at(t+30,"read3");at(t+40,"clear");
   }else{
    delete pending[k];stat[k+"Served"]++;if(k==="oc1"){let next=(Math.floor((t+30)/4)+953)*4;if(next<stop)at(next,"oc1");}at(t+p[k],"doneOther")
   }
  }
  while(q.length){
   q.sort((a,b)=>a.time-b.time||a.seq-b.seq);t=q[0].time;
   let same=[];while(q.length&&q[0].time===t)same.push(q.shift());
   // Edge-first tie convention: real sub-cycle collision remains open.
   same.sort((a,b)=>Number(!["rise","fall","pai","oc1","oc4"].includes(a.kind))-Number(!["rise","fall","pai","oc1","oc4"].includes(b.kind))||a.seq-b.seq);
   for(let e of same){
    switch(e.kind){
     case "fall":ic3=e;break;
     case "rise":
      stat.edges++;if(ic1&&marks.get(ic1.id)==="unread"){marks.set(ic1.id,"overwrite");stat.overwrite++;note("overwrite",{lost:ic1.id,new:e.id})}
      ic1=e;flag=e.id;marks.set(e.id,"unread");break;
     case "pai":case "oc1":case "oc4":pending[e.kind]=true;break;
     case "mask":if(!busy&&flag===null&&!Object.values(pending).some(Boolean)){busy=true;stat.maskServed++;at(t+p.mask,"doneOther")}break;
     case "read1":
      if(!ic1)throw Error("empty capture");
      if(marks.get(ic1.id)!=="unread"){stat.duplicateRead++;note("duplicate",{id:ic1.id})}
      else {stat.reads++;marks.set(ic1.id,"read")}
      current.event=ic1;stat.maxStartLag=Math.max(stat.maxStartLag,current.start-ic1.rise);stat.maxReadLag=Math.max(stat.maxReadLag,t-ic1.rise);
      at(current.start+durations[rpm][mode][ic1.k],"doneIC");break;
     case "read3":
      if(!ic3||ic3.id!==current.event.id){stat.badPair++;note("badPair",{rise:current.event.id,fall:ic3?.id??null})}break;
     case "clear":
      if(ic1&&marks.get(ic1.id)==="unread"){marks.set(ic1.id,"clearUnread");stat.clearUnread++;note("clearUnread",{lost:ic1.id,read:current.event.id})}
      flag=null;stat.maxClearLag=Math.max(stat.maxClearLag,t-current.event.rise);break;
     case "doneIC":
      stat.completed++;stat.maxFinishLag=Math.max(stat.maxFinishLag,t-current.event.rise);stat.overNext+=Number(t>current.event.next);current=null;busy=false;break;
     case "doneOther":busy=false;break;
    }
   }
   dispatch();
  }
  if(flag!==null||busy||stat.edges!==stat.reads+stat.overwrite+stat.clearUnread||stat.duplicateRead)throw Error("capture conservation");
  return {stat,examples};
 }
 let summary=[],witnesses=[];
 for(let rpm of [5500,6600])for(let mode of ["normal","cut"])for(let p of profiles){
  let agg={rpm,mode,profile:p.name,scenarios:0,lossScenarios:0,pairScenarios:0,overwrite:0,clearUnread:0,badPair:0,maxReadLag:0,maxClearLag:0,maxFinishLag:0,overNext:0};
  for(let cam of [0,10,30,60,90,120,150])for(let oc of [0,200,600,1000,1800,3000])for(let fall of [5,10])for(let priority of ["pai-promoted","oc1-promoted"])for(let origin of [0,262130]){
   let r=sim(rpm,mode,p,cam,oc,fall,priority,origin),s=r.stat;agg.scenarios++;agg.lossScenarios+=Number(s.overwrite+s.clearUnread>0);agg.pairScenarios+=Number(s.badPair>0);for(let k of ["overwrite","clearUnread","badPair","overNext"])agg[k]+=s[k];for(let k of ["maxReadLag","maxClearLag","maxFinishLag"])agg[k]=Math.max(agg[k],s[k]);if(r.examples.length&&witnesses.filter(x=>x.rpm===rpm&&x.mode===mode&&x.profile===p.name).length<1)witnesses.push({rpm,mode,profile:p.name,cam,oc,fall,priority,origin,...r});
  }
  summary.push(agg);
 }
 const baseline=sim(6600,"cut",profiles[0],0,0,10,"pai-promoted");
 if(baseline.stat.overwrite||baseline.stat.clearUnread||baseline.stat.badPair||baseline.stat.edges!==96||!baseline.stat.overNext)throw Error("baseline");
 return {assumptions:{E,groups,durations,profiles,read1:20,read3:30,clear:40,notes:"Finite sensitivity model: preassigned phases, trace maxima independent, IC3 falling edges 5/10 degrees before IC1, IC3 IRQ not modeled; OC1 rearm uses TCNT read at +30 cycles, selected PAI max=150 cycles, OC1 costs are conditional upper envelopes, not measured or jointly reachable, PAI phase effects and actual compare deadlines excluded. Main masks only start on idle release. Tie edge-first."},baseline,summary,witnesses};
}
console.log(JSON.stringify(runModel(),null,2));
