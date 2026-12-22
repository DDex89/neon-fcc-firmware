// Offline host lifecycle with ordinary bounded NOP fixtures and independent byte arrays.
// No ECU image, device I/O or physical retention model.
import assert from 'node:assert/strict';
import {createSyntheticHostLifecycle} from './synthetic_host_lifecycle.mjs';
const keys=['scratch','session','durable'];
const data=(sizes,seed)=>Object.fromEntries(keys.map((k,i)=>[k,Uint8Array.from({length:sizes[i]},(_,j)=>(seed+37*i+11*j)&255)]));
const copy=s=>Object.fromEntries(keys.map(k=>[k,s[k].slice()]));
const restarted=(s,policy)=>({scratch:new Uint8Array(s.scratch.length),session:policy==='clear'?new Uint8Array(s.session.length):s.session.slice(),durable:s.durable.slice()});
let cases=0,checks=0,forks=0,steps=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
for(const sizes of [[0,2,17],[5,0,1],[3,64,0]])for(const first of ['clear','retain'])for(const baudPolicy of ['summary','retain'])for(const wordBus of [false,true]){
 const durations=[1,3,7];
 let expected=data(sizes,19),offset=0;
 let node=createSyntheticHostLifecycle({timerOrder:'clearWins',wordBus,nops:durations[0],baudPolicy:'retain',priorBaud:18,priorSpcr:3,ccSeed:0},expected);
 const ancestors=[];
 for(let epoch=0;epoch<durations.length;epoch++){
  const initial=node.snapshot();
  eq([initial.epoch,initial.offset,initial.absoluteCycles],[epoch,offset,offset],'epoch origin');
  eq(initial.local.clocks,[0,0,0],'local clocks start at zero');
  eq(initial.storage,expected,'expected epoch storage');
  for(let i=1;i<=durations[epoch];i++){
   const s=node.step();steps++;
   eq([s.epoch,s.offset,s.absoluteCycles],[epoch,offset,offset+2*i],'absolute clock');
   eq(s.local.clocks,[2*i,2*i,2*i],'local clock agreement');
   eq(s.storage,expected,'ordinary step preserves host storage');
  }
  if(epoch===durations.length-1)break;
  expected=data(sizes,83+epoch*41);const input=copy(expected);
  node.replaceStorage(input);for(const k of keys)input[k].fill(0);
  const parent=node.snapshot();eq(parent.storage,expected,'replacement copied');
  const sessionPolicy=epoch===0?first:first==='clear'?'retain':'clear';
  const params={sessionPolicy,baudPolicy,ccSeed:0,nops:durations[epoch+1]};
  const child=node.restart(params),sibling=node.restart(params);forks+=2;
  const childExpected=restarted(expected,sessionPolicy),siblingBefore=sibling.snapshot();
  eq(child.snapshot(),siblingBefore,'equal independent restart epochs');
  eq(siblingBefore.storage,childExpected,'explicit storage policy');
  const detached=child.snapshot();for(const k of keys)detached.storage[k].fill(255);
  eq(child.snapshot(),siblingBefore,'returned snapshot is independent');
  ancestors.push({node,parent,sibling,siblingBefore});
  node=child;expected=childExpected;offset=parent.absoluteCycles;
 }
 for(const {node:ancestor,parent,sibling,siblingBefore} of ancestors){
  eq(ancestor.snapshot(),parent,'ancestor remains unchanged');
  eq(sibling.snapshot(),siblingBefore,'sibling remains unchanged');
 }
 cases++;
}
console.log(JSON.stringify({cases,steps,forks,checks}));
