import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {createCopExpiryFixture} from './hc11e_cop_expiry_fixture_requal_20261211.mjs';
const checks={isolated:0,integration:0,reusedClock:0,guards:0};
const eq=(k,a,b)=>{assert.deepEqual(a,b);checks[k]++;};
const guard=(f,p)=>{assert.throws(f,p);checks.guards++;};
const iso=(a,b)=>eq('isolated',a,b),integ=(a,b)=>eq('integration',a,b),clock=(a,b)=>eq('reusedClock',a,b);
const nominal=[32768,131072,524288,2097152];
let isolatedCases=0;
for(const [rate,n] of nominal.entries())for(const phaseOffset of [0,1,32767]){
  const f=createCopExpiryFixture({rate,phaseOffset}),due=n+phaseOffset;
  iso(f.state(),{now:0,deadline:due,event:null});
  f.afterCycles(null,due-1,due-1);iso(f.state().event,null);
  const late=phaseOffset===1?2:0;
  f.afterCycles(null,due+late,1+late);iso(f.state().event,{cause:'cop',at:due,observed:due+late});
  const copied=f.state();copied.event.at=0;iso(f.state().event.at,due);
  f.afterCycles(null,due+late+1,1);iso(f.state().event,{cause:'cop',at:due,observed:due+late});
  isolatedCases++;
}
for(const patch of [{rate:-1},{rate:4},{rate:0.5},{phaseOffset:-1},{phaseOffset:32768}])guard(()=>createCopExpiryFixture({rate:0,phaseOffset:0,...patch}),/seed/);
const invalid=createCopExpiryFixture({rate:0,phaseOffset:0});
for(const [end,cost] of [[3,2],[0,-1],[NaN,0]])guard(()=>invalid.afterCycles(null,end,cost),/discontinuity/);
iso(invalid.state().now,0);
const START=0x4000,RESET=0x9000,OUT=0x0200;
const seed={a:0,b:0x12,x:0x3456,y:0x789a,sp:0x4ff,cc:16};
const chunks=[{start:START,bytes:[0x3e]},{start:RESET,bytes:[0x86,0x42,0xb7,0x02,0x00]},{start:0xfffa,bytes:[0x90,0x00]}];
const fixtureSha256=createHash('sha256').update(JSON.stringify(chunks)).digest('hex');
const diagnostics=[];let resets=0,instructions=0,waitCycles=0;
for(const [rate,phaseOffset] of [[0,0],[1,0],[2,0],[3,0],[0,32767]]){
  const due=nominal[rate]+phaseOffset;
  let timer=irqDevice([],{timerOrder:'clearWins'}),cop=createCopExpiryFixture({rate,phaseOffset});
  let epoch=0,offset=0,absolute=0;const trace=[];
  const cpu=machine({cpuOnly:true,chunks},{read(p,m){return timer.read(p,m)},write(p,v,m){return timer.write(p,v,m)},afterCycles(m,end,cost,ev){
    timer.afterCycles(m,end,cost,ev);cop.afterCycles(m,end,cost);
    clock(timer.stats().clock,end);clock(cop.state().now,end);clock(offset+end,absolute+cost);absolute=offset+end;
    trace.push({epoch,kind:ev.kind,end,cost,absolute,...(ev.kind==='cpuReset'?{cause:ev.cause,vector:ev.vector}:{})});
  }});
  timer.init(cpu.m);cpu.start(START,seed);cpu.tick();instructions++;
  clock(cpu.clock(),12);integ(cpu.getPowerMode(),'wait');integ(cpu.state().sp,seed.sp-9);
  guard(()=>cpu.tick(),/suspended/);guard(()=>cpu.advanceWait(-1),/invalid WAIT/);
  cpu.advanceWait(due-13);waitCycles+=due-13;integ(cop.state().event,null);integ(cpu.m[OUT],0);
  cpu.advanceWait(1);waitCycles++;integ(cop.state().event,{cause:'cop',at:due,observed:due});integ(cpu.getPowerMode(),'wait');integ(cpu.m[OUT],0);
  const oldTimer=timer,oldCop=cop,oldTimerState=timer.stats(),oldCopState=cop.state();
  clock(oldTimerState,{clock:due,tcnt:due%65536,div:1,phase:0,wraps:Math.floor(due/65536)});
  epoch++;offset=absolute;timer=irqDevice([],{timerOrder:'clearWins'});cop=createCopExpiryFixture({rate,phaseOffset});
  cpu.m.fill(0,0x1000,0x1040);timer.init(cpu.m);cpu.resetCPU('cop',seed);resets++;
  integ(cpu.getPowerMode(),'running');integ(cpu.state().pc,RESET);integ(cpu.state().sp,seed.sp);clock(cpu.clock(),3);integ(cop.state().event,null);
  cpu.tick();cpu.tick();instructions+=2;
  integ(cpu.m[OUT],0x42);clock(cpu.clock(),9);clock(absolute,due+9);integ(oldTimer.stats(),oldTimerState);integ(oldCop.state(),oldCopState);
  integ(trace.filter(x=>x.kind==='cpuReset'),[{epoch:1,kind:'cpuReset',end:3,cost:3,absolute:due+3,cause:'cop',vector:0xfffa}]);
  diagnostics.push({rate,phaseOffset,deadline:due,oldTimer:oldTimerState,event:oldCopState.event,postResetClock:cpu.clock(),absolute,trace,fixtureSha256});
}
console.log(JSON.stringify({isolatedCases,integrationCases:diagnostics.length,resets,instructions,waitCycles,checks,totalChecks:Object.values(checks).reduce((a,b)=>a+b,0),diagnostics}));
