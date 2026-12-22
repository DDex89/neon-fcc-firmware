// Offline nominal clock composition. No CPU program, ROM, external events or device I/O.
import assert from 'node:assert/strict';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
const C=0x102d,S=0x102e,D=0x102f;
let checks=0,cases=0,frames=0;
const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++;};
for(let p=0;p<4;p++)for(let r=0;r<8;r++)for(const timerOrder of ['clearWins','setWins'])for(const wordBus of [false,true]){
 const baud=16*p+r,f=160*[1,3,4,13][p]*2**r;
 const opts={timerOrder,wordBus},quiet=irqDevice([],opts),timer=irqDevice([],opts),sci=sciComposed({baud}),bridge=attachSciControl(timer,sci);
 const a=new Uint8Array(65536),b=new Uint8Array(65536);
 quiet.init(a);bridge.init(b);let t=0;
 function compare(){eq(timer.stats(),quiet.stats(),'timer statistics independent of SCI');eq(b,a,'timer backing state independent of SCI');eq(sci.state().now,t,'shared clock');eq(timer.stats().clock,t,'timer clock');}
 function advance(end){const cost=end-t;quiet.afterCycles(a,end,cost,{kind:'bus'});bridge.afterCycles(b,end,cost,{kind:'bus'});t=end;compare();}
 bridge.write(C,12,b);compare();advance(f);
 for(const value of [0x35,0xca]){
  eq(bridge.read(S,b),192,'ready');bridge.write(D,value,b);sci.receiveAt(t,value^255);compare();
  advance(t+Math.floor(f/2));advance(t+Math.ceil(f/2));
  eq(bridge.read(S,b),224,'complete');eq(bridge.read(D,b),value^255,'received byte');eq(bridge.read(S,b),192,'consumed');compare();frames++;
 }
 bridge.write(C,0,b);compare();
 eq(sci.completed,[{kind:'preamble',value:null,start:0,end:f},{kind:'data',value:0x35,start:f,end:2*f},{kind:'data',value:0xca,start:2*f,end:3*f}],'clean frame history');eq(sci.discarded,[],'no discarded data');cases++;
}
console.log(JSON.stringify({cases,frames,checks}));
