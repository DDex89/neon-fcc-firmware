// Offline unified fixture policy propagation; not stock CPU or physical timing.
import assert from 'node:assert/strict';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
let checks=0,cases=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const deny=(d,f,re)=>{const before=d.snapshot();assert.throws(f,re);checks++;eq(d.snapshot(),before);};
const opts={eHz:2000000,phaseOffset:0,eeprom:new Uint8Array(512),priorBaud:4,priorDivider:0,baudPolicy:'summary',sample:85,readyScripts:[],replies:{driver:[],link:[]}};
for(const configSeed of [11,15])for(const policy of ['reject','service-pairs']){
 cases++;const d=createUnifiedEpoch({...opts,configSeed,disabledCopPolicy:policy}),m=new Uint8Array(65536);let now=0;
 const tick=n=>{d.afterCycles(m,now+n,n,{kind:'bus'});now+=n;};
 d.init(m);eq(d.snapshot().configuration.copEnabled,configSeed===11);
 if(configSeed===15&&policy==='reject'){
  deny(d,()=>d.write(0x103a,0x55,m),/disabled COP outside fixture/);tick(32769);eq(d.snapshot().cop,null);
 }else{
  eq(d.write(0x103a,0x55,m),true);tick(4);eq(d.write(0x103a,0xaa,m),true);tick(4);
  if(configSeed===11){const cop=d.snapshot().cop;eq(cop.services,[8]);tick(cop.deadline-now);eq(d.snapshot().cop.event,{cause:'cop',at:cop.deadline,observed:cop.deadline});}
  else {tick(32769);eq(d.snapshot().cop,null);eq(d.write(0x103a,0x55,m),true);tick(4);}
 }
 eq(d.snapshot().router.now,now);eq(d.snapshot().configuration.now,now);eq(d.snapshot().storage.now,now);
 if(configSeed===15){const storage=d.restart();const child=createUnifiedEpoch({...opts,configSeed,disabledCopPolicy:policy},storage),mem=new Uint8Array(65536);child.init(mem);eq(child.snapshot().cop,null);deny(child,()=>child.write(0x103a,0xaa,mem),/disabled COP outside fixture|key order/);}
}
console.log(JSON.stringify({status:'SCOPED_DISABLED_COP_UNIFIED_PASS',cases,checks}));
