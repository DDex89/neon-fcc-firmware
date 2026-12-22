// Offline synthetic finite ADC optional-read integration observation.
import assert from 'node:assert/strict';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
let checks=0,cases=0,reads=0,accepted=0,rejected=0,queuedChecks=0,resetChecks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const deny=(f,re)=>{assert.throws(f,re);checks++;};
const ages=[0,31,32,63,64,95,96,127,128,160];
const base={configSeed:1,eHz:2000000,phaseOffset:0,eeprom:new Uint8Array(512),priorBaud:3,priorDivider:0,baudPolicy:'summary',sample:85,replies:{driver:[],link:[]},readyScripts:[]};
deny(()=>createUnifiedEpoch({...base,adcReadPolicy:'bogus'}),/invalid ADC read policy/);
deny(()=>createUnifiedEpoch({...base,adcReadPolicy:'slot'}),/slot policy requires explicit finite ADC provider/);
for(const equal of [false,true])for(const control of [16,20])for(const age of ages){
 cases++;
 const first=[11,22,33,44,55,66,77,88],second=equal?first:[101,102,103,104,105,106,107,108];
 const opts={...base,adcReadPolicy:'slot',adcProvider:r=>(r.generation===1?first:second).slice()};
 function make(storage){
  const d=createUnifiedEpoch(opts,storage),m=new Uint8Array(65536);let t=0;
  const tick=n=>{if(n>0){t+=n;d.afterCycles(m,t,n,{kind:'bus'});}};
  const adc=()=>d.snapshot().router.peripheral.adc;
  const empty=()=>{
   eq(adc().availability,{generation:0,queued:false,published:0,complete:false});
   eq(adc().ready,false);
  };
  const allDenied=(pattern=/no fresh ADC result slot/)=>{
   const before=d.snapshot();
   for(let i=0;i<4;i++){deny(()=>d.read(0x1031+i,m),pattern);queuedChecks++;}
   eq(d.snapshot(),before);
  };
  const start=()=>{
   deny(()=>d.read(0x1031,m),/inactive epoch/);d.init(m);empty();
   deny(()=>d.read(0x1031,m),/ADC outside settled E-clock subset/);
   eq(d.write(0x1039,128,m),true);tick(4);
   deny(()=>d.read(0x1031,m),/ADC outside settled E-clock subset/);
   tick(200);allDenied(/fresh ADCTL required/);
  };
  const observe=(g,done,row)=>{
   const s=d.snapshot(),a=s.router.peripheral.adc;
   eq(a.availability,{generation:g,queued:false,published:done,complete:done===4});
   eq(a.ready,done===4);eq(m[0x1030],control|(done===4?128:0));
   for(let i=0;i<4;i++){reads++;
    if(i<done){const v=d.read(0x1031+i,m)??m[0x1031+i];eq(v,row[(control&4)+i]);accepted++;}
    else{deny(()=>d.read(0x1031+i,m),/no fresh ADC result slot/);rejected++;}
   }
   eq(d.snapshot(),s);
  };
  return {d,m,adc,start,tick,allDenied,observe,advance:end=>tick(end-t)};
 }
 const a=make();a.start();a.m.fill(204,0x1031,0x1035);
 eq(a.d.write(0x1030,control,a.m),true);
 eq(a.adc().availability,{generation:1,queued:true,published:0,complete:false});a.allDenied();a.tick(4);
 const oldStart=a.adc().input.pending.start;a.advance(oldStart+age);
 a.observe(1,Math.min(4,Math.floor(age/32)),first);
 if(age<128)deny(()=>a.d.write(0x1039,0,a.m),/active ADC power\/clock change outside fixture/);
 eq(a.d.write(0x1030,control,a.m),true);eq(a.adc().availability,{generation:2,queued:true,published:0,complete:false});a.allDenied();a.tick(1);
 const newStart=a.adc().input.pending.start,oldCompleted=age+1>=128;
 eq(a.adc().conversions.length,oldCompleted?1:0);eq(a.adc().aborts.length,oldCompleted?0:1);
 for(const k of ages){a.advance(newStart+k);a.observe(2,Math.min(4,Math.floor(k/32)),second);}
 eq(a.adc().conversions.length,oldCompleted?2:1);
 // Reset with either an in-progress or completed conversion.
 if(age<128){eq(a.d.write(0x1030,control,a.m),true);a.tick(4);a.tick(33);eq(a.adc().availability.published,1);}
 const storage=a.d.restart();deny(()=>a.d.read(0x1031,a.m),/inactive epoch/);resetChecks++;
 const b=make(storage);b.start();eq(b.d.write(0x1030,control,b.m),true);b.allDenied();b.tick(4);
 b.advance(b.adc().input.pending.start+32);b.observe(1,1,first);resetChecks++;
}
console.log(JSON.stringify({status:'SCOPED_SLOT_INTEGRATION_PASS',cases,checks,reads,accepted,rejected,queuedChecks,resetChecks}));
