// Offline settled conversion fixture, no ECU image or physical sensor model.
import assert from 'node:assert/strict';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
let cases=0,conversions=0,checks=0;
const eq=(actual,expected,label)=>{assert.deepEqual(actual,expected,label);checks++;};
for(let sample=0;sample<256;sample++)for(const mode of [1,16])for(const chunk of [17,256]){
 const dev=irqDevice([],{timerOrder:'clearWins',batteryAdcRaw:sample});
 const mem=new Uint8Array(65536);dev.init(mem);let now=0;
 dev.write(0x1030,mode,mem);
 dev.afterCycles(mem,1,1,{kind:'bus'});now=1;
 const end=257;
 while(now<end){const cost=Math.min(chunk,end-now);now+=cost;dev.afterCycles(mem,now,cost,{kind:'bus'});}
 const expected=mode===1?Array(4).fill(sample):[81,sample,112,56];
 eq(Array.from(mem.slice(0x1031,0x1035)),expected,'settled fixture values');
 eq(mem[0x1030],mode|128,'completed conversion');
 eq(dev.conversions.length,1,'one completed conversion');
 eq(dev.conversions[0].finish-dev.conversions[0].start,128,'fixture conversion duration');
 eq(dev.stats().clock,end,'elapsed model time');
 cases++;conversions++;
}
console.log(JSON.stringify({cases,conversions,checks}));
