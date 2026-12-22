import assert from 'node:assert/strict';
import {createEepromEvent} from './hc11_eeprom_event_fixture_requal_20261212.mjs';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
let checks=0,scenarios=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
const deny=(f,re)=>{assert.throws(f,re);checks++};
const ee=Uint8Array.from({length:512},(_,i)=>(i*73+11)&255);
const make=(configSeed,pprogWritePolicy)=>createEepromEvent({configSeed,eeprom:ee,pprogWritePolicy});
const clock=(d,end,cost)=>d.afterCycles(null,end,cost);
function unchanged(d,fn){const a=d.state(),b=d.snapshot();fn();eq(d.state(),a);eq(d.snapshot(),b);}
for(const seed of [0x0a,0x0b,0x0e,0x0f]){
 for(const policy of ['reject','idle-zero']){
  scenarios++;
  const d=make(seed,policy);eq(d.read(0x103b),0);eq(d.snapshot(),ee);eq(d.read(0x103f),seed);eq(d.read(0x1035),31);
  for(let v=0;v<256;v++){
   if(v===0&&policy==='idle-zero'){const before=d.state();eq(d.write(0x103b,v),true);eq(d.read(0x103b),0);eq(d.state().map,before.map);eq(d.state().pprogIdleZero,{zeroWrites:1,lastZeroAt:0});eq(d.snapshot(),ee);}
   else unchanged(d,()=>deny(()=>d.write(0x103b,v),/read-only fixture/));
  }
  for(const v of [-1,256,NaN,undefined,null,'0',false,0.1])unchanged(d,()=>deny(()=>d.write(0x103b,v),/read-only fixture/));
  unchanged(d,()=>deny(()=>d.write(0x103f,0),/read-only fixture/));
  if(seed&1) for(const p of [0xb600,0xb61f,0xb620,0xb65f,0xb660,0xb6df,0xb6e0,0xb7ff])unchanged(d,()=>deny(()=>d.write(p,0),/read-only fixture/));
  else eq(d.write(0xb600,0),false);
  clock(d,65,65);eq(d.write(0x1035,0),true);clock(d,66,1);eq(d.read(0x1035),31);
  if(policy==='idle-zero'){eq(d.write(0x103b,0),true);eq(d.state().pprogIdleZero,{zeroWrites:2,lastZeroAt:66});}
  eq(d.snapshot(),ee);
  const child=d.restart();eq(child.snapshot(),ee);eq(child.read(0x103b),0);eq(child.state().map.mask,31);
  if(policy==='idle-zero'){eq(child.state().pprogIdleZero,{zeroWrites:0,lastZeroAt:null});eq(child.write(0x103b,0),true);}
  else deny(()=>child.write(0x103b,0),/read-only fixture/);
  unchanged(d,()=>deny(()=>d.write(0x103b,0),/retired epoch/));
 }
}
scenarios++;
const d=make(11,'idle-zero');eq(d.write(0x1035,0),true);
unchanged(d,()=>deny(()=>d.write(0x103b,0),/idle storage/));
clock(d,1,1);eq(d.read(0x1035),0);d.schedule({offset:0,duration:5,outcome:0x55});
unchanged(d,()=>deny(()=>d.write(0x103b,0),/idle storage/));clock(d,5,4);eq(d.snapshot(),ee);
unchanged(d,()=>deny(()=>d.write(0x103b,0),/idle storage/));clock(d,6,1);
eq(d.read(0xb600),0x55);const changed=d.snapshot();eq(d.write(0x103b,0),true);eq(d.snapshot(),changed);eq(d.state().last.kind,'completed');
scenarios++;
deny(()=>make(11,'anything'),/invalid PPROG/);
const opts={configSeed:11,eHz:2000000,phaseOffset:0,eeprom:ee,readyScripts:[],priorBaud:4,priorDivider:0,baudPolicy:'summary',sample:190,replies:{driver:[],link:[]}};
deny(()=>createUnifiedEpoch({...opts,pprogWritePolicy:'idle-zero'},make(11,'reject')),/matching PPROG/);
deny(()=>createUnifiedEpoch(opts,make(11,'idle-zero')),/matching PPROG/);
for(const policy of ['reject','idle-zero']){
 scenarios++;
 const u=createUnifiedEpoch({...opts,pprogWritePolicy:policy}),m=new Uint8Array(65536);u.init(m);m[0x103b]=0x99;
 eq(u.read(0x103b,m),0);const a=u.snapshot();
 if(policy==='idle-zero'){eq(u.write(0x103b,0,m),true);const b=u.snapshot();eq(b.storage.pprogIdleZero,{zeroWrites:1,lastZeroAt:0});delete b.storage.pprogIdleZero;delete a.storage.pprogIdleZero;eq(b,a);eq(m[0x103b],0x99);}
 else {deny(()=>u.write(0x103b,0,m),/read-only fixture/);eq(u.snapshot(),a);}
 const b=u.snapshot();deny(()=>u.write(0x103b,2,m),/read-only fixture/);eq(u.snapshot(),b);
 const next=u.restart(),child=createUnifiedEpoch({...opts,pprogWritePolicy:policy},next);child.init(m);eq(child.read(0x103b,m),0);
 if(policy==='idle-zero')eq(child.write(0x103b,0,m),true);else deny(()=>child.write(0x103b,0,m),/read-only fixture/);
}
console.log(JSON.stringify({status:'PASS',scenarios,checks,scope:'idle zero only; all 255 nonzero values rejected; host events, BPROT and CONFIG unchanged'},null,2));
