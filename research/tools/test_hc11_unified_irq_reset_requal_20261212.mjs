// Synthetic timer IRQ epoch isolation. Host explicitly chooses RESET before IRQ admission.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice,pendingVector} from './probe_fcc_audited_timing.mjs';
const counts={lifecycle:0,clock:0},rows=[];
const eq=(k,a,b,l)=>{assert.deepEqual(a,b,l);counts[k]++;};
const life=(a,b,l)=>eq('lifecycle',a,b,l),clk=(a,b,l)=>eq('clock',a,b,l);
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const vectors={external:0xfffe,por:0xfffe,clockMonitor:0xfffc,cop:0xfffa};
const OC1=0xffe8,OLD=0x4000,NEW=0x8000,ISR=0xa000;
const seed={a:0x51,b:0x62,x:0x1234,y:0x5678,sp:0x4ff,cc:0};
const resetSeed={a:0x19,b:0x83,x:0x4321,y:0x8765,sp:0x5ff,cc:0};
function asm(){const bytes=[];let steps=0,cycles=0;return {bytes,get steps(){return steps},get cycles(){return cycles},emit(c,...b){bytes.push(...b);steps++;cycles+=c;},set(p,v){this.emit(2,0x86,v);this.emit(4,0xb7,p>>8,p&255);},nops(n){for(let i=0;i<n;i++)this.emit(2,1);}};}
function config(p,div,old){p.set(0x1024,div===1?0:1);p.set(0x1016,0);p.set(0x1017,64);if(old){p.set(0x101a,0);p.set(0x101b,65);}p.set(0x1022,old?0xa0:0x80);}
let steps=0,cycles=0,interrupts=0,resets=0,rtis=0;
for(const [cause,vector] of Object.entries(vectors))for(const div of [1,4])for(const masked of [false,true]){
  const old=asm();config(old,div,true);old.nops(130);
  const fresh=asm();config(fresh,div,false);fresh.emit(2,0x0e);const setupSteps=fresh.steps;fresh.nops(140);
  const isr=asm();isr.set(0x1023,0x80);isr.set(0x0200,0x42);isr.emit(12,0x3b);
  const chunks=[{start:OLD,bytes:old.bytes},{start:NEW,bytes:fresh.bytes},{start:ISR,bytes:isr.bytes},{start:vector,bytes:[NEW>>8,NEW&255]},{start:OC1,bytes:[ISR>>8,ISR&255]}];
  const make=()=>{const events=[];return {events,dev:irqDevice([],{timerOrder:'clearWins',timerTrace:e=>events.push(e)})};};
  let active=make(),offset=0,absolute=0,epoch=0;const boundaries=[];
  const cpu=machine({cpuOnly:true,chunks},{read(p,m){return active.dev.read(p,m);},write(p,v,m){return active.dev.write(p,v,m);},afterCycles(m,end,cost,ev){active.dev.afterCycles(m,end,cost,ev);clk(active.dev.stats().clock,end,'epoch clock');clk(offset+end,absolute+cost,'absolute clock');absolute=offset+end;boundaries.push({epoch,kind:ev.kind,end,cost,absolute});}});
  const tick=()=>{active.dev.begin(cpu.state().cc);cpu.tick();steps++;};
  active.dev.init(cpu.m);cpu.start(OLD,{...seed,cc:masked?16:0});
  for(let i=0;i<old.steps;i++)tick();
  clk(cpu.clock(),old.cycles);life(cpu.m[0x1023]&0xa0,0xa0,'old OC1/OC3 flags');life(cpu.m[0x1022],0xa0);life(pendingVector(cpu.m,cpu.state().cc),masked?null:OC1);life(pendingVector(cpu.m,0),OC1);life(cpu.m[0x0200],0,'old ISR not admitted');
  const retired=active,oldState=structuredClone(retired.dev.stats()),oldIrq=structuredClone(retired.dev.irqStats),oldEvents=structuredClone(retired.events),oldFlags=cpu.m[0x1023];
  life(oldEvents.filter(e=>e.kind==='compare').map(e=>[e.ch,e.cycle]),[[1,6+58*div],[3,6+59*div]],'old compare times');
  const cut=absolute;offset=absolute;epoch++;active=make();cpu.m.fill(0,0x1000,0x1040);active.dev.init(cpu.m);
  cpu.resetCPU(cause,resetSeed);resets++;life(cpu.state().pc,NEW);life(cpu.state().sp,resetSeed.sp);life(cpu.state().cc,0xd0);clk(cpu.clock(),3);life(cpu.m[0x1023],0);life(cpu.m[0x1022],0);life(pendingVector(cpu.m,0),null);life(active.dev.irqStats.compares,{});
  for(let i=0;i<setupSteps;i++){tick();life(pendingVector(cpu.m,cpu.state().cc),null,'quiet startup');}
  life(cpu.isIRQDeferred(),true,'CLI boundary');life(cpu.state().cc&16,0);
  const due=9+55*div;let quiet=0;
  while(cpu.clock()<due){life(pendingVector(cpu.m,cpu.state().cc),null,'no inherited request');tick();quiet++;}
  life(cpu.isIRQDeferred(),false);life(pendingVector(cpu.m,cpu.state().cc),OC1);life(cpu.m[0x1023]&0xa0,0x80);life(active.events.filter(e=>e.kind==='compare').map(e=>[e.ch,e.cycle]),[[1,due]],'fresh compare only');
  const irqAt=cpu.clock(),before=cpu.state();life(cpu.enterInterrupt(OC1),true);interrupts++;life(cpu.state().pc,ISR);life(cpu.state().sp,before.sp-9);clk(cpu.clock(),irqAt+12);
  for(let i=0;i<isr.steps;i++)tick();rtis++;
  const after=cpu.state();for(const k of ['a','b','x','y','sp','pc','cc'])life(after[k],before[k],'RTI '+k);
  life(cpu.m[0x0200],0x42);life(cpu.m[0x1023]&0xa0,0);life(pendingVector(cpu.m,after.cc),null);clk(cpu.clock(),irqAt+12+isr.cycles);
  life(retired.dev.stats(),oldState);life(retired.dev.irqStats,oldIrq);life(retired.events,oldEvents);life(boundaries.filter(e=>e.kind==='irq').length,1);life(boundaries.filter(e=>e.kind==='cpuReset').length,1);
  clk(absolute,cut+cpu.clock());cycles+=absolute;rows.push({cause,div,masked,cut,oldFlags,due,quiet,irqAt,rtiAt:cpu.clock(),cycles:absolute,fixtureSha256:hash(chunks)});
}
console.log(JSON.stringify({cases:rows.length,steps,cycles,interrupts,resets,rtis,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
