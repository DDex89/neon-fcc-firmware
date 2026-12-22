// Offline diagnostic: cost and equivalence of the two existing dynamic readiness views.
// Minimal clock-only test double, no CPU, real ECU, scheduler, or physical timing.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {attachDynamicAdc} from './hc11e_dynamic_adc_fixture_20261213.mjs';
const source=fs.readFileSync(new URL('./hc11e_dynamic_adc_fixture_20261213.mjs',import.meta.url));
const sourceSha=crypto.createHash('sha256').update(source).digest('hex');
assert.equal(sourceSha,'668ee7aec187faa61071752f653fd96fd405c6b17cb1ec9954ae0883cea34004');
let comparisons=0, histories=0;
function make(){
 let now=0;
 const m=new Uint8Array(65536),base={read(){},write(){return false;},stats(){return {clock:now};},afterCycles(_m,end){now=end;}};
 const d=attachDynamicAdc(base,q=>Array.from({length:8},(_,i)=>(q.generation*13+i*7)&255));
 return {d,m,advance(n){now+=n;d.afterCycles(m,now,n,{kind:'bus'});},write(v){d.write(0x1030,v,m);}};
}
function legacy(d){const s=d.adcSnapshot();return s.generation>0&&!s.queued&&!s.pending;}
function compact(d){return d.adcAvailability().complete;}
function check(d,expected){assert.equal(legacy(d),expected);assert.equal(compact(d),expected);comparisons++;}
for(const control of [0,7,16,20])for(const age of [0,1,31,32,63,64,95,96,127,128,160]){
 histories++;const a=make();check(a.d,false);a.write(control);check(a.d,false);a.advance(1);check(a.d,false);
 a.advance(age+1);check(a.d,age>=128);a.write(control);check(a.d,false);a.advance(1);check(a.d,false);
 for(let i=0;i<4;i++){a.advance(i===0?33:32);check(a.d,i===3);}
}
const a=make(),sizes=[0,100,1000,1900],iterations=200,batches=3,rows=[];let count=0;
function median(fn){const times=[];let sink=0;for(let b=0;b<batches;b++){const start=performance.now();for(let i=0;i<iterations;i++)sink+=Number(fn());times.push(performance.now()-start);}return {ms:Number(times.sort((x,y)=>x-y)[1].toFixed(3)),sink};}
for(const size of sizes){
 while(count<size){a.write(16);a.advance(1);a.advance(129);count++;}
 const s=a.d.adcSnapshot();assert.equal(s.captures.length,size);assert.equal(s.conversions.length,size);check(a.d,size>0);
 // Warm both paths before timing. Never set a machine-speed acceptance threshold.
 for(let i=0;i<20;i++){legacy(a.d);compact(a.d);}
 const l=median(()=>legacy(a.d)),c=median(()=>compact(a.d));assert.equal(l.sink,c.sink);
 rows.push({requests:size,diagnosticRecords:s.captures.length+s.conversions.length,snapshotBytes:Buffer.byteLength(JSON.stringify(s)),availabilityBytes:Buffer.byteLength(JSON.stringify(a.d.adcAvailability())),legacyMedianMs:l.ms,compactMedianMs:c.ms});
}
console.log(JSON.stringify({status:'SCOPED_READINESS_COST_OBSERVATION_PASS',node:process.version,sourceSha,histories,comparisons,iterations,batches,rows,scope:'clock-only synthetic fixture; timing illustrative, not full CPU or stock benchmark'},null,2));
