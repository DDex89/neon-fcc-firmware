import {machine} from './verify_fcc_binary_isr.mjs';
// Toy clock consumer with ordinary WAIT/resume and word transfer.
// Not a device register model, pin sampler, or physical bus timing test.
export function auditClockPartition(machine){
 let cases=0,checks=0,events=0;
 const ck=(v,m)=>{checks++;if(!v)throw Error(m);};
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const fixture={cpuOnly:true,chunks:[{start:0x2000,bytes:[1,0x3e,0xfc,0x30,0,0xfd,0x30,2,1]},{start:0xfff2,bytes:[0x21,0]},{start:0x2100,bytes:[0x3b]}]};
 let q,elapsed,origin,period,marks,trace,reads;
 q=machine(fixture,{
  afterCycles:(m,total,cost,meta)=>{
   ck(total===elapsed+cost&&q.clock()===total,'callback clock continuity');
   for(let i=elapsed+1;i<=total;i++)if((origin+i)%period===0)marks.push(i);
   elapsed+=cost;trace.push([meta.kind,total,cost]);events++;
  },
  readWord:(p,m,t)=>{if(p!==0x3000)return undefined;
   reads.push([t.start,t.end,t.cost,elapsed]);return (origin+elapsed)&65535;
  }
 });
 for(const start of [0,65530])for(const interval of [1,3,17])for(const delay of [0,1,2,7,31,64])for(let cc=0;cc<256;cc++){
  if(cc&16)continue;
  const initial={a:0x12,b:0x34,x:0x4567,y:0x89ab,sp:0x4ff,cc};
  const partitions=[[delay],Array(delay).fill(1),[Math.floor(delay/2),0,delay-Math.floor(delay/2)]];
  let reference=null;
  for(const parts of partitions){
   elapsed=0;origin=start;period=interval;marks=[];trace=[];reads=[];
   q.m[0x3002]=0x55;q.m[0x3003]=0xaa;q.start(0x2000,initial);cases++;
   q.tick();q.tick();ck(q.getPowerMode()==='wait'&&elapsed===14,'wait entry');
   for(const n of parts)q.advanceWait(n);
   ck(elapsed===14+delay&&q.getPowerMode()==='wait','elapsed wait');
   ck(q.enterInterrupt(0xfff2),'ordinary wake');q.tick();
   ck(q.state().pc===0x2002&&q.state().sp===initial.sp&&q.state().cc===cc&&elapsed===28+delay,'resume');
   q.tick();q.tick();q.tick();
   const sample=(origin+28+delay)&65535,end=40+delay,st=q.state();
   ck(eq(reads,[[28+delay,33+delay,5,28+delay]]),'word read snapshot');
   ck(st.a*256+st.b===sample&&q.m[0x3002]*256+q.m[0x3003]===sample,'word transfer');
   ck(st.x===initial.x&&st.y===initial.y&&st.sp===initial.sp&&st.pc===0x2009&&st.steps===6,'final context');
   ck(st.cc===((cc&0xf1)|(sample===0?4:0)|(sample&32768?8:0)),'final CCR');
   ck(elapsed===end&&q.clock()===end,'final clock');
   const expected=Array.from({length:end},(_,i)=>i+1).filter(i=>(origin+i)%period===0);
   ck(eq(marks,expected),'toy clock marks');
   ck(eq(trace.filter(e=>e[0]!=='wait'),[['instruction',2,2],['instruction',14,12],['irq',16+delay,2],['instruction',28+delay,12],['instruction',33+delay,5],['instruction',38+delay,5],['instruction',40+delay,2]]),'non-WAIT timeline');
   const result={st,elapsed,marks,reads};if(reference===null)reference=result;else ck(eq(reference,result),'partition equivalence');
  }
 }
 return {cases,checks,events,failures:0,scope:'toy clock consumer, WAIT partition equivalence and ordinary word snapshot; no physical timing'};
}
console.log(JSON.stringify(auditClockPartition(machine),null,2));
