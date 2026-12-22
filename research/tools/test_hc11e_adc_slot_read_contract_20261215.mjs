// Offline observation of the existing ADC read contract. No target ROM or model changes.
import assert from 'node:assert/strict';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
const rows=[];let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const raw=[81,85,112,56,32,70,97,123];
for(const provider of ['legacy','explicit'])for(const control of [16,20]){
 const options={configSeed:1,eHz:2000000,phaseOffset:0,eeprom:new Uint8Array(512),
 priorBaud:3,priorDivider:0,baudPolicy:'summary',sample:85,replies:{driver:[],link:[]},readyScripts:[]};
 if(provider==='explicit')options.adcProvider=()=>raw.slice();
 const d=createUnifiedEpoch(options),m=new Uint8Array(65536);d.init(m);let t=0;
 const tick=n=>{t+=n;d.afterCycles(m,t,n,{kind:'bus'});};
 eq(d.write(0x1039,128,m),true);tick(4);tick(200);
 m.fill(204,0x1031,0x1035);
 eq(d.write(0x1030,control,m),true);tick(4);
 const retire=t,values=raw.slice(control&4,(control&4)+4);
 const boundaries=[];let publishedButRejected=0;
 for(const k of [32,33,64,65,96,97,128,129]){
  tick(retire+k-t);
  const done=Math.min(4,Math.floor((k-1)/32));
  const snapshot=d.snapshot(),adc=snapshot.router.peripheral.adc;
  eq(adc.ready,done===4);
  eq(Array.from(m.slice(0x1031,0x1035)),values.map((v,i)=>i<done?v:204));
  eq(m[0x1030],control|(done===4?128:0));
  const reads=[];
  for(let i=0;i<4;i++){
   if(done<4){
    assert.throws(()=>d.read(0x1031+i,m),/no fresh complete ADC sequence/);checks++;
    reads.push('rejected');if(i<done)publishedButRejected++;
   }else{const v=d.read(0x1031+i,m)??m[0x1031+i];eq(v,values[i]);reads.push(v);}
  }
  eq(d.snapshot(),snapshot);
  boundaries.push({offset:k,done,ready:adc.ready,reads});
 }
 rows.push({provider,control,publishedButRejected,boundaries});
}
eq(rows.length,4);
console.log(JSON.stringify({status:'OBSERVATION_CONFIRMED',cases:rows.length,checks,publishedButRejected:rows.reduce((a,r)=>a+r.publishedButRejected,0),rows}));
