// Offline ordinary CPU, timer and clean SCI composition. No ECU image, external events or hardware.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
const B=0x102b,C=0x102d,S=0x102e,D=0x102f,start=0x8000;
let checks=0,cases=0,instructions=0;
const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++;};
for(let p=0;p<4;p++)for(let r=0;r<8;r++)for(const wordBus of [false,true]){
 const baud=16*p+r,frame=160*[1,3,4,13][p]*2**r,tx=(baud^0x55)&255,rx=tx^255;
 const bytes=[],emit=(...v)=>bytes.push(...v),imm=v=>emit(0x86,v),load=a=>emit(0xb6,a>>8,a&255),store=a=>emit(0xb7,a>>8,a&255);
 imm(baud);store(B);imm(12);store(C);load(S);store(0x0200);imm(tx);store(D);
 let remaining=Math.ceil((2*frame+20)/6),delayCost=0,delayInstructions=0;
 while(remaining){const n=Math.min(remaining,50000);emit(0xce,n>>8,n&255,0x09,0x26,0xfd);remaining-=n;delayCost+=3+6*n;delayInstructions+=1+2*n;}
 load(S);store(0x0201);load(D);store(0x0202);load(S);store(0x0203);imm(0);store(C);
 const sci=sciComposed(),timer=irqDevice([],{timerOrder:"clearWins",wordBus}),bridge=attachSciControl(timer,sci);
 let notifications=0,elapsed=0;
 const cpu=machine({cpuOnly:true,chunks:[{start,bytes}]},{...bridge,
  write(a,v,m){const handled=bridge.write(a,v,m);if(a===C&&v===12)sci.receiveAt(elapsed,rx);return handled;},
  afterCycles(m,end,cost,info){bridge.afterCycles(m,end,cost,info);elapsed+=cost;notifications++;
   eq(end,elapsed,'cumulative clock');eq(sci.state().now,end,'SCI clock');
   const st=timer.stats();eq(st.clock,end,'timer clock');eq(st.tcnt,end%65536,'counter');eq(st.wraps,Math.floor(end/65536),'counter wraps');
  }
 });
 bridge.init(cpu.m);cpu.start(start,{a:0,b:0x5a,x:0,y:0x5678,sp:0x4ff,cc:16});
 const expectedInstructions=16+delayInstructions;
 for(let i=0;i<expectedInstructions;i++){cpu.tick();instructions++;}
 const end=56+delayCost;
 eq(cpu.clock(),end,'independent expected total');eq(notifications,expectedInstructions,'callback count');
 eq(Array.from(cpu.m.slice(0x200,0x204)),[128,240,rx,192],'clean CPU observations');
 eq(sci.completed,[{kind:'preamble',value:null,start:8,end:8+frame},{kind:'data',value:tx,start:8+frame,end:8+2*frame}],'absolute TX history');
 eq(sci.discarded,[],'no discarded data');eq(sci.state().control,0,'disabled after exchange');
 eq(timer.stats(),{clock:end,tcnt:end%65536,div:1,phase:0,wraps:Math.floor(end/65536)},'final timer state');
 const st=cpu.state();eq([st.a,st.b,st.x,st.y,st.sp,st.pc,st.steps],[0,0x5a,0,0x5678,0x4ff,start+bytes.length,expectedInstructions],'CPU context');
 cases++;
}
console.log(JSON.stringify({cases,instructions,checks}));
