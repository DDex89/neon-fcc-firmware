// Ordinary synthetic CPU/timer/ADC/SCI sequence, offline only.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
const B=0x102b,C=0x102d,S=0x102e,D=0x102f,A=0x1030,start=0x8000;
let cases=0,checks=0,instructions=0,conversions=0,framePairs=0;
const eq=(actual,expected,label)=>{assert.deepEqual(actual,expected,label);checks++;};
for(const baud of [0,18])for(const sample of [85,170])for(const modes of [[1,16,2],[2,16,1]]){
 const frame=160*[1,3,4,13][baud>>4]*2**(baud&7),payloads=[0x35,0xca,0x59];
 const bytes=[],emit=(...v)=>bytes.push(...v),imm=v=>emit(0x86,v),load=a=>emit(0xb6,a>>8,a&255),store=a=>emit(0xb7,a>>8,a&255);
 const delay=Math.ceil((2*frame+256)/6);
 imm(baud);store(B);imm(12);store(C);
 for(let j=0;j<modes.length;j++){
  const out=0x200+9*j;
  load(S);store(out);imm(payloads[j]);store(D);imm(modes[j]);store(A);
  emit(0xce,delay>>8,delay&255,0x09,0x26,0xfd);
  load(S);store(out+1);load(D);store(out+2);load(S);store(out+3);
  for(let i=0;i<5;i++){load(A+i);store(out+4+i);}
 }
 imm(0);store(C);
 const sci=sciComposed(),timer=irqDevice([],{timerOrder:'clearWins',batteryAdcRaw:sample}),bridge=attachSciControl(timer,sci);
 let elapsed=0,notifications=0;
 const cpu=machine({cpuOnly:true,chunks:[{start,bytes}]},{...bridge,
  write(a,v,m){const handled=bridge.write(a,v,m);if(a===D)sci.receiveAt(elapsed,v^255);return handled;},
  afterCycles(m,end,cost,info){bridge.afterCycles(m,end,cost,info);elapsed+=cost;notifications++;
   const st=timer.stats();eq(end,elapsed,'cumulative clock');eq(st.clock,end,'timer clock');eq(sci.state().now,end,'SCI clock');eq(st.tcnt,end%65536,'counter');eq(st.wraps,Math.floor(end/65536),'wraps');}
 });
 bridge.init(cpu.m);cpu.start(start,{a:0,b:0x5a,x:0,y:0x5678,sp:0x4ff,cc:16});
 const expectedInstructions=6+modes.length*(23+2*delay),end=18+modes.length*(87+6*delay);
 for(let i=0;i<expectedInstructions;i++){cpu.tick();instructions++;}
 eq(cpu.clock(),end,'total cycles');eq(notifications,expectedInstructions,'callback count');
 for(let j=0;j<modes.length;j++){
  const mode=modes[j],out=0x200+9*j,values=[81,sample,112,56];
  eq(Array.from(cpu.m.slice(out,out+4)),[j===0?128:192,240,payloads[j]^255,192],'clean serial observations');
  eq(Array.from(cpu.m.slice(out+4,out+9)),[mode|128,...(mode===16?values:Array(4).fill(values[mode]))],'settled ADC observations');
  framePairs++;conversions++;
 }
 eq(timer.conversions.map(x=>x.control),modes,'conversion order');
 eq(timer.conversions.map(x=>x.finish-x.start),modes.map(()=>128),'conversion durations');
 eq(timer.aborts.length,0,'no interrupted conversion');eq(timer.early.length,0,'no premature read');
 eq(sci.completed.map(x=>[x.kind,x.value]),[['preamble',null],...payloads.map(v=>['data',v])],'TX order');
 eq(sci.completed.map(x=>x.end-x.start),Array(4).fill(frame),'TX durations');
 eq(sci.discarded,[],'no discarded data');eq(sci.state().control,0,'disabled after sequence');
 const st=cpu.state();eq([st.a,st.b,st.x,st.y,st.sp,st.pc,st.steps],[0,0x5a,0,0x5678,0x4ff,start+bytes.length,expectedInstructions],'CPU context');
 cases++;
}
console.log(JSON.stringify({cases,instructions,conversions,framePairs,checks}));
