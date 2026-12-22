import {machine} from './verify_fcc_binary_isr.mjs';
// Ordinary synthetic CPU reset epochs and independent clock bookkeeping.
// The external accumulator is a test oracle, not a hardware reset model.
export function auditResetEpochs(machine){
 let cases=0,checks=0,callbacks=0;
 const ck=(v,m)=>{checks++;if(!v)throw Error(m);};
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const fixture={cpuOnly:true,chunks:[{start:0x2000,bytes:[1,0x3e,1]},{start:0x2100,bytes:[1,0x3e,1]},{start:0x2200,bytes:[1,0x3e,1]},{start:0x2300,bytes:[1,0x3e,1]},{start:0xfffa,bytes:[0x23,0,0x22,0,0x21,0]}]};
 const causes=[['external',0x2100,0xfffe],['por',0x2100,0xfffe],['clockMonitor',0x2200,0xfffc],['cop',0x2300,0xfffa]];
 let q,local,absolute,epochs,trace;
 q=machine(fixture,{afterCycles:(m,total,cost,meta)=>{
  if(meta.kind==='cpuReset'){epochs++;local=0;}
  ck(total===local+cost&&q.clock()===total,'local epoch continuity');
  local=total;absolute+=cost;trace.push([meta.kind,total,cost,absolute,epochs]);callbacks++;
 }});
 for(const [cause,target] of causes)for(const wait of [0,1,17,64])for(let cc=0;cc<256;cc++){
  const seed={a:cc,b:255-cc,x:cc*257,y:65535-cc*257,sp:0x4ff,cc};
  local=0;absolute=0;epochs=0;trace=[];q.start(0x2000,seed);q.m[0x3000]=0xa5;cases++;
  let expected=[],abs=0,epoch=0;
  const add=(kind,total,cost)=>{abs+=cost;expected.push([kind,total,cost,abs,epoch]);};
  for(let cycle=0;cycle<3;cycle++){
   const entry=cycle?target:0x2000,base=cycle?3:0;
   q.tick();add('instruction',base+2,2);
   q.tick();add('instruction',base+14,12);
   q.advanceWait(wait);if(wait)add('wait',base+14+wait,wait);
   ck(q.getPowerMode()==='wait'&&q.state().pc===entry+2,'ordinary WAIT');
   q.resetCPU(cause,seed);epoch++;add('cpuReset',3,3);
   ck(eq(q.state(),{a:seed.a,b:seed.b,x:seed.x,y:seed.y,sp:seed.sp,pc:target,cc:cc|0xd0,steps:0}),'reset state');
   ck(q.getPowerMode()==='running'&&!q.isIRQDeferred()&&q.clock()===3,'reset boundary');
   ck(q.m[0x3000]===0xa5,'fixture data retained');
  }
  q.tick();add('instruction',5,2);
  ck(q.state().pc===target+1&&q.state().steps===1,'first ordinary instruction');
  ck(eq(trace,expected),'complete callback chronology');
  ck(absolute===53+3*wait&&epochs===3&&local===5,'independent elapsed accounting');
 }
 return {cases,checks,callbacks,failures:0,scope:'synthetic reset epochs and independent modeled elapsed bookkeeping, not physical reset time'};
}
console.log(JSON.stringify(auditResetEpochs(machine),null,2));
