import {machine} from './verify_fcc_binary_isr.mjs';

export function auditTimedHelpers(machine){
 let cases=0,checks=0;const ck=(v,msg)=>{checks++;if(!v)throw Error(msg)};
 const common=[{start:0xffee,bytes:[0x90,0]},{start:0x9000,bytes:[0x18,0xce,0x91,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},{start:0x9100,bytes:Array(8).fill(0)},{start:0xfff2,bytes:[0x82,0]},{start:0x8200,bytes:[0x3b]}];
 const code=[0x86,0x33,0x97,0x80,0x0e,0x01,0x0f,0x01];
 const equal=(a,b)=>["a","b","x","y","sp","cc","pc","steps"].every(k=>a[k]===b[k]);
 const i={a:0x12,b:0x34,x:0x5678,y:0x9abc,sp:0x4ff};
 for(const config of [{cpuOnly:true},{architecturalIRQ:true},{timedHelpers:true},{}]){
  const timed=!!(config.cpuOnly||config.architecturalIRQ||config.timedHelpers);
  for(let cc=0;cc<256;cc++){
   const f={...config,chunks:[...common,{start:0x8000,bytes:code}]},log=[],manual=machine(f),slice=machine(f,{afterCycles:(m,total,cost,meta)=>log.push([total,cost,meta.kind])});
   manual.start(0x8000,{...i,cc});for(let k=0;k<6;k++)manual.tick();slice.runSlice(0x8000,0x8008,{...i,cc});cases++;
   ck(equal(manual.state(),slice.state()),"slice vs tick state");ck(slice.m[0x80]===0x33,"slice memory");ck(slice.clock()===(timed?13:0),"slice cycle policy");ck(log.length===(timed?6:0),"slice callback policy");
   if(timed)ck(log.at(-1)[0]===13,"slice callback clock");
   if(!config.cpuOnly){const q=machine(f);const res=q.irq(0xfff2);cases++;ck(res.kind==="RTI"&&res.steps===1,"legacy IRQ result");ck(q.clock()===(timed?24:0),"IRQ cycle policy");}
  }
 }
 // A CPU-only slice ending immediately after CLI must leave a pending recognition delay.
 const q=machine({cpuOnly:true,chunks:[...common,{start:0x8000,bytes:[0x0e,1]}]});
 q.runSlice(0x8000,0x8001,{...i,cc:16});cases++;
 ck(q.isIRQDeferred()&&!q.enterInterrupt(0xfff2),"slice delay preserved");q.tick();ck(!q.isIRQDeferred()&&q.enterInterrupt(0xfff2),"delay expires");q.tick();
 ck(q.state().pc===0x8002&&q.clock()===28,"slice/tick IRQ return");
 return {cases,checks};
}

console.log(JSON.stringify(auditTimedHelpers(machine),null,2));
