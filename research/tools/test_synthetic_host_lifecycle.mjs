import assert from 'node:assert/strict';
import {createSyntheticHostLifecycle} from './synthetic_host_lifecycle.mjs';
let checks=0, cases=0;
const eq=(a,b,s)=>{checks++;assert.deepEqual(a,b,s);};
const reject=fn=>{checks++;assert.throws(fn);};
const storage=(a,b,c)=>({scratch:Uint8Array.of(a),session:Uint8Array.of(b),durable:Uint8Array.of(c)});
for (const timerOrder of ['clearWins','setWins']) for (const wordBus of [false,true]) {
 for (const sessionPolicy of ['clear','retain']) for (const baudPolicy of ['summary','retain']) {
  const options={timerOrder,wordBus,nops:3,baudPolicy:'retain',priorBaud:18,priorSpcr:3,ccSeed:0};
  const a=createSyntheticHostLifecycle(options,storage(1,2,3));
  eq(a.snapshot().absoluteCycles,0,'initial host clock');
  eq(a.step().absoluteCycles,2,'first epoch progress');
  eq(a.step().local.clocks,[4,4,4],'local shared clock');
  a.replaceStorage(storage(4,5,6));
  const before=a.snapshot();
  const params={sessionPolicy,baudPolicy,ccSeed:255,nops:2};
  const b=a.restart(params), sibling=a.restart(params);
  const child=b.snapshot();
  eq(child,sibling.snapshot(),'independent equal child epochs');
  eq([child.epoch,child.offset,child.absoluteCycles],[1,4,4],'epoch clock continuity');
  eq(child.local.clocks,[0,0,0],'fresh local clock');
  eq(child.local.sci.baud,baudPolicy==='summary'?4:2,'selected explicit baud convention');
  eq(child.local.spcr,7,'selected divider seed');
  eq(child.storage,storage(0,sessionPolicy==='clear'?0:5,6),'explicit storage convention');
  eq(a.snapshot(),before,'parent unaffected by fork');
  eq(b.step().absoluteCycles,6,'child host clock advances');
  b.replaceStorage(storage(7,8,9));
  eq(sibling.snapshot(),child,'sibling unaffected');
  const c=b.restart({sessionPolicy:'retain',baudPolicy:'retain',ccSeed:0,nops:1});
  eq([c.snapshot().epoch,c.snapshot().offset,c.snapshot().absoluteCycles],[2,6,6],'third epoch continuity');
  eq(c.snapshot().storage,storage(0,8,9),'third epoch storage');
  eq(c.step().absoluteCycles,8,'third epoch progress');
  const cFinal=c.snapshot(); reject(()=>c.step());eq(c.snapshot(),cFinal,'exhausted step does not mutate');
  for(const bad of [{sessionPolicy:'unknown'},{baudPolicy:'unknown'},{nops:0},{ccSeed:256}]){
   const saved=b.snapshot();reject(()=>b.restart({...params,...bad}));eq(b.snapshot(),saved,'invalid restart leaves parent intact');
  }
  eq(a.snapshot(),before,'all child operations leave parent intact');
  eq(a.step().absoluteCycles,6,'parent remains independently usable');
  cases++;
 }
}
console.log(JSON.stringify({checks,cases,node:process.version},null,2));
