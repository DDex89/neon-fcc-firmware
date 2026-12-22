import {machine} from './verify_fcc_binary_isr.mjs';

export function auditBoundary(machine){
 let cases=0,checks=0;const ck=(v,msg)=>{checks++;if(!v)throw Error(msg)};
 const fixture=(seq,extra=[])=>({cpuOnly:true,chunks:[{start:0x8000,bytes:seq},{start:0xfff2,bytes:[0x82,0,0x83,0]},{start:0x8200,bytes:[0x3b]},{start:0x8300,bytes:[0x3b]},...extra]});
 const i={a:0,b:0x34,x:0x5678,y:0x9abc,sp:0x4ff};
 const same=(a,b)=>["a","b","x","y","sp","cc","pc"].every(k=>a[k]===b[k]);
 for(const first of [0x0e,0x06])for(const follow of [0x01,0x0f,0x3e,0x06,0x0e]){
  const q=machine(fixture([first,follow,1]));
  for(let cc=0;cc<256;cc++)for(const a of [0,16,64,80,128,144,255]){
   q.start(0x8000,{...i,a,cc});q.tick();cases++;
   const post=q.state(),def=!!(cc&16)&&!(post.cc&16);
   ck(q.isIRQDeferred()===def,"CLI/TAP deferred state");
   const allow=!(post.cc&16)&&!def;
   ck(q.enterInterrupt(0xfff2)===allow,"first boundary admission");
   if(allow){q.tick();ck(same(q.state(),post),"first IRQ return");}
   else ck(same(q.state(),post),"masked boundary unchanged");
   q.tick();const second=q.state(),newDef=(follow===6||follow===14)&&!!(post.cc&16)&&!(second.cc&16);
   ck(q.isIRQDeferred()===newDef,"second instruction delay");
   const waiting=follow===0x3e,admit=!(second.cc&16)&&!newDef;
   ck(q.enterInterrupt(0xfff2)===admit,"second boundary admission");
   if(admit){ck(q.state().sp===i.sp-9,"single IRQ frame");q.tick();ck(q.state().sp===i.sp&&q.state().pc===0x8002&&q.state().cc===second.cc,"IRQ RTI");}
   else ck(q.state().sp===i.sp-(waiting?9:0),"no extra stack");
  }
 }
 const rt=machine(fixture([1]));
 for(let cc=0;cc<256;cc++){rt.start(0x8000,{...i,cc});if(cc&16)continue;cases++;
  ck(rt.enterInterrupt(0xfff2),"initial IRQ");rt.tick();ck(!rt.isIRQDeferred(),"RTI no delay");ck(rt.enterInterrupt(0xfff2),"consecutive IRQ after RTI");rt.tick();ck(rt.state().pc===0x8000&&rt.state().sp===i.sp,"restored twice");
 }
 const resetVectors=[["external",0xfffe,0x8400],["por",0xfffe,0x8400],["clockMonitor",0xfffc,0x8500],["cop",0xfffa,0x8600]];
 const extras=[{start:0xfffa,bytes:[0x86,0,0x85,0,0x84,0]},{start:0x8400,bytes:[1]},{start:0x8500,bytes:[1]},{start:0x8600,bytes:[1]}];
 for(const op of [1,0x3e,0xcf,0x0e]){
  const events=[],q=machine(fixture([op],extras),{afterCycles:(m,total,cost,meta)=>events.push({total,cost,meta})});
  for(const [cause,vector,target] of resetVectors)for(let cc=0;cc<256;cc++){
   q.start(0x8000,{...i,cc:16});q.tick();q.m[0x1200]=0xa5;const seed={...i,a:cc,b:255-cc,x:cc*257,y:65535-cc*257,sp:0x7000+cc,cc};q.resetCPU(cause,seed);cases++;
   const st=q.state();ck(same(st,{...seed,cc:cc|0xd0,pc:target}),"reset registers");ck(q.clock()===3&&st.steps===0,"reset epoch");ck(q.getPowerMode()==="running"&&!q.isIRQDeferred(),"reset mode");ck(q.m[0x1200]===0xa5,"RAM retention fixture policy");
   const e=events.at(-1);ck(e.cost===3&&e.total===3&&e.meta.vector===vector&&e.meta.cause===cause,"reset callback");
   ck(!q.enterInterrupt(0xfff2)&&!q.enterInterrupt(0xfff4),"reset masks");q.tick();ck(q.state().pc===target+1&&q.clock()===5,"first opcode");
  }
 }
 const q=machine(fixture([1],extras));q.start(0x8000,{...i,cc:0});const pre=q.state();
 for(const [cause,seed] of [["bad",{...i,cc:0}],["external",{}],["external",{...i,cc:256}]]){
  let rejected=false;try{q.resetCPU(cause,seed)}catch{rejected=true}ck(rejected&&same(q.state(),pre)&&q.clock()===0,"reset input guard");
 }
 return {cases,checks};
}

console.log(JSON.stringify(auditBoundary(machine),null,2));
