// Synthetic HC11 instruction/interrupt context test only; no ECU ROM or I/O.
import {machine} from './verify_fcc_binary_isr.mjs';
export function audit(machine){
 const seq=[0x36,0x07,0x36,0x0f,0x4f,0x32,0x06,0x32,0x01];
 const fixture={chunks:[{start:0x2000,bytes:seq},{start:0x2100,bytes:[0x3b]},{start:0x2200,bytes:[0x18,0xce,0x23,0x00,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},{start:0x2300,bytes:[0x21,0,0x21,0,0x21,0,0x21,0]},{start:0xffee,bytes:[0x22,0]},{start:0xfff2,bytes:[0x21,0]}]};
 const c=machine(fixture),stats={cases:0,checks:0,accepted:0,masked:0,issues:0,cycles:[],negativeCLI:0},examples=[];
 const eq=(a,b)=>["a","b","x","y","cc","sp","pc"].every(k=>a[k]===b[k]);
 const ck=(ok,why,ctx)=>{stats.checks++;if(!ok){stats.issues++;if(examples.length<5)examples.push({why,ctx});}};
 for(let cc=0;cc<256;cc++)for(let a of [0,127,128,255])for(let cut=-1;cut<seq.length;cut++){
  let ctx={cc,a,cut},initial=c.start(0x2000,{a,b:0x5a,x:0x1234,y:0x5678,cc,sp:0x04ff});stats.cases++;
  for(let j=0;j<seq.length;j++){
   if(j===cut){let before=c.state(),accepted=c.enterInterrupt(0xfff2),expected=!(before.cc&0x10);ck(accepted===expected,"mask admission",ctx);
    if(accepted){stats.accepted++;c.tick();ck(eq(before,c.state()),"RTI context",ctx);}else{stats.masked++;ck(eq(before,c.state()),"masked unchanged",ctx);}
   }
   c.tick();
  }
  let end=c.state();ck(eq({...initial,pc:0x2000+seq.length},end),"return context",ctx);
  if(cut===-1)stats.cycles.push(c.clock());
 }
 stats.cycles=[...new Set(stats.cycles)];
 for(let cc=0;cc<256;cc++)if((cc&~0x10)!==cc)stats.negativeCLI++; // algebraic negative control, not executed CLI
 return {stats,examples};
}
const result=audit(machine);console.log(JSON.stringify(result,null,2));if(result.stats.issues)process.exitCode=2;
