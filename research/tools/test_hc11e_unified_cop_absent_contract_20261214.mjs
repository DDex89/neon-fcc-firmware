// Group06 isolated scheduler API test. Synthetic CPU/epoch doubles, no target ROM or device.
import assert from 'node:assert/strict';
import {createUnifiedCopScheduler} from './hc11e_unified_cop_scheduler_20261212.mjs';
const counts={state:0,guard:0},rows=[];
const eq=(a,b)=>{assert.deepEqual(a,b);counts.state++;};
const reject=(fn,re)=>{assert.throws(fn,re);counts.guard++;};
function make(mode,costs){
 let clock=0,routerClock=0,steps=0,admissions=0,waitCalls=0,cc=16,retired=false;
 const cpu={clock:()=>clock,getPowerMode:()=>mode,state:()=>({cc}),
  tick(){const n=costs[steps%costs.length];steps++;clock+=n;routerClock+=n;},
  advanceWait(n){waitCalls++;clock+=n;routerClock+=n;},
  resetCPU(){throw Error('unexpected reset');}};
 const epoch={snapshot:()=>({retired,router:{now:routerClock},cop:null}),
  admit(c){eq(c,cpu);admissions++;return null;},
  restart(){throw Error('unexpected restart');}};
 const scheduler=createUnifiedCopScheduler({cpu,initialEpoch:epoch,makeEpoch(){throw Error('unexpected epoch creation');}});
 const read=()=>({clock,routerClock,steps,admissions,waitCalls,cc,retired});
 return {scheduler,epoch,read,setCC:v=>cc=v,desync:()=>routerClock++,retire:()=>retired=true};
}
for(const [profile,costs] of [[0,[2]],[1,[3]],[2,[2,3,5,7]]]){
 const {scheduler,epoch,read}=make('running',costs);let expected=0;
 const start=read();reject(()=>scheduler.advanceMaskedWait(1),/positive masked WAIT/);eq(read(),start);
 for(let i=0;i<128;i++){
  expected+=costs[i%costs.length];
  eq(scheduler.step(),{kind:'instruction',vector:null});
  eq(read(),{clock:expected,routerClock:expected,steps:i+1,admissions:i+1,waitCalls:0,cc:16,retired:false});
  eq(scheduler.current(),epoch);eq(scheduler.offset(),0);
 }
 rows.push({mode:'running',profile,steps:128,waitCalls:0,elapsed:expected});
}
for(const [profile,limits] of [[0,[1,2,3]],[1,[17,8192,65537]],[2,[50000,1,70001,2]]]){
 const {scheduler,epoch,read,setCC}=make('wait',[2]);let expected=0;
 const start=read();reject(()=>scheduler.step(),/running CPU required/);eq(read(),start);
 for(const invalid of [0,-1,1.5,Infinity,Number.MAX_SAFE_INTEGER+1]){
  reject(()=>scheduler.advanceMaskedWait(invalid),/positive masked WAIT/);eq(read(),start);
 }
 setCC(0);const unmasked=read();reject(()=>scheduler.advanceMaskedWait(1),/positive masked WAIT/);eq(read(),unmasked);setCC(16);
 for(const [i,n] of limits.entries()){
  expected+=n;eq(scheduler.advanceMaskedWait(n),{kind:'wait',cycles:n});
  eq(read(),{clock:expected,routerClock:expected,steps:0,admissions:0,waitCalls:i+1,cc:16,retired:false});
  eq(scheduler.current(),epoch);eq(scheduler.offset(),0);
 }
 rows.push({mode:'wait',profile,steps:0,waitCalls:limits.length,elapsed:expected});
}
for(const mode of ['running','wait'])for(const invalid of ['desync','retire']){
 const f=make(mode,[2]);f[invalid]();const before=f.read();
 reject(()=>mode==='running'?f.scheduler.step():f.scheduler.advanceMaskedWait(1),/scheduler epoch mismatch/);eq(f.read(),before);
}
eq(rows.length,6);
console.log(JSON.stringify({status:'PASS',scope:'synthetic scheduler API only',cases:rows.length,steps:rows.reduce((s,r)=>s+r.steps,0),waitCalls:rows.reduce((s,r)=>s+r.waitCalls,0),elapsed:rows.reduce((s,r)=>s+r.elapsed,0),counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
