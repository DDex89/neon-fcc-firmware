// Generic offline bounded host lifecycle only; no ECU image, device I/O or physical retention.
import assert from 'node:assert/strict';
import {createSyntheticHostLifecycle} from './synthetic_host_lifecycle.mjs';
let cases=0,checks=0,steps=0,forks=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
const bytes=(...v)=>Uint8Array.of(...v);
const initial=()=>({scratch:bytes(1,2),session:bytes(3,4,5),durable:bytes(6,7,8,9)});
const cleared=()=>({scratch:bytes(0,0),session:bytes(0,0,0),durable:bytes(6,7,8,9)});
const retained=()=>({scratch:bytes(0,0),session:bytes(3,4,5),durable:bytes(6,7,8,9)});
for(const timerOrder of ['clearWins','setWins'])for(const wordBus of [false,true])for(const first of ['clear','retain']){
 const root=createSyntheticHostLifecycle({timerOrder,wordBus,nops:3,baudPolicy:'retain',priorBaud:18,priorSpcr:3,ccSeed:0},initial());
 root.step();steps++;
 const parent=root.snapshot();
 eq([parent.epoch,parent.offset,parent.absoluteCycles],[0,0,2],'parent epoch');
 const params={
  clear:{sessionPolicy:'clear',baudPolicy:'summary',ccSeed:0,nops:1},
  retain:{sessionPolicy:'retain',baudPolicy:'retain',ccSeed:47,nops:2}
 };
 const second=first==='clear'?'retain':'clear';
 const children={};children[first]=root.restart(params[first]);children[second]=root.restart(params[second]);forks+=2;
 const c=children.clear,r=children.retain,cs=c.snapshot(),rs=r.snapshot();
 eq(cs.storage,cleared(),'clear policy');eq(rs.storage,retained(),'retain policy');
 for(const s of [cs,rs]){
  eq([s.epoch,s.offset,s.absoluteCycles],[1,2,2],'child origin');
  eq(s.local.clocks,[0,0,0],'fresh local time');
  eq([s.local.init,s.local.spcr],[1,7],'explicit register seed');
 }
 eq([cs.local.sci.baud,cs.local.cpu.cc],[4,208],'summary and clear branch');
 eq([rs.local.sci.baud,rs.local.cpu.cc],[2,255],'retain branch');
 eq(root.snapshot(),parent,'fork leaves parent intact');
 eq(c.step().absoluteCycles,4,'clear child advances');steps++;
 c.replaceStorage({scratch:bytes(10,11),session:bytes(12,13,14),durable:bytes(15,16,17,18)});
 eq(r.snapshot(),rs,'other branch untouched');
 const gc=c.restart({sessionPolicy:'retain',baudPolicy:'retain',ccSeed:0,nops:1});forks++;
 const gs=gc.snapshot();
 eq([gs.epoch,gs.offset,gs.absoluteCycles,gs.local.sci.baud],[2,4,4,4],'grandchild branch-local policy and time');
 eq(gs.storage,{scratch:bytes(0,0),session:bytes(12,13,14),durable:bytes(15,16,17,18)},'grandchild state');
 eq(r.step().absoluteCycles,4,'retain branch independently advances');steps++;
 eq(r.step().absoluteCycles,6,'retain branch second step');steps++;
 eq(r.snapshot().storage,retained(),'retain branch state unchanged');
 const gr=r.restart({sessionPolicy:'clear',baudPolicy:'retain',ccSeed:0,nops:1});forks++;
 const grs=gr.snapshot();
 eq([grs.epoch,grs.offset,grs.absoluteCycles,grs.local.sci.baud],[2,6,6,2],'second grandchild branch-local policy and time');
 eq(grs.storage,cleared(),'second grandchild state');
 eq(gc.snapshot(),gs,'first grandchild unaffected');
 eq(root.snapshot(),parent,'parent unchanged');
 eq(root.step().absoluteCycles,4,'parent continues independently');steps++;
 cases++;
}
console.log(JSON.stringify({cases,steps,forks,checks}));
