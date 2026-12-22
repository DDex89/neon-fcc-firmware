// Synthetic offline CPU normal-mode reset vectors + selected peripheral epoch contract.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createResetPeripheralEpoch} from './hc11e_reset_peripheral_epoch.mjs';
const checks={transition:0,reused:0}, diagnostics=[];
const eq=(k,a,b,l)=>{assert.deepEqual(a,b,l);checks[k]++};
const d=(...x)=>eq('transition',...x),r=(...x)=>eq('reused',...x);
const guard=(f,p)=>{assert.throws(f,p);checks.transition++};
const START=0x4000,SPCR=0x1028,SPSR=0x1029,SPDR=0x102a,BAUD=0x102b,SCCR2=0x102d,SCSR=0x102e,SCDR=0x102f,ADCTL=0x1030;
const causes=[['external',0xfffe,0x9000],['por',0xfffe,0x9000],['clockMonitor',0xfffc,0x9100],['cop',0xfffa,0x9200]];
function assembler(){const bytes=[];let cycles=0,steps=0;const emit=(c,...v)=>{cycles+=c;steps++;bytes.push(...v)};const imm=v=>emit(2,0x86,v),read=p=>emit(4,0xb6,p>>8,p&255),write=p=>emit(4,0xb7,p>>8,p&255);
 return {bytes,get cycles(){return cycles},get steps(){return steps},set(p,v){imm(v);const t=cycles;write(p);return t;},capture(p,q){read(p);write(q)},nopTo(t){while(cycles<t)emit(2,1)}};}
let instructions=0,oldCycles=0,newCycles=0,notifications=0,lateWindows=0,isolatedGuards=0;
const valid={priorBaud:0,priorDivider:0,baudPolicy:"summary",sample:85,peerByte:v=>v};
for(const [patch,err] of [[{priorDivider:4},/SPR seed/],[{baudPolicy:"implicit"},/BAUD policy/],[{priorBaud:8},/BAUD bits/],[{peerByte:null},/synthetic peer/]]){guard(()=>createResetPeripheralEpoch({...valid,...patch}),err);isolatedGuards++;}
const standalone=createResetPeripheralEpoch(valid),memory=new Uint8Array(65536);guard(()=>standalone.supplyAdcReadiness(),/initialize epoch first/);isolatedGuards++;standalone.init(memory);guard(()=>standalone.init(memory),/fresh epoch initialization only/);isolatedGuards++;
for(const [cause,vector,target] of causes)for(const baudPolicy of ['summary','retain'])for(const [selector,div] of [2,4,16,32].entries())for(const cut of ['active','pending','settled']){
 const initialBaud=0x10|(selector+1),initialFrame=480*2**(selector+1),oldRx=0xa0+selector,oldSciRx=0x40+selector;
 const p=assembler();p.set(0x1024,selector);p.set(0x1022,0x80);
 const oldCompare=6+Math.floor((24-6)/[1,4,8,16][selector])+1;
 p.set(0x1016,oldCompare>>8);p.set(0x1017,oldCompare&255);p.set(BAUD,initialBaud);const oldEnable=p.set(SCCR2,12);p.capture(SCSR,0x240);p.set(SCDR,0x33);
 const oldAdcWrite=p.set(ADCTL,1);p.set(SPCR,0x50|selector);const oldSpiStart=p.set(SPDR,0x66);
 const activeCut=p.cycles,pendingCut=Math.max(oldSpiStart+8*div,oldAdcWrite+133)+2,settledCut=oldEnable+2*initialFrame+2;
 p.nopTo({active:activeCut,pending:pendingCut,settled:settledCut}[cut]);
 const q=assembler();const captures=[[SPCR,0x200],[SPSR,0x201],[BAUD,0x202],[SCCR2,0x203],[SCSR,0x204],[0x103d,0x205],[0x1024,0x206],[0x1022,0x207],[0x1023,0x208],[0x1016,0x209],[0x1017,0x20a]];
 for(const [a,b] of captures)q.capture(a,b);
 const initialSteps=q.steps;
 q.set(BAUD,0);const newEnable=q.set(SCCR2,12);q.capture(SCSR,0x210);q.set(SCDR,0x71);
 const newAdcWrite=q.set(ADCTL,1),adcProgramStep=q.steps;const newSelector=(selector+1)&3,newDiv=[2,4,16,32][newSelector];q.set(SPCR,0x54|newSelector);const newSpiStart=q.set(SPDR,0x72);
 q.nopTo(Math.max(newEnable+320,newAdcWrite+133,newSpiStart+8*newDiv)+6);
 q.capture(SPSR,0x211);q.capture(SPDR,0x212);q.capture(SPSR,0x213);q.capture(SCSR,0x214);q.capture(SCDR,0x215);q.capture(SCSR,0x216);
 for(let i=0;i<5;i++)q.capture(ADCTL+i,0x217+i);
 // Append a verified WAI solely for the stale-event horizon control.
 q.bytes.push(0x3e);
 const chunks=[{start:START,bytes:p.bytes},{start:target,bytes:q.bytes},{start:vector,bytes:[target>>8,target&255]}];
 d(chunks.every((a,i)=>chunks.every((b,j)=>i===j||a.start+a.bytes.length<=b.start||b.start+b.bytes.length<=a.start)),true,"nonoverlapping synthetic image regions");
 const seed={a:0x12,b:0x34,x:0x4567,y:0x89ab,sp:0x4ff,cc:0x2b};
 let epoch=0,offset=0,absolute=0,callbackCount=0,resetCallback=null;const peerCalls=[];
 const mk=(priorBaud,priorDivider,policy,sample,rx)=>createResetPeripheralEpoch({priorBaud,priorDivider,baudPolicy:policy,sample,peerByte:v=>{peerCalls.push({epoch,value:v,absolute});return rx}});
 let dev=mk(0,selector,'retain',85,oldRx);
 const cpu=machine({cpuOnly:true,chunks},{read(a,m){return dev.read(a,m)},write(a,v,m){const ret=dev.write(a,v,m);if(a===SCCR2&&v===12)dev.receiveAt(absolute-offset,epoch?0x91:oldSciRx);return ret;},afterCycles(m,end,cost,ev){dev.afterCycles(m,end,cost,ev);d(offset+end,absolute+cost,'absolute model clock');absolute=offset+end;callbackCount++;const s=dev.snapshot();r([s.timer.clock,s.sci.now,s.spi.transport.now],[end,end,end],'local clocks');if(ev.kind==='cpuReset')resetCallback={end,cost,cause:ev.cause,vector:ev.vector,absolute};}});
 dev.init(cpu.m);dev.select(true);dev.supplyAdcReadiness();cpu.start(START,{...seed,cc:16});
 for(let i=0;i<p.steps;i++)cpu.tick();
 const old=dev,pre=old.snapshot(),before=cpu.clock();r(before,p.cycles,'old program clock');
 d(cpu.m[0x1022]&128,128,'old OC1 mask enabled');d(cpu.m[0x1023]&128,128,'old OC1 flag actually set');
 d(pre.spcr.value,0x50|selector,'old configured SPI');d(pre.sci.baud,initialBaud,'old configured SCI');
 d(pre.spi.transport.busy,cut==='active','old SPI active cut');d(!!pre.spi.pending,cut!=='active','old unserviced SPI pending');
 d(pre.adc.ready,cut!=='active','old ADC cut');d(!!pre.sci.tx.active,cut!=='settled','old SCI active cut');d(pre.sci.rx.queued,cut==='settled'?0:1,'old SCI RX cut');
 // Explicit host epoch replacement at an instruction boundary; same CPU object.
 offset=absolute;epoch=1;dev=mk(pre.sci.baud,pre.spcr.value&3,baudPolicy,177,0x92);dev.init(cpu.m);
 const zero=dev.snapshot();d(zero.timer,{clock:0,tcnt:0,div:1,phase:0,wraps:0},'fresh timer origin');
 d(zero.spcr,{knownMask:255,value:4|selector},'retained SPR / reset control');d(zero.spi.pending,null,'no old pending SPI');d(zero.spi.transport.receive,null,'no old receive');d(zero.spi.transport.selected,false,'host selection released');
 d(zero.adc,{powered:false,configured:false,ready:false,conversions:[],aborts:[]},'ADC disabled and unknown');
 d(zero.sciCompleted,[],'new SCI history');d(zero.sci.rx.queued,0,'new SCI queue');d(zero.sci.tx.active,null,'new SCI TX idle');
 d(cpu.m[0x103c]&15,6,'PSEL reset subset');d(cpu.m[0x103d],1,'fixed INIT reset byte');
 guard(()=>cpu.rb(SPDR),/indeterminate fixture read/);guard(()=>cpu.rb(ADCTL),/indeterminate reset ADCTL/);guard(()=>cpu.rb(0x1031),/no fresh complete ADC/);guard(()=>cpu.rb(0x1010),/indeterminate input capture/);guard(()=>cpu.rb(SCDR),/no fresh SCI receive/);guard(()=>dev.write(ADCTL,1,cpu.m),/ADC disabled/);
 const st=cpu.resetCPU(cause,seed);r(st.pc,target,'normal reset vector');r(st.cc,seed.cc|0xd0,'CCR defined bits');r(cpu.getPowerMode(),'running','reset running');
 d(resetCallback,{end:3,cost:3,cause,vector,absolute:before+3},'reset callback/absolute coordinate');d(dev.snapshot().timer.tcnt,3,'first 3 E cycles after epoch origin');
 for(let i=0;i<initialSteps;i++)cpu.tick();
 const expBaud=baudPolicy==='summary'?4:initialBaud&7;
 d(Array.from(cpu.m.slice(0x200,0x20b)),[4|selector,0,expBaud,0,192,1,0,0,0,255,255],'CPU initial register observations');
 guard(()=>cpu.rb(ADCTL),/indeterminate reset ADCTL/);guard(()=>cpu.rb(SPDR),/indeterminate fixture read/);
 dev.supplyAdcReadiness();dev.select(true);
 for(let i=initialSteps;i<q.steps;i++){cpu.tick();if(i+1===adcProgramStep){d(cpu.rb(ADCTL),1,"explicit ADCTL write makes control known");guard(()=>cpu.rb(0x1031),/no fresh complete ADC/);}}
 const post=dev.snapshot();d(old.snapshot(),pre,'old epoch frozen; no stale event advances');d(post.adc.conversions.length,1,'one new ADC sequence');
 d(post.adc.conversions[0].start,newAdcWrite+3+5,'fresh ADC timing');d(post.adc.conversions[0].finish,newAdcWrite+3+133,'fresh ADC complete');
 d(Array.from(cpu.m.slice(0x210,0x21c)),[128,128,0x92,0,240,0x91,192,129,177,177,177,177],'fresh CPU data, not pre-reset samples');
 d(post.spi.pending,null,'new SPI serviced');d(post.spi.transport.receive,0x92,'new SPI receive');d(post.sciCompleted,[{kind:'preamble',value:null,start:newEnable+3,end:newEnable+163},{kind:'data',value:0x71,start:newEnable+163,end:newEnable+323}],'new SCI only');
 d(peerCalls,[{epoch:0,value:0x66,absolute:oldSpiStart},{epoch:1,value:0x72,absolute:before+3+newSpiStart}],'one CPU SPI transaction each epoch');
 r(cpu.clock(),3+q.cycles,'new program clock');r(cpu.state().pc,target+q.bytes.length-1,'new program end before WAI');
 d(absolute,before+3+q.cycles,'absolute final time');d(callbackCount,p.steps+q.steps+1,'reset plus instruction callbacks');
 let lateWindow=null,extraInstructions=0;
 const oldHorizon=Math.max(oldEnable+2*initialFrame,oldAdcWrite+133,oldSpiStart+8*div);
 if(cut!=='settled'&&absolute<=oldHorizon){
   cpu.tick();extraInstructions++;const advance=Math.max(0,oldHorizon+1-absolute);
   if(advance)cpu.advanceWait(advance);
   const late=dev.snapshot();d(cpu.getPowerMode(),'wait','bounded late horizon WAI');d(absolute>oldHorizon,true,'old scheduled events now in the past');
   d(old.snapshot(),pre,'retired epoch still frozen beyond old completion');d(late.sciCompleted,post.sciCompleted,'no stale SCI output');
   d(late.adc.conversions,post.adc.conversions,'no stale ADC conversion');d(late.spi.pending,null,'no stale SPI pending');d(late.spi.transport.receive,0x92,'no stale SPI receive');
   d(peerCalls.length,2,'no extra SPI request');lateWindows++;lateWindow={oldHorizon,absolute,advance};
 }
 instructions+=p.steps+q.steps+extraInstructions;oldCycles+=before;newCycles+=cpu.clock();notifications+=callbackCount;
 diagnostics.push({cause,vector,target,baudPolicy,selector,cut,oldClock:before,newClock:cpu.clock(),absolute,oldState:{spi:pre.spi,adc:pre.adc,sci:pre.sci},resetCallback,resetBaud:expBaud,lateWindow,postSamples:Array.from(cpu.m.slice(0x210,0x21c)),fixtureSha256:createHash('sha256').update(JSON.stringify(chunks)).digest('hex')});
}
console.log(JSON.stringify({cases:diagnostics.length,isolatedGuards,lateWindows,checks,totalChecks:checks.transition+checks.reused,instructions,oldCycles,newCycles,notifications,diagnostics}));
