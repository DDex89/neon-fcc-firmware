// Directed offline HC11 CPU byte-address SPI + existing Timer/ADC/SCI models.
// No real device, diagnostic protocol, stock firmware, interrupts or pin timing.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
import {createSpiRegisterFixture} from './hc11e_spi_register_fixture.mjs';
import {createSpiAddressBus} from './hc11e_spi_address_bus.mjs';
const start=0x8000,TMSK2=0x1024,PACNT=0x1027,SPCR=0x1028,SPSR=0x1029,SPDR=0x102a;
const BAUD=0x102b,SCCR2=0x102d,SCSR=0x102e,SCDR=0x102f,ADCTL=0x1030;
const owned=p=>p>=SPCR&&p<=SPDR;
const checks={composition:0,reusedContract:0};
const eq=(a,b,scope,label)=>{assert.deepEqual(a,b,label);checks[scope]++;};
const delta=(a,b,label)=>eq(a,b,'composition',label);
const prior=(a,b,label)=>eq(a,b,'reusedContract',label);
const diagnostics=[];
let instructions=0,cycles=0;
for(const [selector,spiDiv] of [2,4,16,32].entries()){
 const timerDiv=[1,4,8,16][selector],baud=selector&1,adcMode=selector&1?16:1;
 const control=0x50|((selector&2)<<2)|((selector&1)<<2)|selector;
 const sample=85,spiTx=0x35+selector,spiRx=0xca-selector,sciTx=0x70+selector,sciRx=0x40+selector;
 const frame=160*2**baud,bytes=[];let expectedClock=0,expectedSteps=0;
 const emit=(cost,...v)=>{bytes.push(...v);expectedClock+=cost;expectedSteps++;};
 const imm=v=>emit(2,0x86,v),read=p=>emit(4,0xb6,p>>8,p&255),write=p=>emit(4,0xb7,p>>8,p&255);
 const set=(p,v)=>{imm(v);const at=expectedClock;write(p);return at;};
 const capture=(p,d)=>{const at=expectedClock;read(p);write(d);return at;};
 const timerWrite=set(TMSK2,selector),baudWrite=set(BAUD,baud),sciEnable=set(SCCR2,12);
 capture(SCSR,0x200);set(SCDR,sciTx);
 const adcWrite=set(ADCTL,adcMode),adcStart=adcWrite+5,adcFinish=adcStart+128;
 set(SPCR,control);capture(SPCR,0x201);
 const spiStart=set(SPDR,spiTx),spiFinish=spiStart+8*spiDiv;
 const earlyRead=capture(SPSR,0x202);
 const settled=Math.max(spiFinish,adcFinish,sciEnable+2*frame)+8;
 while(expectedClock<settled)emit(2,1);
 capture(SPSR,0x203);capture(SPDR,0x204);capture(SPSR,0x205);
 capture(BAUD,0x206);capture(SCSR,0x207);capture(SCDR,0x208);capture(SCSR,0x209);
 for(let i=0;i<5;i++)capture(ADCTL+i,0x20a+i);
 set(PACNT,0x77);capture(PACNT,0x20f);
 const timerHighAt=capture(0x100e,0x210),timerLowAt=capture(0x100f,0x211);
 set(SCCR2,0);
 const expectedTimer=end=>{const ticks=end<=6?end:6+Math.floor((end-6)/timerDiv);return {clock:end,tcnt:ticks%65536,div:end<6?1:timerDiv,phase:end<=6?0:(end-6)%timerDiv,wraps:Math.floor(ticks/65536)};};
 const timer=irqDevice([],{timerOrder:'clearWins',batteryAdcRaw:sample});
 const sci=sciComposed(),bridge=attachSciControl(timer,sci);
 const spi=createSpiRegisterFixture();spi.select(true);
 let elapsed=0,notifications=0,completed=null,firstObserved=null;
 const writes=[],reads=[],peerCalls=[],overlaps=[];
 const bus=createSpiAddressBus(spi,v=>{peerCalls.push({clock:elapsed,value:v});return spiRx;});
 const cpu=machine({cpuOnly:true,chunks:[{start,bytes}]},{...bridge,
  read(p,m){const value=owned(p)?bus.read(p,m):bridge.read(p,m);
   if(owned(p)||p===PACNT||p===BAUD||p===SCSR||p===SCDR||p>=ADCTL&&p<=ADCTL+4||p===0x100e||p===0x100f)reads.push({clock:elapsed,address:p,route:owned(p)?'spi':'existing',value:value??m[p]});
   return value;},
  write(p,v,m){if(owned(p)||p===PACNT||p===BAUD||p===SCCR2||p===SCDR||p===ADCTL||p===TMSK2)writes.push({clock:elapsed,address:p,value:v,route:owned(p)?'spi':'existing'});
   if(p===SPDR){const s=sci.state();overlaps.push({clock:elapsed,adcControl:m[ADCTL],adcCompleted:timer.conversions.length,sciActive:s.tx.active?.kind,sciHolding:s.tx.holding,sciQueuedRx:s.rx.queued,timer:timer.stats()});}
   const handled=owned(p)?bus.write(p,v,m):bridge.write(p,v,m);
   if(p===SCCR2&&v===12)sci.receiveAt(elapsed,sciRx);
   return handled;},
  afterCycles(m,end,cost,info){bridge.afterCycles(m,end,cost,info);bus.afterCycles(m,end,cost);elapsed+=cost;notifications++;
   prior(end,elapsed,'CPU cumulative clock');prior(timer.stats(),expectedTimer(end),'timer prescaler');prior(sci.state().now,end,'SCI clock');
   delta(spi.state().transport.now,end,'SPI with other device clocks');
   const p=spi.state().pending;
   if(end<spiFinish)delta(p,null,'no early SPI completion');
   if(p&&!completed){completed=p;firstObserved=end;delta(p,{id:1,at:spiFinish,received:spiRx,peerReceived:spiTx},'SPI completion while peripherals share clock');}
  }
 });
 bridge.init(cpu.m);cpu.start(start,{a:0,b:0x5a,x:0,y:0x5678,sp:0x4ff,cc:16});
 cpu.m.set([0x11,0x22,0x33],SPCR);
 for(let i=0;i<expectedSteps;i++)cpu.tick();
 delta(overlaps,[{clock:spiStart,adcControl:adcMode,adcCompleted:0,sciActive:'preamble',sciHolding:sciTx,sciQueuedRx:1,timer:expectedTimer(spiStart)}],'CPU SPDR write overlaps active ADC, SCI TX/RX, timer');
 delta(peerCalls,[{clock:spiStart,value:spiTx}],'only CPU initiated SPI');
 delta(writes.filter(x=>x.route==='spi').map(x=>[x.address,x.value]),[[SPCR,control],[SPDR,spiTx]],'SPI writes owned');
 delta(reads.filter(x=>x.route==='spi').map(x=>[x.address,x.value]),[[SPCR,control],[SPSR,0],[SPSR,128],[SPDR,spiRx],[SPSR,0]],'SPI reads owned and serviced');
 delta(earlyRead<spiFinish,true,'early CPU status boundary');
 delta(completed,{id:1,at:spiFinish,received:spiRx,peerReceived:spiTx},'one completed SPI frame');
 delta(firstObserved>=spiFinish&&firstObserved-spiFinish<4,true,'completion sampled at instruction boundary');
 delta(Array.from(cpu.m.slice(SPCR,SPDR+1)),[0x11,0x22,0x33],'SPI backing bytes unmodified');
 delta(Array.from(cpu.m.slice(0x201,0x206)),[control,0,128,spiRx,0],'CPU SPI observations');
 delta(cpu.m[0x206],baud,'adjacent SCI BAUD observed');delta(cpu.m[0x20f],0x77,'adjacent timer PACNT observed');
 delta(cpu.m[PACNT],0x77,'adjacent timer PACNT stored');
 delta(spi.state().pending,null,'SPI service complete');delta(spi.state().transport.busy,false,'SPI idle');
 prior(cpu.clock(),expectedClock,'CPU total cycles');prior(notifications,expectedSteps,'callback count');
 prior(timer.prescale,[{clock:timerWrite+4,old:1,div:timerDiv}],'prescale setup');
 prior(timer.conversions.length,1,'one ADC sequence');
 prior(timer.conversions[0].control,adcMode,'ADC mode');prior(timer.conversions[0].start,adcStart,'ADC start');prior(timer.conversions[0].finish,adcFinish,'ADC finish');
 prior(timer.aborts.length,0,'ADC aborts');prior(timer.early.length,0,'ADC early reads');
 prior(Array.from(cpu.m.slice(0x20a,0x20f)),[adcMode|128,...(adcMode===1?Array(4).fill(sample):[81,sample,112,56])],'CPU ADC samples');
 prior([cpu.m[0x200],...cpu.m.slice(0x207,0x20a)],[128,240,sciRx,192],'CPU SCI samples');
 prior(sci.completed,[{kind:'preamble',value:null,start:sciEnable,end:sciEnable+frame},{kind:'data',value:sciTx,start:sciEnable+frame,end:sciEnable+2*frame}],'SCI TX history');
 prior(sci.discarded,[],'SCI discarded');prior(sci.state().control,0,'SCI disabled');
 delta([cpu.m[0x210],cpu.m[0x211]],[expectedTimer(timerHighAt).tcnt>>8,expectedTimer(timerLowAt).tcnt&255],'CPU timer byte reads');
 const st=cpu.state();prior([st.a,st.b,st.x,st.y,st.sp,st.pc,st.steps],[0,0x5a,0,0x5678,0x4ff,start+bytes.length,expectedSteps],'CPU context');
 diagnostics.push({selector,spiDiv,timerDiv,baud,adcMode,fixtureSha256:createHash('sha256').update(Buffer.from(bytes)).digest('hex'),instructions:expectedSteps,cycles:expectedClock,spiStart,spiFinish,firstObserved,adcStart,adcFinish,sciEnable,sciEnd:sciEnable+2*frame,observations:Array.from(cpu.m.slice(0x200,0x212)),overlaps,writes,reads,adcHistory:timer.conversions,sciHistory:sci.completed});
 instructions+=expectedSteps;cycles+=expectedClock;
}
console.log(JSON.stringify({cases:diagnostics.length,instructions,cycles,spiFrames:diagnostics.length,adcSequences:diagnostics.length,sciTxDataFrames:diagnostics.length,sciRxFrames:diagnostics.length,checks,totalChecks:checks.composition+checks.reusedContract,diagnostics}));
