// Conditional paired edge across one TCNT wrap, selected IC3/TOF and TIC1 consumer timing.
function wrapSweep(){
 const results=[];let witness=null,valid=0,under=0,other=0;
 for(let before of [4,16,32,64,128,256])for(let after of [4,16,32,64,128,256])for(let block of [0,20,60,120,240,480])for(let seed of [0,1,3]){
  let fall=-before,rise=after,t=fall,cap=65536-Math.ceil(before/4),count=seed,ic3=true,tof=false,toi=false,ic1=false,busy=block?"other":null,events=[],ic3n=0,tofn=0,trace=[];
  const at=(t,k)=>events.push({t,k});at(0,"wrap");at(rise,"rise");if(block)at(fall+block,"done");
  const tc=t=>(Math.floor(t/4)&65535);
  function dispatch(){if(busy)return;if(ic1){busy="ic1";at(t+40,"clear1");at(t+180,"consume");}else if(ic3){busy="ic3";ic3n++;at(t+21,"zero");at(t+27,"clearTOF");at(t+34,"enableTOF");at(t+39,"read");}else if(tof&&toi){busy="tof";tofn++;at(t+21,"clearTOF");at(t+25,"readTOF");}}
  let tc3=0,done=false;dispatch();
  while(!done&&events.length){events.sort((a,b)=>a.t-b.t||Number(!["wrap","rise"].includes(a.k))-Number(!["wrap","rise"].includes(b.k)));t=events[0].t;let same=events.filter(e=>e.t===t);events=events.filter(e=>e.t!==t);
   for(let e of same){trace.push([t,e.k,count]);switch(e.k){
    case "wrap":tof=true;break;case "rise":ic1=true;break;case "done":busy=null;break;
    case "zero":count=0;break;case "clearTOF":tof=false;break;case "enableTOF":toi=true;break;
    case "read":tc3=tc(t);at(t+7,"compare");break;case "compare":if(tc3<cap)at(t+9,"inc");else at(t+15,"done");break;
    case "inc":count=(count+1)&255;at(t+12,"done");break;
    case "readTOF":if(tc(t)<0x3f00)at(t+11,"inc");else at(t+17,"done");break;
    case "clear1":ic1=false;ic3=false;break;
    case "consume":{let corrected=(count-1)&255;let d={before,after,block,seed,count,corrected,ic3n,tofn};results.push(d);if(corrected===0)valid++;else if(corrected===255){under++;if(!witness&&seed===0&&block===0)witness={...d,trace:trace.slice()};}else other++;done=true;break;}
   }}if(!done)dispatch();
  }
 }
 return {cases:results.length,valid,under,other,unblockedZero:results.filter(x=>!x.block&&!x.seed).reduce((a,x)=>(a[x.corrected]=(a[x.corrected]??0)+1,a),{}),witness,byBlock:[0,20,60,120,240,480].map(block=>({block,valid:results.filter(x=>x.block===block&&x.corrected===0).length,under:results.filter(x=>x.block===block&&x.corrected===255).length,other:results.filter(x=>x.block===block&&![0,255].includes(x.corrected)).length}))};
}
console.log(JSON.stringify(wrapSweep(),null,2));
