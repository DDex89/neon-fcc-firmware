// Offline ordinary prescaled timer / clean SCI clock composition; no CPU program or external events.
import assert from 'node:assert/strict';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
let cases=0,checks=0,frames=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
for(const [code,div] of [1,4,8,16].entries())for(const [baud,frame] of [[0,160],[18,1920],[55,266240]]){
 let baseline;
 for(const chunk of [17,37,4096]){
  const timer=irqDevice([],{timerOrder:'clearWins',wordBus:false}),sci=sciComposed({baud}),bridge=attachSciControl(timer,sci),m=new Uint8Array(65536);
  bridge.init(m);let now=0;
  bridge.write(0x1024,code,m);
  bridge.afterCycles(m,1,1,{kind:'bus'});now=1;
  eq(timer.stats(),{clock:1,tcnt:1,div,phase:0,wraps:0},'initial divider');
  function advance(end){
   while(now<end){const cost=Math.min(chunk,end-now);now+=cost;bridge.afterCycles(m,now,cost,{kind:'bus'});}
   const ticks=1+Math.floor((now-1)/div);
   eq(timer.stats(),{clock:now,tcnt:ticks%65536,div,phase:(now-1)%div,wraps:Math.floor(ticks/65536)},'independent counter arithmetic');
   eq(sci.state().now,now,'common clock');
  }
  bridge.write(0x102d,12,m);advance(1+frame);
  eq(bridge.read(0x102e,m),192,'ordinary ready before transmit');bridge.write(0x102f,0x35,m);sci.receiveAt(now,0xca);advance(1+2*frame);
  eq(bridge.read(0x102e,m),224,'ordinary ready status');eq(bridge.read(0x102f,m),0xca,'ordinary received byte');
  eq(sci.completed,[{kind:'preamble',value:null,start:1,end:1+frame},{kind:'data',value:0x35,start:1+frame,end:1+2*frame}],'frame timing');
  advance(now+19);const result={timer:timer.stats(),sci:sci.state(),frames:sci.completed};
  if(!baseline)baseline=result;else eq(result,baseline,'partition invariant');
  frames++;cases++;
 }
}
console.log(JSON.stringify({cases,frames,checks}));
