import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createUnifiedEpoch} from './hc11e_fcc_unified_epoch_requal_20261212.mjs';
import {attachUnifiedOc1Admission} from './hc11e_unified_oc1_admission_20261212.mjs';
const counts={state:0,clock:0,guards:0},rows=[];
const eq=(k,a,b)=>{assert.deepEqual(a,b);counts[k]++;};const c=(...a)=>eq('state',...a),clk=(...a)=>eq('clock',...a);
const guard=(fn,re)=>{assert.throws(fn,re);counts.guards++;};
const seed=Uint8Array.from({length:512},(_,i)=>(93+17*i)&255),OC1=0xffe8,ISR=0xa000;
const regs={a:0x19,b:0x83,x:0x4321,y:0x8765,sp:0x4bf,cc:1};
function program(start,div,out){const bytes=[],emit=(...b)=>bytes.push(...b),pc=()=>start+bytes.length,set=(p,v)=>emit(0x86,v,0xb7,p>>8,p&255),copy=(p,q)=>emit(0xb6,p>>8,p&255,0xb7,q>>8,q&255),wait=n=>{for(let i=0;i<n;i++)emit(1);};
 emit(0x0f,0x8e,4,255);set(0x1039,0x80);set(0x1024,div===1?0:1);set(0x1035,0);set(0x1028,0x57);wait(100);set(0x1030,0x14);set(0x102d,8);emit(0xb6,0x10,0x2e);set(0x102f,0x71);set(0x403,0);set(0x102a,0x61);const target=div===1?296:92;set(0x1016,target>>8);set(0x1017,target&255);set(0x1022,128);const setup=pc();wait(20);const cli=pc();emit(0x0e,1);const resumed=pc();wait(2700);set(0x403,4);copy(0x1029,out);copy(0x102a,out+1);copy(0x1030,out+2);copy(0xb600,out+3);const end=pc();emit(1);return {start,bytes,setup,cli,resumed,end};}
const isr=[0x86,0x80,0xb7,0x10,0x23,0x86,0x42,0xb7,0x02,0x40,0x3b];
let instructions=0,cycles=0,resets=0,interrupts=0,rtis=0;
for(const baudPolicy of ['summary','retain'])for(const div of [1,4])for(const cause of ['external','cop']){
 const oldP=program(0x4000,div,0x200),newP=program(0x8000,div,0x220),vector=cause==='external'?0xfffe:0xfffa;
 const chunks=[{start:oldP.start,bytes:oldP.bytes},{start:newP.start,bytes:newP.bytes},{start:ISR,bytes:isr},{start:vector,bytes:[128,0]},{start:OC1,bytes:[160,0]}];
 const make=storage=>attachUnifiedOc1Admission(createUnifiedEpoch({configSeed:1,eHz:2000000,phaseOffset:0,eeprom:seed,priorBaud:3,priorDivider:0,baudPolicy,sample:85,replies:{driver:[0x19],link:[]},readyScripts:[]},storage));
 let dev=make(),offset=0,absolute=0;const callbacks=[];
 const cpu=machine({cpuOnly:true,chunks},{read:(p,m)=>dev.read(p,m),write:(p,v,m)=>dev.write(p,v,m),afterCycles(m,end,cost,ev){dev.afterCycles(m,end,cost,ev);const s=dev.snapshot(),r=s.router.peripheral;clk([s.router.now,r.timer.clock,r.spi.transport.now,r.sci.now,r.sci.tx.now,r.sci.rx.now,s.configuration.now,s.cop.now,s.storage.now,s.storage.map.now],Array(10).fill(end));clk(offset+end,absolute+cost);absolute=offset+end;callbacks.push(ev.kind);}});
 const tick=()=>{cpu.tick();instructions++;};const until=pc=>{let n=0;while(cpu.state().pc!==pc){if(++n>4000)throw Error('instruction budget');tick();}};
 dev.init(cpu.m);cpu.start(oldP.start,regs);guard(()=>dev.write(0x103c,0,cpu.m),/HPRIO/);until(oldP.setup);dev.schedule({offset:0,duration:1000,outcome:0x42});until(oldP.cli);
 c(cpu.m[0x1023]&128,128);c(dev.pending(cpu),null);c(dev.admit(cpu),null);c(cpu.m[0x240],0);const pre=dev.snapshot();c(pre.router.peripheral.spi.transport.busy,true);c(pre.storage.pending!==null,true);c(pre.router.peripheral.sci.tx.active.kind,'preamble');
 const old=dev,cut=absolute,storage=old.restart(0x19),frozen=old.snapshot();guard(()=>old.pending(cpu),/inactive/);guard(()=>old.admit(cpu),/inactive/);
 offset=absolute;dev=make(storage);dev.init(cpu.m);cpu.resetCPU(cause,regs);resets++;c(cpu.state().pc,newP.start);c(cpu.m[0x1023],0);c(dev.pending(cpu),null);c(dev.snapshot().bytes[0],0x19);c(dev.snapshot().storage.map.mask,31);
 until(newP.cli);c(cpu.m[0x1023]&128,128);c(dev.pending(cpu),null);c(dev.admit(cpu),null);tick();c(cpu.isIRQDeferred(),true);c(dev.pending(cpu),OC1);c(dev.admit(cpu),null);tick();c(cpu.isIRQDeferred(),false);c(cpu.state().pc,newP.resumed);
 const before=cpu.state(),irqAt=cpu.clock(),s=dev.snapshot();c(s.router.peripheral.spi.transport.busy,true);c(s.router.peripheral.sci.tx.active.kind,'preamble');c(s.router.peripheral.adc.ready,false);dev.schedule({offset:1,duration:10,outcome:0x42});cpu.m.fill(0x5a,before.sp-10,before.sp+2);
 c(dev.admit(cpu),OC1);interrupts++;c(cpu.state().pc,ISR);c(cpu.state().sp,before.sp-9);clk(cpu.clock(),irqAt+12);c(Array.from(cpu.m.slice(before.sp-8,before.sp+1)),[before.cc,before.b,before.a,before.x>>8,before.x&255,before.y>>8,before.y&255,before.pc>>8,before.pc&255]);c(cpu.m[before.sp-9],0x5a);c(cpu.m[before.sp+1],0x5a);c(dev.admit(cpu),null);c(dev.snapshot().bytes[1],0x42);c(dev.snapshot().storage.last.observed,irqAt+12);
 for(let i=0;i<5;i++)tick();rtis++;const after=cpu.state();for(const k of ['a','b','x','y','sp','pc','cc'])c(after[k],before[k]);c(cpu.m[0x240],0x42);c(cpu.m[0x1023]&128,0);c(dev.pending(cpu),null);clk(cpu.clock(),irqAt+36);until(newP.end);
 const end=dev.snapshot();c(Array.from(cpu.m.slice(0x220,0x224)),[128,25,0x94,0x19]);c(end.router.owner,null);c(end.router.peripheral.spi.pending,null);c(end.router.peripheral.sciCompleted.map(x=>[x.kind,x.value]),[['preamble',null],['data',0x71]]);c(end.router.peripheral.adc.ready,true);const expected=seed.slice();expected[0]=0x19;expected[1]=0x42;c(end.bytes,expected);c(old.snapshot(),frozen);c(callbacks.filter(x=>x==='irq').length,1);c(callbacks.filter(x=>x==='cpuReset').length,1);clk(absolute,cut+cpu.clock());cycles+=absolute;rows.push({baudPolicy,div,cause,cut,irqAt,cycles:absolute});
}
console.log(JSON.stringify({cases:rows.length,instructions,cycles,resets,interrupts,rtis,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
