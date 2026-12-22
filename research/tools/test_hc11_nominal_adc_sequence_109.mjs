// Offline ordinary settled conversion sequence in the existing synthetic fixture.
// No ECU image, real sensors, external events, interrupt delivery or device I/O.
import assert from 'node:assert/strict';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
let cases=0,conversions=0,checks=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
for(const sample of [0,85,170,255])for(const sequence of [[0,1,2,3,16],[16,3,2,1,0]])for(const gap of [0,19,257])for(const chunk of [17,256]){
 const dev=irqDevice([],{timerOrder:'clearWins',batteryAdcRaw:sample});
 const m=new Uint8Array(65536);dev.init(m);let now=0;
 const values=[81,sample,112,56],history=[];
 function advance(end){while(now<end){const cost=Math.min(chunk,end-now);now+=cost;dev.afterCycles(m,now,cost,{kind:'bus'});}}
 for(const mode of sequence){
  advance(now+gap);
  dev.write(0x1030,mode,m);advance(now+1);advance(now+256);
  const expected=mode===16?values:Array(4).fill(values[mode]);
  eq(Array.from(m.slice(0x1031,0x1035)),expected,'settled result for current mode');
  eq(m[0x1030],mode|128,'completed conversion');
  history.push(mode);
  eq(dev.conversions.map(x=>x.control),history,'ordered conversion history');
  eq(dev.conversions.at(-1).finish-dev.conversions.at(-1).start,128,'fixture conversion duration');
  eq(dev.stats().clock,now,'elapsed modeled time');
  conversions++;
 }
 eq(dev.aborts.length,0,'no interrupted conversion in settled sequence');
 eq(dev.early.length,0,'no premature result read in settled sequence');
 cases++;
}
console.log(JSON.stringify({cases,conversions,checks}));
