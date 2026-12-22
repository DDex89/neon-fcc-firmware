// Generic offline free-running timer and clean SCI clock composition.
// No external inputs, interrupt delivery, production image or device I/O.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
const start=0x8000,C=0x102d,S=0x102e,D=0x102f;
let checks=0,cases=0,instructions=0,observations=0;
const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++;};
for(const baud of [0,1,2,16,17,32,33,48])for(let ps=0;ps<4;ps++)for(const timerOrder of ['clearWins','setWins']){
 const f=160*[1,3,4,13][baud>>4]*2**(baud&7),div=[1,4,8,16][ps];
 const timer=irqDevice([],{timerOrder}),sci=sciComposed({baud}),bridge=attachSciControl(timer,sci);
 const cpu=machine({cpuOnly:true,chunks:[{start,bytes:[1,0x20,0xfd]}]},bridge);
 timer.init(cpu.m);cpu.start(start,{a:0x35,b:0x9a,x:0x4000,y:0x5000,sp:0x4ff,cc:0x10});
 bridge.write(0x1024,ps,cpu.m);cpu.tick();instructions++;
 eq(cpu.clock(),2,'first instruction');eq(timer.stats().div,div,'prescaler');eq(timer.stats().tcnt,2,'initial counter');
 const origin=cpu.clock(),tx=(baud+ps)&255,rx=255-tx;
 sci.write(C,12);eq(sci.read(S),128,'preamble');sci.write(D,tx);sci.receiveAt(origin,rx);
 for(let j=1;j<=2;j++){
  const target=origin+j*f;
  while(cpu.clock()<target){cpu.tick();instructions++;}
  const elapsed=cpu.clock(),ticks=2+Math.floor((elapsed-2)/div),stats=timer.stats();
  eq(stats.clock,elapsed,'timer clock');eq(sci.state().now,elapsed,'SCI clock');eq(stats.tcnt,ticks%65536,'free-running counter');eq(stats.phase,(elapsed-2)%div,'prescaler phase');eq(stats.wraps,Math.floor(ticks/65536),'counter wraps');eq(cpu.m[0x100e]*256+cpu.m[0x100f],ticks%65536,'counter bytes');eq(sci.completed.length,j,'completed frame count');
  if(j===1){eq(sci.read(S),160,'clean RX and active TX');eq(sci.read(D),rx,'received byte');}
  else{eq(sci.read(S),208,'idle and completed TX');sci.read(D);eq(sci.read(S),192,'idle consumed');}
  observations++;
 }
 eq(sci.completed,[{kind:'preamble',value:null,start:origin,end:origin+f},{kind:'data',value:tx,start:origin+f,end:origin+2*f}],'absolute history');eq(sci.discarded,[],'no discarded data');eq(sci.resets,[],'no resets');const st=cpu.state();eq([st.a,st.b,st.x,st.y,st.sp,st.cc],[0x35,0x9a,0x4000,0x5000,0x4ff,0x10],'CPU context');eq(cpu.m[0x1022],0,'interrupt masks disabled');cases++;
}
console.log(JSON.stringify({checks,cases,instructions,observations}));
