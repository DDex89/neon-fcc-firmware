// Generic in-memory host fixture only. No ECU addresses, firmware or physical persistence.
import assert from 'node:assert/strict';
import {hostSnapshotFixture} from './host_snapshot_fixture.mjs';
const keys=['scratch','session','durable'];
let checks=0,cases=0,restarts=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
const copy=s=>Object.fromEntries(keys.map(k=>[k,Uint8Array.from(s[k])]));
const make=(sizes,seed)=>{
 const backing=Uint8Array.from({length:sizes.reduce((a,b)=>a+b,0)+6},(_,i)=>(seed+31*i)&255);
 let offset=1;
 const state=Object.fromEntries(keys.map((k,i)=>{const v=backing.subarray(offset,offset+sizes[i]);offset+=sizes[i]+1;return [k,v];}));
 return {backing,state};
};
for(const a of [0,1,17])for(const b of [0,2,64])for(const c of [0,3,256])for(const seed of [0,85,255])for(const first of ['clear','retain']){
 const sizes=[a,b,c],input=make(sizes,seed),expected=copy(input.state);
 const root=hostSnapshotFixture(input.state);input.backing.fill(0);
 eq(root.snapshot(),expected,'independent copies of offset views');
 let node=root,reference=copy(expected);
 for(let epoch=0;epoch<4;epoch++){
  const policy=epoch%2===0?first:first==='clear'?'retain':'clear';
  const replacement=make(sizes,seed+epoch*53),prior=copy(replacement.state);
  node.replace(replacement.state);replacement.backing.fill(255);
  eq(node.snapshot(),prior,'replacement independent of backing buffer');
  const sibling=node.restart({sessionPolicy:policy});const child=node.restart({sessionPolicy:policy});restarts+=2;
  reference=copy(prior);reference.scratch.fill(0);if(policy==='clear')reference.session.fill(0);
  eq(child.snapshot(),reference,'heterogeneous restart policy');
  eq(sibling.snapshot(),reference,'independent sibling');
  const detached=child.snapshot();for(const k of keys)detached[k].fill(127);
  eq(child.snapshot(),reference,'detached snapshot');
  const next=make(sizes,seed+epoch*71+13);child.replace(next.state);
  eq(sibling.snapshot(),reference,'child mutation does not change sibling');
  eq(node.snapshot(),prior,'child mutation does not change parent');
  node=child;
 }
 const original=root.snapshot();
 eq(original,copy(make(sizes,seed).state),'root remains at first replacement state');
 cases++;
}
console.log(JSON.stringify({cases,restarts,checks}));
