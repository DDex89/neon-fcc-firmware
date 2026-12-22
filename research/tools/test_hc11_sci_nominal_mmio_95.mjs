// Ordinary synthetic CPU/SCI register integration; no ECU image or device I/O.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
const B=0x102b,C=0x102d,S=0x102e,D=0x102f,start=0x8000;
let cases=0,checks=0,instructions=0;
const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++;};
for(let p=0;p<4;p++)for(let r=0;r<8;r++)for(const tx of [0x35,0xca]){
 const baud=16*p+r,frame=160*[1,3,4,13][p]*2**r,rx=tx^255;
 const bytes=[],emit=(...v)=>bytes.push(...v),imm=v=>emit(0x86,v),load=a=>emit(0xb6,a>>8,a&255),store=a=>emit(0xb7,a>>8,a&255);
 imm(baud);store(B);imm(12);store(C);load(S);store(0x0200);imm(tx);store(D);
 let remaining=Math.ceil((2*frame+20)/6),delayCost=0,delayInstructions=0;
 while(remaining){const n=Math.min(remaining,50000);emit(0xce,n>>8,n&255,0x09,0x26,0xfd);remaining-=n;delayCost+=3+6*n;delayInstructions+=1+2*n;}
 load(S);store(0x0201);load(D);store(0x0202);load(S);store(0x0203);imm(0);store(C);
 const sci=sciComposed(),ops=[];let time=0,notifications=0;
 const timer={read(){},write(){return false;},afterCycles(_m,end){time=end;},stats(){return {clock:time};}};
 const bridge=attachSciControl(timer,sci);
 const cpu=machine({cpuOnly:true,chunks:[{start,bytes}]},{...bridge,
  read(a,m){const v=bridge.read(a,m);if(a>=B&&a<=D)ops.push(['read',a,v,time]);return v;},
  write(a,v,m){const handled=bridge.write(a,v,m);if(a>=B&&a<=D){ops.push(['write',a,v,time]);if(a===C&&v===12)sci.receiveAt(time,rx);}return handled;},
  afterCycles(m,end,cost,info){bridge.afterCycles(m,end,cost,info);notifications++;eq(sci.state().now,end,'SCI clock');eq(time,end,'bridge clock');}
 });
 cpu.start(start,{a:0,b:0x5a,x:0,y:0x5678,sp:0x4ff,cc:0});
 const expectedInstructions=16+delayInstructions;
 for(let i=0;i<expectedInstructions;i++){cpu.tick();instructions++;}
 const t=8,finish=26+delayCost;
 eq(ops,[['write',B,baud,2],['write',C,12,t],['read',S,128,12],['write',D,tx,22],['read',S,240,finish],['read',D,rx,finish+8],['read',S,192,finish+16],['write',C,0,finish+26]],'ordinary register chronology');
 eq(Array.from(cpu.m.slice(0x200,0x204)),[128,240,rx,192],'CPU observations');
 eq(sci.completed,[{kind:'preamble',value:null,start:t,end:t+frame},{kind:'data',value:tx,start:t+frame,end:t+2*frame}],'frame history');
 eq(sci.discarded,[],'no discarded data');eq(sci.state().control,0,'disabled after transfer');
 eq(cpu.clock(),finish+30,'total cycles');eq(notifications,expectedInstructions,'callback count');
 const state=cpu.state();eq([state.a,state.b,state.x,state.y,state.sp,state.pc,state.steps],[0,0x5a,0,0x5678,0x4ff,start+bytes.length,expectedInstructions],'final context');
 cases++;
}
console.log(JSON.stringify({cases,instructions,checks}));
