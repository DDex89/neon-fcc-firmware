import {machine} from './verify_fcc_binary_isr.mjs';

export function audit(machine){
 const fixture=op=>({chunks:[{start:0xffee,bytes:[0x90,0]},{start:0x9000,bytes:[0x18,0xce,0x91,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},{start:0x9100,bytes:Array(8).fill(0)},{start:0x8000,bytes:[op,1]},{start:0xfff2,bytes:[0x82,0,0x82,0]},{start:0xfff0,bytes:[0x82,0]},{start:0x8200,bytes:[0x3b]}]});
 let cases=0,checks=0;const ck=(v,m)=>{checks++;if(!v)throw Error(m)};
 const equal=(a,b)=>["a","b","x","y","sp","pc","cc"].every(k=>a[k]===b[k]);
 const frame=(q,i)=>[0x01,0x80,0xbc,0x9a,0x78,0x56,0x12,0x34,i.cc].every((v,k)=>q.m[(i.sp-k)&65535]===v);
 for(const op of [0x3e,0xcf]){
  const q=machine(fixture(op));
  for(let cc=0;cc<256;cc++)for(const vector of [0xfff0,0xfff2,0xfff4])for(const delay of [0,1,37]){
   const i={a:0x12,b:0x34,x:0x5678,y:0x9abc,sp:0x4ff,cc,pc:0x8000};q.start(i.pc,i);q.m[i.sp+1]=0xa5;q.m[i.sp-9]=0x5a;q.tick();cases++;
   const wai=op===0x3e,stop=op===0xcf&&!(cc&128),mode=wai?"wait":stop?"stop":"running",post={...i,pc:0x8001,sp:i.sp-(wai?9:0)};
   ck(q.getPowerMode()===mode&&equal(q.state(),post),"entry state");ck(q.clock()===(wai?12:2),"entry cost");
   if(wai)ck(frame(q,i),"WAI frame");
   if(mode!=="running"){let thrown=false;try{q.tick()}catch(e){thrown=String(e).includes("CPU suspended")}ck(thrown&&equal(q.state(),post),"suspended execution");}
   if(wai){q.advanceWait(delay);ck(q.clock()===12+delay&&equal(q.state(),post),"WAIT elapsed");}
   else {let thrown=false;try{q.advanceWait(delay)}catch{thrown=true}ck(thrown&&q.clock()===2,"non-WAIT elapsed rejected");}
   const xirq=vector===0xfff4,admitted=(!stop||vector!==0xfff0)&&!(cc&(xirq?64:16)),woke=stop&&xirq;
   ck(q.enterInterrupt(vector)===admitted,"interrupt admission");const cost=(wai?12+delay:2)+(admitted?(wai?2:12):0);
   ck(q.clock()===cost,"wake cost");ck(q.getPowerMode()===(admitted||woke?"running":mode),"wake state");
   if(admitted){const now=q.state();ck(now.pc===0x8200&&now.sp===i.sp-9&&now.cc===(cc|16|(xirq?64:0)),"interrupt frame depth and flags");ck(frame(q,i),"interrupt frame bytes");q.tick();ck(equal(q.state(),{...i,pc:0x8001}),"RTI context");ck(q.clock()===cost+12,"RTI cycles");}
   else ck(equal(q.state(),post),"masked state");
   ck(q.m[i.sp+1]===0xa5&&q.m[i.sp-9]===0x5a,"stack canaries");
  }
 }
 // RTI cannot set X from software-written stacked CCR when X is already zero.
 const rt=machine(fixture(0x3e));for(const liveX of [0,64])for(const savedX of [0,64]){
  rt.start(0x8200,{cc:liveX,sp:0x4f6});rt.m.set([savedX,0x34,0x12,0x56,0x78,0x9a,0xbc,0x80,1],0x4f7);rt.tick();cases++;
  ck(rt.state().cc===(liveX&savedX)&&rt.state().pc===0x8001&&rt.state().sp===0x4ff,"RTI X latch");
 }
 return {cases,checks};
}

console.log(JSON.stringify(audit(machine),null,2));
