// Direct offline finite ADC fixture isolation and invalid-input observation.
import assert from 'node:assert/strict';
import {attachDynamicAdc} from './hc11e_dynamic_adc_fixture_20261213.mjs';
let checks=0, cases=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const throws=(f,re)=>{assert.throws(f,re);checks++;};
function make(row){
 let clock=0, response=row;
 const m=new Uint8Array(65536);
 const d=attachDynamicAdc({stats:()=>({clock}),afterCycles(_m,end){clock=end;}},()=>response);
 return {m,d,set:v=>{response=v;},advance:end=>d.afterCycles(m,end,end-clock,{})};
}
const row=[11,22,33,44,55,66,77,88];
for(const age of [0,31,32,64,96,127,128,160]){
 cases++;
 const a=make(row), b=make(row);
 eq(a.d.write(0x1030,16,a.m),true);a.advance(1);a.advance(2+age);
 const old=a.d.adcSnapshot(), bytes=a.m.slice();
 eq(b.d.adcSnapshot(),{generation:0,queued:null,pending:null,captures:[],conversions:[],aborts:[],early:[]});
 eq(Array.from(b.m.slice(0x1030,0x1035)),[0,0,0,0,0]);
 eq(b.d.write(0x1030,16,b.m),true);b.advance(1);
 // Numerical generation is instance-local, not an across-reset identity.
 eq(b.d.adcSnapshot().generation,old.generation);
 eq(b.d.adcSnapshot().pending.done,0);
 b.advance(130);
 eq(Array.from(b.m.slice(0x1031,0x1035)),row.slice(0,4));
 eq(a.d.adcSnapshot(),old);eq(a.m,bytes);
 const detached=a.d.adcSnapshot();detached.captures[0].values[0]=255;
 if(detached.pending)detached.pending.done=99;
 eq(a.d.adcSnapshot(),old);
 for(const bad of [null,[],[1,2,3,4,5,6,7,256],[1,2,3,4,5,6,7,1.5],Array(8)]){
  a.set(bad);
  throws(()=>a.d.write(0x1030,16,a.m),/eight raw bytes/);
  eq(a.d.adcSnapshot(),old);eq(a.m,bytes);
 }
 throws(()=>a.d.write(0x1030,32,a.m),/unsupported finite ADCTL/);
 eq(a.d.adcSnapshot(),old);eq(a.m,bytes);
 a.set(row);eq(a.d.write(0x1030,16,a.m),true);
 const queued=a.d.adcSnapshot(), queuedBytes=a.m.slice();
 throws(()=>a.d.write(0x1030,16,a.m),/one ADCTL write per boundary/);
 eq(a.d.adcSnapshot(),queued);eq(a.m,queuedBytes);
 eq(queued.generation,2);
}
console.log(JSON.stringify({status:'DIRECT_ISOLATION_OBSERVATION_PASS',cases,checks,instanceLocalGeneration:true}));
