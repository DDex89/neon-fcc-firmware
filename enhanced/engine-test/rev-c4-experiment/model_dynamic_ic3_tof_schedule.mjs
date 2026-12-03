// Conditional dynamic timer/capture schedule, not a full ECU emulator.
function runModel(){
 const E=2e6,groups=12,period=262144;
 const costs={5500:[1037,707,847,3817],6600:[1174,707,847,3817]};
 function sim(rpm,profile,arm,fallAngle,ocOffset,camOffset,origin){
  let deg=E*60/(rpm*360),start=origin+Math.ceil(20*deg)+100,end=Math.round(start+groups*180*deg),q=[],seq=0,t=origin,busy=null,idleSince=origin,last=origin;
  let f={ic1:false,ic3:false,tof:false,oc1:false,pai:false,oc4:false},mask={ic3:false,tof:false},cap1=null,cap3=null,count=0,baseCount=0,marks=new Map(),current=null,ic3read=0,tofread=0;
  let s={edges:0,reads:0,overwrite:0,clearUnread:0,badPair:0,ic3:0,ic3Repeat:0,tof:0,tofWrap:0,underflow:0,consumers:0,staleConsumer:0,pairedUnderflow:0,wrongConsumerPair:0,pai:0,oc1:0,oc4:0,dtc:0,shortGate:0,oc1Over:0,mainCycles:0,maxMainGap:0,maxReadLag:0,ic3Cycles:0,irqCycles:0},examples=[];
  const add=(time,kind,v={})=>{if(time<=end)q.push({time,kind,seq:seq++,...v})};
  const note=(kind,v)=>{if(examples.length<8)examples.push({kind,t:t-origin,...v})};
  const tc=()=>Math.floor(t/4)&65535;
  for(let g=0;g<groups;g++)for(let k=0;k<4;k++){let rise=Math.round(start+(g*180+k*20)*deg),id=g*4+k;add(Math.round(rise-fallAngle*deg),"fall",{id});add(rise,"rise",{id,k,rise})}
  for(let a=camOffset;a<groups*180;a+=720)for(let b of [0,210,360,510])if(a+b<groups*180)add(Math.round(start+(a+b)*deg),"pai");
  for(let g=0;g<groups;g++)add(Math.round(start+(g*180+139.6875)*deg),"oc4");
  for(let w=(Math.floor(origin/period)+1)*period;w<=end;w+=period)add(w,"wrap");
  add(start+ocOffset,"oc1");add(end,"end");
  let lastIC3=-1,ocStart=0,nextCompare=0,ocSpecial=false;
  function dispatch(){
   if(busy||t>=end)return;
   let k=["pai","ic1","oc1","oc4","ic3","tof"].find(k=>f[k]&&(!["ic3","tof"].includes(k)||mask[k]));
   if(!k)return;
   if(idleSince!==null){idleSince=null;}
   busy=k;
   if(k==="ic1"){current={start:t};add(t+20,"r1");add(t+30,"r3");add(t+40,"clear1");}
   else if(k==="ic3"){s.ic3++;if(lastIC3===cap3?.id)s.ic3Repeat++;lastIC3=cap3?.id;add(t+21,"zero");add(t+27,"clearTOF");add(t+34,"enableTOF");add(t+39,"readTC3");add(t+46,"compare3");}
   else if(k==="tof"){s.tof++;add(t+21,"clearTOF");add(t+25,"readTOF");}
   else if(k==="oc1"){s.oc1++;ocStart=t;ocSpecial=profile.startsWith("dtc-")&&s.oc1===3;if(ocSpecial)s.dtc++;add(t+25,"clearOC");add(t+30,"rearm");if(ocSpecial&&profile==="dtc-ccd")add(t+3264,"gate");else add(t+(ocSpecial?3926:profile==="light"?480:profile==="no-frame"?1444:2124),"done");}
   else{ s[k]++;f[k]=false;add(t+(k==="pai"?150:160),"done");}
  }
  let busyFrom=origin,chainFrom=origin;
  while(q.length){
   q.sort((a,b)=>a.time-b.time||a.seq-b.seq);let next=q[0].time,dt=next-last;
   if(busy){s.irqCycles+=dt;if(busy==="ic3")s.ic3Cycles+=dt;}else{s.mainCycles+=dt;s.maxMainGap=Math.max(s.maxMainGap,last-chainFrom);chainFrom=next;}
   last=next;t=next;let same=[];while(q.length&&q[0].time===t)same.push(q.shift());
   const hw=["rise","fall","wrap","oc1","pai","oc4"];same.sort((a,b)=>Number(!hw.includes(a.kind))-Number(!hw.includes(b.kind))||a.seq-b.seq);
   for(let e of same)switch(e.kind){
    case "fall":cap3={id:e.id,tc:tc(),time:t};f.ic3=true;break;
    case "rise":s.edges++;if(cap1&&marks.get(cap1.id)==="unread"){marks.set(cap1.id,"overwrite");s.overwrite++;note("overwrite",{id:cap1.id,new:e.id})}cap1={...e,tc:tc()};marks.set(e.id,"unread");f.ic1=true;break;
    case "wrap":f.tof=true;s.tofWrap++;break;
    case "oc1":case "pai":case "oc4":f[e.kind]=true;break;
    case "r1":if(!cap1||marks.get(cap1.id)!=="unread")throw Error("duplicate read");current.ev=cap1;marks.set(cap1.id,"read");s.reads++;s.maxReadLag=Math.max(s.maxReadLag,t-cap1.rise);add(current.start+costs[rpm][cap1.k],"done");if(arm&&cap1.k===3)add(current.start+arm,"arm3");if(arm&&cap1.k===0)add(current.start+180,"consume");if(arm&&cap1.k===1)add(current.start+100,"disable");break;
    case "r3":if(cap3?.id!==current.ev.id){s.badPair++;note("badPair",{rise:current.ev.id,fall:cap3?.id})}break;
    case "clear1":if(cap1&&marks.get(cap1.id)==="unread"){marks.set(cap1.id,"clearUnread");s.clearUnread++;note("clearUnread",{id:cap1.id})}f.ic1=false;f.ic3=false;break;
    case "arm3":f.ic3=false;mask.ic3=true;break;
    case "consume":if(mask.ic3){s.consumers++;let borrow=Number(cap1.tc<cap3.tc);if(cap1.id!==cap3.id)s.wrongConsumerPair++;if(borrow&&count===0){s.underflow++;if(cap1.id===cap3.id)s.pairedUnderflow++;note("underflow",{rise:cap1.id,fall:cap3.id})}let expected=Math.floor(cap1.rise/period)-Math.floor(cap3.time/period);if(count!==expected)s.staleConsumer++;count=(count-borrow)&255;count>>=2;}mask.tof=false;f.ic3=false;break;
    case "disable":mask.ic3=false;mask.tof=false;f.ic3=false;break;
    case "zero":count=0;break;
    case "clearTOF":f.tof=false;break;
    case "enableTOF":mask.tof=true;break;
    case "readTC3":ic3read=tc();break;
    case "compare3":if(ic3read<cap3.tc)add(t+9,"inc3");else add(t+15,"done");break;
    case "inc3":count=(count+1)&255;add(t+12,"done");break;
    case "readTOF":tofread=tc();if(tofread<0x3f00)add(t+11,"incTOF");else add(t+17,"done");break;
    case "incTOF":count=(count+1)&255;add(t+12,"done");break;
    case "clearOC":f.oc1=false;break;
    case "rearm":nextCompare=(Math.floor(t/4)+953)*4;add(nextCompare,"oc1");break;
    case "gate":if(f.ic1){s.shortGate++;add(ocStart+3614,"done")}else add(ocStart+3958,"done");break;
    case "done":if(busy==="oc1"&&t>=nextCompare)s.oc1Over++;busy=null;current=null;break;
   }
   dispatch();
  }
  if(busy)s.maxMainGap=Math.max(s.maxMainGap,end-chainFrom);
  let unread=[...marks.values()].filter(x=>x==="unread").length;
  if(s.edges!==s.reads+s.overwrite+s.clearUnread+unread||s.mainCycles+s.irqCycles!==end-origin)throw Error("accounting");
  return {...s,unread,horizon:end-origin,examples};
 }
 let summary=[],witnesses=[];
 for(let rpm of [5500,6600])for(let profile of ["light","no-frame","normal","dtc-ccd","dtc-C"])for(let arm of [0,100,500]){
  let a={rpm,profile,arm,scenarios:0,lossScenarios:0,pairScenarios:0,underflow:0,staleConsumer:0,pairedUnderflow:0,wrongConsumerPair:0,consumers:0,ic3:0,ic3Repeat:0,ic3Cycles:0,mainCycles:0,horizon:0,overwrite:0,clearUnread:0,unread:0,dtc:0,oc1Over:0,shortGate:0,maxMainGap:0,maxReadLag:0,tof:0,tofWrap:0};
  for(let fall of [5,10])for(let oc of [0,600,1800,3000])for(let cam of [0,30,90])for(let origin of [0,262144-Math.ceil(20*E*60/(rpm*360))-100+Math.round(3*E*60/(rpm*360))]){
   let z=sim(rpm,profile,arm,fall,oc,cam,origin);a.scenarios++;a.lossScenarios+=+(z.overwrite+z.clearUnread>0);a.pairScenarios+=+(z.badPair>0);
   for(let k of ["underflow","pairedUnderflow","wrongConsumerPair","staleConsumer","consumers","ic3","ic3Repeat","ic3Cycles","mainCycles","horizon","overwrite","clearUnread","unread","dtc","oc1Over","shortGate","tof","tofWrap"])a[k]+=z[k];
   for(let k of ["maxMainGap","maxReadLag"])a[k]=Math.max(a[k],z[k]);
   if(z.underflow&&witnesses.length<8)witnesses.push({rpm,profile,arm,fall,oc,cam,origin,z});
  }summary.push(a);
 }
 return {summary,witnesses};
}
console.log(JSON.stringify(runModel(),null,2));
