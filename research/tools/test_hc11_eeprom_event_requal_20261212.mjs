import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createEepromEvent} from './hc11_eeprom_event_fixture_requal_20261212.mjs';
const counts={event:0,integration:0,clock:0,guards:0},diag=[];
const eq=(k,a,b)=>{assert.deepEqual(a,b);counts[k]++;};
const guard=(fn,re)=>{assert.throws(fn,re);counts.guards++;};
const seed=n=>Uint8Array.from({length:512},(_,i)=>(i*17+n)&255);
const make=(configSeed=5,eeprom=seed(93))=>createEepromEvent({configSeed,eeprom});
const advance=(d,end)=>d.afterCycles(null,end,end-d.state().now);
const unlock=d=>{d.write(0x1035,0);advance(d,6);};
let isolated=0,instructions=0,resets=0,totalCycles=0,completed=0,interrupted=0,unscheduled=0;
for(const offset of [0,31,32,95,96,223,224,511])for(const duration of [1,7,34])for(const delta of [-1,0,1]){
  const base=seed(93),d=make(5,base);unlock(d);d.schedule({offset,duration,outcome:0x42});
  guard(()=>d.schedule({offset,duration,outcome:0}),/pending/);eq('event',d.snapshot(),base);
  advance(d,6+duration+delta);const expected=base.slice();if(delta>=0)expected[offset]=0x42;
  eq('event',d.snapshot(),expected);eq('event',d.read(0xb600+offset),expected[offset]);
  eq('event',d.state().last?.observed,delta>=0?6+duration+delta:undefined);
  guard(()=>delta<0?d.restart():d.restart(0x19),/interruption/);
  const child=delta<0?d.restart(0x19):d.restart();if(delta<0)expected[offset]=0x19;
  eq('event',child.snapshot(),expected);eq('event',child.read(0x1035),31);eq('event',child.state().now,0);
  const old=d.state(),oldBytes=d.snapshot();guard(()=>advance(d,old.now+1),/retired/);guard(()=>d.restart(),/retired/);eq('event',d.state(),old);eq('event',d.snapshot(),oldBytes);isolated++;
}
const locked=make();guard(()=>locked.schedule({offset:0,duration:1,outcome:0}),/admission/);const hidden=make(4);unlock(hidden);guard(()=>hidden.schedule({offset:0,duration:1,outcome:0}),/admission/);
const invalid=make();unlock(invalid);for(const patch of [{offset:-1},{offset:512},{duration:0},{duration:1.5},{outcome:256}])guard(()=>invalid.schedule({offset:0,duration:1,outcome:1,...patch}),/invalid/);
for(const p of [0x103b,0x103f,0xb600])guard(()=>invalid.write(p,0),/read-only/);
const vectors={external:0xfffe,por:0xfffe,clockMonitor:0xfffc,cop:0xfffa},cpuSeed={a:0,b:0,x:0,y:0,sp:0x4ff,cc:16};
for(const [cause,vector] of Object.entries(vectors))for(const n of [93,171])for(const [i,cut] of ['unscheduled','pending-unchanged','pending-partial','pending-complete','exact','after'].entries()){
  const offset=[0,31,32,95,224,511][i],p=0xb600+offset,base=seed(n),outcome=0x42;
  const copy=(p,q)=>[0xb6,p>>8,p&255,0xb7,q>>8,q&255];
  const chunks=[{start:0x4000,bytes:[0x86,0,0xb7,0x10,0x35,...copy(p,0x200),...Array(12).fill(1),...copy(p,0x201)]},{start:0x8000,bytes:[...copy(p,0x202),...copy(0x1035,0x203)]},{start:vector,bytes:[0x80,0]}];
  let dev=make(5,base),absolute=0,offsetClock=0;
  const cpu=machine({cpuOnly:true,chunks},{read:p=>dev.read(p),write:(p,v)=>dev.write(p,v),afterCycles(m,end,cost){dev.afterCycles(m,end,cost);eq('clock',dev.state().now,end);eq('clock',offsetClock+end,absolute+cost);absolute=offsetClock+end;}});
  cpu.m.fill(0xcc,0xb5ff,0xb801);cpu.start(0x4000,cpuSeed);
  const run=k=>{for(let j=0;j<k;j++){cpu.tick();instructions++;}};run(4);eq('integration',cpu.m[0x200],base[offset]);eq('clock',cpu.clock(),14);
  if(i)dev.schedule({offset,duration:i<4?34:i===4?32:20,outcome});run(14);eq('clock',cpu.clock(),46);
  const expected=base.slice();if(i>=4){expected[offset]=outcome;completed++;}else if(i)interrupted++;else unscheduled++;
  eq('integration',dev.snapshot(),expected);eq('integration',cpu.m[0x201],i===5?outcome:base[offset]);
  const old=dev,oldBytes=old.snapshot();const interruption=i===1?base[offset]:i===2?0x19:i===3?outcome:undefined;
  if(i>0&&i<4)guard(()=>old.restart(),/interruption/);else guard(()=>old.restart(0),/interruption/);
  dev=old.restart(interruption);const retired=old.state();if(interruption!==undefined)expected[offset]=interruption;
  offsetClock=absolute;cpu.resetCPU(cause,cpuSeed);resets++;eq('integration',cpu.state().pc,0x8000);run(4);
  eq('integration',cpu.m[0x202],expected[offset]);eq('integration',cpu.m[0x203],31);eq('integration',dev.snapshot(),expected);
  eq('integration',Array.from(cpu.m.slice(0xb5ff,0xb801)),Array(514).fill(0xcc));eq('integration',old.state(),retired);eq('integration',old.snapshot(),oldBytes);
  eq('clock',cpu.clock(),19);eq('clock',absolute,65);totalCycles+=absolute;
  diag.push({cause,seed:n,cut,offset,cycles:absolute,fixtureSha256:createHash('sha256').update(JSON.stringify(chunks)).digest('hex')});
}
console.log(JSON.stringify({isolated,integrationCases:diag.length,instructions,resets,totalCycles,completed,interrupted,unscheduled,counts,totalChecks:Object.values(counts).reduce((a,b)=>a+b,0),diagnosticSha256:createHash('sha256').update(JSON.stringify(diag)).digest('hex')}));
