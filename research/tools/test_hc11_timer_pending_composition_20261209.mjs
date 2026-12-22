// Generic offline timer arbitration with live modeled peripheral events; fixed register base.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice,pendingVector} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
import {createSpiRegisterFixture} from './hc11e_spi_register_fixture.mjs';
import {createSpiAddressBus} from './hc11e_spi_address_bus.mjs';
const START=0x8000,TMSK=0x1022,TFLG=0x1023,ALL=0xc4;
const sources=[{name:'IC1',bit:4,vec:0xffee,handler:0x9000},{name:'OC1',bit:128,vec:0xffe8,handler:0x9040},{name:'OC2',bit:64,vec:0xffe6,handler:0x9080}];
const checks={integration:0,reused:0},rows=[];
const eq=(k,a,b,l)=>{assert.deepEqual(a,b,l);checks[k]++};
const d=(a,b,l)=>eq('integration',a,b,l),p=(a,b,l)=>eq('reused',a,b,l);
const set=(out,addr,v)=>out.push(0x86,v,0xb7,addr>>8,addr&255);
const cap=(out,addr,dst)=>out.push(0xb6,addr>>8,addr&255,0xb7,dst>>8,dst&255);
const context=s=>[s.a,s.b,s.x,s.y,s.sp,s.pc,s.cc];
for(const psel of [6,8,11,12])for(const delayed of [false,true])for(const stagger of [false,true])for(const timerOrder of ['clearWins','setWins']){
 const times={IC1:128,OC1:stagger?132:128,OC2:stagger?136:128};
 const mask=delayed?0x84:ALL,main=[];
 set(main,0x1024,0);set(main,0x103c,psel);set(main,0x1021,0x10);
 set(main,0x1016,0);set(main,0x1017,times.OC1);set(main,0x1018,0);set(main,0x1019,times.OC2);set(main,TMSK,mask);
 set(main,0x102b,0);set(main,0x102d,12);cap(main,0x102e,0x200);set(main,0x102f,0x5a);
 set(main,0x1030,1);set(main,0x1028,0x53);set(main,0x102a,0x35);
 for(let j=0;j<32;j++)main.push(1);
 const cli=START+main.length;main.push(0x0e,1); // CLI then one protected instruction
 const resume=START+main.length;
 // Enable the previously masked OC2 only after the first pending set drains.
 const enable=START+main.length;set(main,TMSK,ALL);
 for(let j=0;j<180;j++)main.push(1);
 cap(main,0x1029,0x201);cap(main,0x102a,0x202);cap(main,0x1029,0x203);
 cap(main,0x102e,0x204);cap(main,0x102f,0x205);cap(main,0x102e,0x206);
 for(let i=0;i<5;i++)cap(main,0x1030+i,0x207+i);
 const chunks=[{start:START,bytes:main}];
 for(const [i,s] of sources.entries()) {const code=[];cap(code,TFLG,0x220+i);set(code,TFLG,s.bit);code.push(0x3b);chunks.push({start:s.handler,bytes:code},{start:s.vec,bytes:[s.handler>>8,s.handler&255]});}
 const timer=irqDevice([{cycle:times.IC1,ch:1,high:true}],{timerOrder,batteryAdcRaw:85});
 const sci=sciComposed(),bridge=attachSciControl(timer,sci),spi=createSpiRegisterFixture(),bus=createSpiAddressBus(spi,()=>0xca);spi.select(true);
 let elapsed=0,spiStart=null,spiComplete=null,frame=null,cliObserved=false,lateEnabled=null,entries=[],callbacks=0;
 const cpu=machine({cpuOnly:true,chunks},{...bridge,
 read(a,m){return a>=0x1028&&a<=0x102a?bus.read(a,m):bridge.read(a,m)},
 write(a,v,m){if(a===0x102a)spiStart=elapsed;const handled=a>=0x1028&&a<=0x102a?bus.write(a,v,m):bridge.write(a,v,m);if(a===0x102d&&v===12)sci.receiveAt(elapsed,0xa5);return handled},
 afterCycles(m,end,cost,ev){bridge.afterCycles(m,end,cost,ev);bus.afterCycles(m,end,cost);elapsed+=cost;callbacks++;
 p([elapsed,timer.stats().clock,sci.state().now,spi.state().transport.now],[end,end,end,end],'common clocks');
 if(spi.state().pending&&!spiComplete)spiComplete={...spi.state().pending,observed:end,kind:ev.kind};
 }});
 bridge.init(cpu.m);cpu.start(START,{cc:16,a:0x33,b:0x44,x:0x1234,y:0x5678,sp:0x4ff});
 const baseOrder=['IC1','OC1','OC2'];const promoted={8:'IC1',11:'OC1',12:'OC2'}[psel];
 function order(names){return promoted&&names.includes(promoted)?[promoted,...names.filter(n=>n!==promoted)]:names;}
 const expected=delayed?[...order(baseOrder.slice(0,2)),'OC2']:order(baseOrder);
 for(let i=0;cpu.state().pc!==START+main.length;i++){
  assert.ok(i<1000,'bounded execution');const s=cpu.state(),flags=cpu.m[TFLG]&ALL,enabled=cpu.m[TMSK]&ALL;
  timer.begin(s.cc);const selected=pendingVector(cpu.m,s.cc);
  if(s.pc===cli){d(flags,ALL,'all flags formed by real timer before CLI');d(selected,null,'I masks pending requests');d(enabled,mask,'CPU mask');d(cpu.m[0x103c]&15,psel,'CPU PSEL');}
  if(s.pc===cli+1&&!frame){d(cpu.isIRQDeferred(),true,'CLI deferral');d(flags,ALL,'flags survive CLI');d(cpu.enterInterrupt(sources.find(q=>q.name===expected[0]).vec),false,'core rejects premature admission');cliObserved=true;}
  if(selected!==null&&!cpu.isIRQDeferred()){
   const src=sources.find(x=>x.vec===selected);assert.ok(src,'expected selected source');d(frame,null,'no unintended nested IRQ');d(src.name,expected[entries.length],'independent expected priority');
   if(!entries.length){d(s.pc,resume,'one instruction after CLI');d(spi.state().transport.busy,true,'SPI active at first IRQ');d(timer.conversions.length,0,'ADC active at first IRQ');d(sci.state().tx.active!==null,true,'SCI active at first IRQ');}
   if(delayed&&src.name==='OC2'){d(enabled,ALL,'late mask enable');d(lateEnabled!==null,true,'late enable observed');}
   frame={src,s,flags,at:cpu.clock()};d(cpu.enterInterrupt(selected),true,'IRQ accepted');p(cpu.state().sp,s.sp-9,'frame');p(cpu.clock(),frame.at+12,'entry duration');continue;
  }
  const wasRti=frame&&cpu.m[s.pc]===0x3b;
  cpu.tick();
  if(delayed&&s.pc>=enable&&s.pc<enable+5&&cpu.m[TMSK]===ALL&&lateEnabled===null){lateEnabled=cpu.clock();d(cpu.m[TFLG]&ALL,64,'pending OC2 survived while masked');}
  if(wasRti){const f=frame;d(context(cpu.state()),context(f.s),'RTI context');d(cpu.m[TFLG]&ALL,f.flags&~f.src.bit,'only selected flag cleared');d(cpu.m[0x220+sources.indexOf(f.src)]&ALL,f.flags,'ISR read pending snapshot');entries.push({name:f.src.name,at:f.at,returned:cpu.clock(),flags:f.flags,remaining:cpu.m[TFLG]&ALL});frame=null;}
 }
 d(cliObserved,true,'CLI observed');d(entries.map(e=>e.name),expected,'all sources served in expected order');d(cpu.m[TFLG]&ALL,0,'no pending selected flags');d([timer.irqStats.captures.IC1,timer.irqStats.compares.OC1,timer.irqStats.compares.OC2],[1,1,1],'actual events once each');d(cpu.rw(0x1010),times.IC1,'capture timestamp');d(spiComplete.at,spiStart+256,'SPI completion');d(Array.from(cpu.m.slice(0x201,0x204)),[128,0xca,0],'SPI foreground service');p(Array.from(cpu.m.slice(0x204,0x207)),[240,0xa5,192],'SCI foreground service');p(Array.from(cpu.m.slice(0x207,0x20c)),[129,85,85,85,85],'ADC foreground service');p(timer.conversions.length,1,'ADC sequence');p(timer.early.length,0,'no early read');p(timer.aborts.length,0,'no abort');p(cpu.state().sp,0x4ff,'stack balanced');p(timer.stats().tcnt,cpu.clock(),'timer coordinate');
 rows.push({psel,delayed,stagger,timerOrder,times,entries,lateEnabled,spiStart,spiComplete,adc:timer.conversions[0],sci:sci.completed,steps:cpu.state().steps,cycles:cpu.clock(),callbacks,fixtureSha256:createHash('sha256').update(JSON.stringify(chunks)).digest('hex')});
}
console.log(JSON.stringify({cases:rows.length,interrupts:rows.reduce((a,r)=>a+r.entries.length,0),instructions:rows.reduce((a,r)=>a+r.steps,0),cycles:rows.reduce((a,r)=>a+r.cycles,0),checks,totalChecks:checks.integration+checks.reused,rows}));
