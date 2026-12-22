// Ordinary offline synthetic CPU/timer/ADC/SCI composition across one timer rollover.
// No production image, external device, active interrupt service or physical I/O.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
const B=0x102b,C=0x102d,S=0x102e,D=0x102f,A=0x1030,start=0x8000;
let checks=0,cases=0,instructions=0,conversions=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
for(const [code,div] of [1,4,8,16].entries()){
 const sample=85,baud=0,mode=1,wrap=6+(65536-6)*div;
 const frame=160*[1,3,4,13][baud>>4]*2**(baud&7),tx=0x35,rx=0xca;
 const bytes=[],emit=(...v)=>bytes.push(...v),imm=v=>emit(0x86,v),load=a=>emit(0xb6,a>>8,a&255),store=a=>emit(0xb7,a>>8,a&255);
 let warmRemaining=Math.ceil((wrap-120)/6),warmCost=0,warmInstructions=0;
 imm(code);store(0x1024);imm(baud);store(B);
 while(warmRemaining){const n=Math.min(warmRemaining,50000);emit(0xce,n>>8,n&255,0x09,0x26,0xfd);warmRemaining-=n;warmCost+=3+6*n;warmInstructions+=1+2*n;}
 imm(12);store(C);load(S);store(0x0200);imm(tx);store(D);
 imm(mode);store(A);
 let remaining=Math.ceil((2*frame+256)/6),delayCost=0,delayInstructions=0;
 while(remaining){const n=Math.min(remaining,50000);emit(0xce,n>>8,n&255,0x09,0x26,0xfd);remaining-=n;delayCost+=3+6*n;delayInstructions+=1+2*n;}
 load(S);store(0x0201);load(D);store(0x0202);load(S);store(0x0203);
 for(let i=0;i<5;i++){load(A+i);store(0x0204+i);}
 imm(0);store(C);
 const sci=sciComposed(),timer=irqDevice([],{timerOrder:'clearWins',batteryAdcRaw:sample}),bridge=attachSciControl(timer,sci);
 let elapsed=0,notifications=0,wrapTransitions=0;
 const expectedTimer=end=>{const ticks=end<=6?end:6+Math.floor((end-6)/div);return {clock:end,tcnt:ticks%65536,div:end<6?1:div,phase:end<=6?0:(end-6)%div,wraps:Math.floor(ticks/65536)};};
 const cpu=machine({cpuOnly:true,chunks:[{start,bytes}]},{...bridge,
  write(a,v,m){const handled=bridge.write(a,v,m);if(a===C&&v===12)sci.receiveAt(elapsed,rx);return handled;},
  afterCycles(m,end,cost,info){bridge.afterCycles(m,end,cost,info);elapsed+=cost;notifications++;const st=timer.stats();
   eq(end,elapsed,'CPU cumulative clock');eq(sci.state().now,end,'SCI clock');eq(st,expectedTimer(end),'prescaled timer state');if(end-cost<wrap&&end>=wrap)wrapTransitions++;}
 });
 bridge.init(cpu.m);cpu.start(start,{a:0,b:0x5a,x:0,y:0x5678,sp:0x4ff,cc:16});
 const expectedInstructions=30+warmInstructions+delayInstructions;
 for(let i=0;i<expectedInstructions;i++){cpu.tick();instructions++;}
 const end=108+warmCost+delayCost;
 eq(cpu.clock(),end,'expected total cycles');eq(notifications,expectedInstructions,'callback count');
 eq(Array.from(cpu.m.slice(0x200,0x204)),[128,240,rx,192],'clean SCI CPU observations');
 eq(Array.from(cpu.m.slice(0x204,0x209)),[mode|128,...(mode===1?Array(4).fill(sample):[81,sample,112,56])],'settled ADC CPU observations');
 eq(timer.prescale,[{clock:6,old:1,div}],'startup divider selection');
 eq(timer.stats(),expectedTimer(end),'final timer state');
 eq(timer.conversions.length,1,'one conversion');eq(timer.conversions[0].control,mode,'ADC mode');eq(timer.conversions[0].finish-timer.conversions[0].start,128,'ADC model duration');
 eq(timer.aborts.length,0,'no interrupted conversion');eq(timer.early.length,0,'no premature read');
 eq(sci.completed,[{kind:'preamble',value:null,start:14+warmCost,end:14+warmCost+frame},{kind:'data',value:tx,start:14+warmCost+frame,end:14+warmCost+2*frame}],'ordered TX history');
 eq(wrapTransitions,1,'one observed wrap transition');
 eq(timer.stats().wraps,1,'one timer rollover');
 eq(timer.conversions[0].start<wrap&&wrap<timer.conversions[0].finish,true,'ADC active at rollover');
 eq(sci.completed[0].start<wrap&&wrap<sci.completed[0].end,true,'SCI preamble active at rollover');
 eq(sci.discarded,[],'no discarded data');eq(sci.state().control,0,'serial disabled after exchange');
 const st=cpu.state();eq([st.a,st.b,st.x,st.y,st.sp,st.pc,st.steps],[0,0x5a,0,0x5678,0x4ff,start+bytes.length,expectedInstructions],'CPU context');
 cases++;conversions++;
}
console.log(JSON.stringify({cases,instructions,conversions,checks}));
