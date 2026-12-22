// Generic offline CPU clock / clean character scheduling; no device I/O or ROM.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
const start=0x8000,C=0x102d,S=0x102e,D=0x102f;
let checks=0,cases=0,instructions=0,frames=0;
const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++;};
const snap=d=>({state:d.state(),completed:d.completed,discarded:d.discarded,resets:d.resets});
for(let p=0;p<4;p++)for(let r=0;r<8;r++)for(const phase of [0,1]){
 const baud=16*p+r,f=160*[1,3,4,13][p]*2**r;
 const sci=sciComposed({baud}),reference=sciComposed({baud});
 let observed=0,events=0;
 const cpu=machine({cpuOnly:true,chunks:[{start,bytes:[1,0x20,0xfd]}]},{afterCycles(m,end,cost,info){
  const expectedCost=(events+phase)%2===0?2:3;
  eq(cost,expectedCost,'instruction cost');eq(end,observed+expectedCost,'cumulative clock');
  eq(info.kind,'instruction','notification kind');observed=end;events++;sci.afterCycles(m,end);
 }});
 cpu.start(start+phase,{a:0x35,b:0x9a,x:0x4000,y:0x5000,sp:0x4ff,cc:0xa5});
 const both=fn=>{fn(sci);fn(reference);};
 const tx=[(baud+phase)&255,255-((baud+phase)&255)],rx=[0x55,0xaa,baud];
 both(d=>{d.write(C,12);eq(d.read(S),128,'preamble ready');d.write(D,tx[0]);d.receiveAt(0,rx[0]);});
 for(let j=1;j<=3;j++){
  const target=j*f;
  while(cpu.clock()<target){cpu.tick();instructions++;}
  reference.advance(target);
  eq(cpu.clock(),target,'exact frame boundary');eq(observed,target,'observer clock');
  eq(sci.state().now,target,'SCI clock');eq(snap(sci),snap(reference),'frame-boundary equivalence');
  both(d=>{eq(d.read(S),j===3?224:160,'clean status');eq(d.read(D),rx[j-1],'received byte');eq(d.read(S),j===3?192:128,'consumed status');
   if(j===1)d.write(D,tx[1]);if(j<3)d.receiveAt(target,rx[j]);});
  eq(snap(sci),snap(reference),'post-observation equivalence');frames++;
 }
 eq(sci.completed,[{kind:'preamble',value:null,start:0,end:f},{kind:'data',value:tx[0],start:f,end:2*f},{kind:'data',value:tx[1],start:2*f,end:3*f}],'absolute ordered history');
 eq(sci.discarded,[],'no discarded frames');eq(sci.resets,[],'no reset');
 eq(cpu.state(),{a:0x35,b:0x9a,x:0x4000,y:0x5000,sp:0x4ff,pc:start+phase,cc:0xa5,steps:events},'CPU context');
 cases++;
}
console.log(JSON.stringify({checks,cases,instructions,frames}));
