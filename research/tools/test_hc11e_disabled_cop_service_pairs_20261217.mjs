// Offline host diagnostic. Explicit synthetic disabled-COP service policy, not silicon evidence.
import assert from 'node:assert/strict';
import {attachOptionConfig} from './hc11e_option_config_fixture.mjs';
import {attachOptionConfig as baseline} from './hc11e_option_config_baseline_20261217.mjs';
let checks=0, cases=0, pairs=0, timeouts=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const deny=(f,re)=>{assert.throws(f,re);checks++;};
function make(factory,configSeed,phaseOffset,policy){
 let now=0;const mem=new Uint8Array(65536), calls=[];
 const epoch={read(){},write(p,v){calls.push([p,v]);return false;},afterCycles(_m,end,cost){assert.equal(end-now,cost);now=end;},snapshot:()=>({adc:{configured:false,ready:false}}),supplyAdcReadiness(){}};
 const d=factory(epoch,{configSeed,eHz:2000000,phaseOffset,...(policy===undefined?{}:{disabledCopPolicy:policy})});
 return {d,mem,calls,clock:()=>now,advance(end){d.afterCycles(mem,end,end-now,{kind:'bus'});},write(p,v){return d.write(p,v,mem);},state(){return [d.configuration(),d.cop(),now,Array.from(mem.slice(0x1039,0x103b)),calls.slice()];}};
}
for(const rate of [0,1,2,3])for(const phase of [0,32767]){
 cases++;
 const a=make(attachOptionConfig,15,phase,'service-pairs');
 eq(a.d.cop(),null);eq(a.d.configuration().copEnabled,false);
 deny(()=>a.write(0x103a,0xaa),/key order/);deny(()=>a.write(0x103a,0),/unsupported disabled COP key/);
 eq(a.write(0x103a,0x55),true);deny(()=>a.write(0x103a,0xaa),/one disabled COP byte/);
 const state=a.state();deny(()=>a.advance(0),/positive continuous boundary/);eq(a.state(),state);
 a.advance(4);deny(()=>a.write(0x103a,0x55),/key order/);
 eq(a.write(0x1039,rate),true);a.advance(8);eq(a.d.configuration().rate,rate);
 const limit=32768*[1,4,16,64][rate]+phase;
 a.advance(limit+100);eq(a.d.cop(),null);eq(a.write(0x103a,0xaa),true);a.advance(limit+104);pairs++;
 eq(a.write(0x103a,0x55),true);a.advance(limit+108);eq(a.write(0x103a,0xaa),true);a.advance(limit+112);pairs++;
 eq(a.d.cop(),null);eq(a.calls,[]);eq(Array.from(a.mem.slice(0x1039,0x103b)),[0,0]);
 // New instance starts with no host diagnostic key state.
 const child=make(attachOptionConfig,15,phase,'service-pairs');deny(()=>child.write(0x103a,0xaa),/key order/);
 for(const policy of [undefined,'reject']){const b=make(attachOptionConfig,15,phase,policy);deny(()=>b.write(0x103a,0x55),/disabled COP outside fixture/);eq(b.d.cop(),null);}
}
// Enabled watchdog path: compare both candidate policies with the unmodified baseline.
for(const rate of [0,1,2,3])for(const phase of [0,32767])for(const policy of [undefined,'service-pairs']){
 cases++;const a=make(attachOptionConfig,11,phase,policy), b=make(baseline,11,phase);
 const both=(fn)=>{fn(a);fn(b);eq(a.state(),b.state());};
 both(x=>{eq(x.write(0x1039,rate),true);x.advance(4);});
 both(x=>{eq(x.write(0x103a,0x55),true);x.advance(8);});
 both(x=>{eq(x.write(0x103a,0xaa),true);x.advance(12);});
 const deadline=b.d.cop().deadline;both(x=>x.advance(deadline-1));eq(a.d.cop().event,null);
 both(x=>x.advance(deadline));eq(a.d.cop().event,{cause:'cop',at:deadline,observed:deadline});timeouts++;
 both(x=>deny(()=>x.write(0x103a,0x55),/COP expired/));
}
deny(()=>make(attachOptionConfig,15,0,'invalid'),/invalid disabled COP policy/);
console.log(JSON.stringify({status:'SCOPED_DISABLED_COP_SERVICE_PAIRS_PASS',cases,checks,pairs,timeouts}));
