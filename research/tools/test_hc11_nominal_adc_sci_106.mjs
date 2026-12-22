// Offline ordinary conversion and clean character-model composition.
// No ECU image, actual sensors, external events, interrupt delivery or hardware I/O.
import assert from 'node:assert/strict';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
let cases=0,checks=0,conversions=0,framePairs=0;
const eq=(actual,expected,label)=>{assert.deepEqual(actual,expected,label);checks++;};
for(const baud of [0,18,55])for(const mode of [0,16])for(const chunk of [37,4096]){
 const sci=sciComposed({baud}),frame=sci.state().frame;
 const reference=irqDevice([],{timerOrder:'clearWins'});
 const timer=irqDevice([],{timerOrder:'clearWins'}),bridge=attachSciControl(timer,sci);
 const a=new Uint8Array(65536),b=new Uint8Array(65536);
 reference.init(a);bridge.init(b);let now=0,completed=0;
 function advance(end){
  while(now<end){const cost=Math.min(chunk,end-now);now+=cost;
   reference.afterCycles(a,now,cost,{kind:'bus'});
   bridge.afterCycles(b,now,cost,{kind:'bus'});
  }
  eq(timer.stats(),reference.stats(),'timer unaffected by nominal serial exchange');
  eq(sci.state().now,now,'shared clock');
 }
 bridge.write(0x102d,12,b);advance(frame);
 for(const payload of [0x35,0xca]){
  eq(bridge.read(0x102e,b),192,'ordinary serial ready');
  bridge.write(0x102f,payload,b);sci.receiveAt(now,payload^255);
  const begin=now;
  reference.write(0x1030,mode,a);bridge.write(0x1030,mode,b);
  advance(begin+1);advance(begin+frame);
  eq(a[0x1030],mode|128,'reference conversion completed');
  eq(b[0x1030],mode|128,'composed conversion completed');
  eq(Array.from(b.slice(0x1031,0x1035)),Array.from(a.slice(0x1031,0x1035)),'settled conversion data');
  eq(timer.conversions,reference.conversions,'conversion records unchanged');
  eq(timer.conversions.length,++completed,'one completed conversion per interval');
  eq(timer.conversions.at(-1).finish-timer.conversions.at(-1).start,128,'modeled conversion duration');
  eq(bridge.read(0x102e,b),224,'serial frame completed');
  eq(bridge.read(0x102f,b),payload^255,'clean receive');
  eq(bridge.read(0x102e,b),192,'serial data consumed');
  framePairs++;conversions++;
 }
 bridge.write(0x102d,0,b);
 eq(sci.completed.map(x=>x.value),[null,0x35,0xca],'ordered transmit history');
 eq(sci.discarded,[],'no discarded transmit data');
 cases++;
}
console.log(JSON.stringify({cases,conversions,framePairs,checks}));
