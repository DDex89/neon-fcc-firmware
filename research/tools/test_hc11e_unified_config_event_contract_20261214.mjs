// Offline composition contract: real OPTION/COP fixture and scheduler; CPU/router/storage doubles.
import assert from 'node:assert/strict';
import {attachOptionConfig} from './hc11e_option_config_fixture.mjs';
import {createUnifiedCopScheduler} from './hc11e_unified_cop_scheduler_20261212.mjs';
const rows=[],counts={state:0,guard:0};
const eq=(a,b)=>{assert.deepEqual(a,b);counts.state++;};
const guard=(fn,re)=>{assert.throws(fn,re);counts.guard++;};
const intervals=[32768,131072,524288,2097152];
for(const rate of [0,1,2,3])for(const phase of [0,32767])for(const enabled of [true,false]){
 const seed=enabled?1:5,m=new Uint8Array(65536);
 let cpuTime=0,absolute=0,mode='wait',resets=0,epochs=0,scheduler,initial;
 const active=()=>scheduler?scheduler.current():initial;
 function make(storage={token:17}){
  let now=0,retired=false,initialized=false;epochs++;
  const base={snapshot:()=>({adc:{configured:false,ready:false}}),read:()=>undefined,write:()=>false,
   afterCycles(_m,end,cost){assert.equal(end-now,cost);assert.equal(retired,false);now=end;},
   supplyAdcReadiness(){throw Error('unexpected ADC use');}};
  const dev=attachOptionConfig(base,{configSeed:seed,eHz:2000000,phaseOffset:phase});
  return {init(){assert.equal(initialized,false);initialized=true;},
   write:(p,v)=>dev.write(p,v,m),read:p=>dev.read(p,m),
   advance(end,cost){assert.equal(initialized,true);dev.afterCycles(m,end,cost,{});},
   admit(){throw Error('unexpected admission in WAIT');},
   restart(outcome){assert.equal(outcome,undefined);retired=true;return storage;},
   snapshot:()=>({retired,router:{now},configuration:dev.configuration(),cop:dev.cop(),storage:{pending:null,token:storage.token}})};
 }
 function advance(n){cpuTime+=n;absolute+=n;active().advance(cpuTime,n);}
 const cpu={m,clock:()=>cpuTime,getPowerMode:()=>mode,state:()=>({cc:16}),
  advanceWait:advance,resetCPU(cause){eq(cause,'cop');resets++;mode='running';cpuTime=0;advance(3);}};
 initial=make();initial.init();scheduler=createUnifiedCopScheduler({cpu,initialEpoch:initial,makeEpoch:make});
 eq(initial.read(0x103f),seed);eq(initial.write(0x1039,rate),true);advance(6);
 const due=intervals[rate]+phase;
 eq(initial.snapshot().configuration.rate,rate);eq(initial.snapshot().configuration.copEnabled,enabled);
 eq(initial.snapshot().cop?.deadline??null,enabled?due:null);
 if(!enabled){const before=initial.snapshot();guard(()=>initial.write(0x103a,0x55),/disabled COP/);eq(initial.snapshot(),before);}
 const n=due-7;
 eq(scheduler.advanceMaskedWait(n),{kind:'wait',cycles:n});eq(cpuTime,due-1);eq(resets,0);eq(epochs,1);
 eq(initial.snapshot().configuration.now,cpuTime);eq(initial.snapshot().router.now,cpuTime);
 eq(initial.snapshot().cop?.event??null,null);
 const result=scheduler.advanceMaskedWait(17);
 if(enabled){
  eq(result.kind,'reset');eq(result.event,{cause:'cop',at:due,observed:due});eq(result.cut,due);eq(result.absolute,due);
  eq(resets,1);eq(epochs,2);eq(cpuTime,3);eq(scheduler.offset(),due);eq(absolute,due+3);
  eq(result.old,initial);eq(initial.snapshot().retired,true);eq(initial.snapshot().router.now,due);
  const fresh=active().snapshot();eq(fresh.configuration.rate,0);eq(fresh.configuration.now,3);eq(fresh.cop.deadline,intervals[0]+phase);eq(fresh.cop.event,null);eq(fresh.storage.token,17);
 }else{
  eq(result,{kind:'wait',cycles:17});eq(cpuTime,due+16);eq(absolute,due+16);eq(resets,0);eq(epochs,1);
  eq(scheduler.current(),initial);eq(scheduler.offset(),0);eq(initial.snapshot().retired,false);eq(initial.snapshot().cop,null);
  eq(initial.snapshot().configuration.now,cpuTime);eq(initial.snapshot().router.now,cpuTime);eq(initial.snapshot().storage.token,17);
 }
 rows.push({rate,phase,enabled,due,elapsed:absolute,resets,epochs});
}
eq(rows.length,16);
console.log(JSON.stringify({status:'PASS',scope:'fixture composition with test doubles',cases:rows.length,resets:rows.reduce((s,r)=>s+r.resets,0),elapsed:rows.reduce((s,r)=>s+r.elapsed,0),counts,total:counts.state+counts.guard,rows}));
