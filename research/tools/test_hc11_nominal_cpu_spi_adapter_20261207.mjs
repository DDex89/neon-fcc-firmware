// HC11 G7: directed ordinary CPU/Timer/ADC/SCI + nominal SPI adapter composition.
// Reuse the existing nominal shared-clock fixture; no MCU SPI register mapping.
// No production image, external device, active interrupt service or physical I/O.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
import {createNominalSpiAdapter} from './hc11e_spi_nominal_adapter.mjs';
const B=0x102b,C=0x102d,S=0x102e,D=0x102f,A=0x1030,start=0x8000;
let checks=0,adapterChecks=0,cases=0,instructions=0,conversions=0,spiFrames=0,idleRestarts=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;if(label.startsWith('SPI'))adapterChecks++;};
for(const cpol of [0,1])for(const cpha of [0,1])for(const [selector,divisor] of [2,4,16,32].entries()){
 const code=selector,div=[1,4,8,16][code],baud=[0,18][cpol],mode=[1,16][cpha];
 const sample=85;
 const frame=160*[1,3,4,13][baud>>4]*2**(baud&7),tx=0x35,rx=0xca;
 const bytes=[],emit=(...v)=>bytes.push(...v),imm=v=>emit(0x86,v),load=a=>emit(0xb6,a>>8,a&255),store=a=>emit(0xb7,a>>8,a&255);
 imm(code);store(0x1024);imm(baud);store(B);imm(12);store(C);load(S);store(0x0200);imm(tx);store(D);
 imm(mode);store(A);
 let remaining=Math.ceil((2*frame+256)/6),delayCost=0,delayInstructions=0;
 while(remaining){const n=Math.min(remaining,50000);emit(0xce,n>>8,n&255,0x09,0x26,0xfd);remaining-=n;delayCost+=3+6*n;delayInstructions+=1+2*n;}
 load(S);store(0x0201);load(D);store(0x0202);load(S);store(0x0203);
 for(let i=0;i<5;i++){load(A+i);store(0x0204+i);}
 imm(0);store(C);
 const sci=sciComposed(),timer=irqDevice([],{timerOrder:'clearWins',batteryAdcRaw:sample}),bridge=attachSciControl(timer,sci);
 const spi=createNominalSpiAdapter();
 eq(spi.initialDescriptor().control.knownMask,252,'SPI initial unknown selector');
 spi.configure({enabled:true,cpol,cpha,dividerSelector:selector});spi.select(true);
 const pairs=[[0x96,0x69],[0x35,0xca]];let issued=0,done=0,expectedAt=null;
 let elapsed=0,notifications=0;
 const expectedTimer=end=>{const ticks=end<=6?end:6+Math.floor((end-6)/div);return {clock:end,tcnt:ticks%65536,div:end<6?1:div,phase:end<=6?0:(end-6)%div,wraps:Math.floor(ticks/65536)};};
 const cpu=machine({cpuOnly:true,chunks:[{start,bytes}]},{...bridge,
  write(a,v,m){const handled=bridge.write(a,v,m);if(a===C&&v===12)sci.receiveAt(elapsed,rx);return handled;},
  afterCycles(m,end,cost,info){bridge.afterCycles(m,end,cost,info);spi.afterCycles(m,end,cost);elapsed+=cost;notifications++;const st=timer.stats();
   eq(spi.state().transport.now,end,'SPI shared clock');
   if(expectedAt!==null){
    if(end>=expectedAt){const [tx,rx]=pairs[done];eq(spi.state().pending,{id:done+1,at:expectedAt,received:rx,peerReceived:tx},'SPI completion');eq(spi.readStatus(),128,'SPI status');eq(spi.readData(),{known:true,value:rx},'SPI data');eq(spi.state().pending,null,'SPI service');eq(spi.readStatus(),0,'SPI idle status');done++;spiFrames++;expectedAt=null;}
    else eq(spi.state().pending,null,'SPI no early completion');
   }
   if(issued<2&&expectedAt===null&&end>=38){spi.start(...pairs[issued]);issued++;expectedAt=end+8*divisor;}
   eq(spi.state().transport.busy,expectedAt!==null,'SPI busy lifecycle');
   eq(end,elapsed,'CPU cumulative clock');eq(sci.state().now,end,'SCI clock');eq(st,expectedTimer(end),'prescaled timer state');}
 });
 bridge.init(cpu.m);cpu.start(start,{a:0,b:0x5a,x:0,y:0x5678,sp:0x4ff,cc:16});
 const expectedInstructions=30+delayInstructions;
 for(let i=0;i<expectedInstructions;i++){cpu.tick();instructions++;}
 const end=108+delayCost;
 eq(issued,2,'SPI frames issued');eq(done,2,'SPI frames completed');eq(expectedAt,null,'SPI idle endpoint');eq(spi.state().transport.now,end,'SPI final clock');eq(spi.state().transport.receive,pairs[1][1],'SPI final receive');spi.select(false);
 const descriptor=spi.idleRestart();idleRestarts++;
 eq(descriptor.control.knownMask,255,'SPI known reset selector');eq(descriptor.control.knownValue,4|selector,'SPI retained selector');
 eq(spi.state().transport.now,end,'SPI restart clock');eq(spi.readStatus(),0,'SPI restart status');eq(spi.readData(),{known:false,value:null},'SPI restart receive');
 eq(cpu.clock(),end,'expected total cycles');eq(notifications,expectedInstructions,'callback count');
 eq(Array.from(cpu.m.slice(0x200,0x204)),[128,240,rx,192],'clean SCI CPU observations');
 eq(Array.from(cpu.m.slice(0x204,0x209)),[mode|128,...(mode===1?Array(4).fill(sample):[81,sample,112,56])],'settled ADC CPU observations');
 eq(timer.prescale,[{clock:6,old:1,div}],'startup divider selection');
 eq(timer.stats(),expectedTimer(end),'final timer state');
 eq(timer.conversions.length,1,'one conversion');eq(timer.conversions[0].control,mode,'ADC mode');eq(timer.conversions[0].finish-timer.conversions[0].start,128,'ADC model duration');
 eq(timer.aborts.length,0,'no interrupted conversion');eq(timer.early.length,0,'no premature read');
 eq(sci.completed,[{kind:'preamble',value:null,start:14,end:14+frame},{kind:'data',value:tx,start:14+frame,end:14+2*frame}],'ordered TX history');
 eq(sci.discarded,[],'no discarded data');eq(sci.state().control,0,'serial disabled after exchange');
 const st=cpu.state();eq([st.a,st.b,st.x,st.y,st.sp,st.pc,st.steps],[0,0x5a,0,0x5678,0x4ff,start+bytes.length,expectedInstructions],'CPU context');
 cases++;conversions++;
}
console.log(JSON.stringify({cases,instructions,conversions,spiFrames,idleRestarts,checks,adapterChecks}));
