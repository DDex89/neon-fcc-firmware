// Offline synthetic ordinary retained SPI reads, opt-in; no stock CPU or physical I/O.
import assert from 'node:assert/strict';
import {createFccSpiRouteFixture} from './hc11e_fcc_spi_route_dynamic_20261213.mjs';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
let checks=0,cases=0,repeats=0,discards=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const deny=(d,f,re)=>{const before=d.snapshot();assert.throws(f,re);checks++;eq(d.snapshot(),before);};
const opts={priorBaud:4,priorDivider:0,baudPolicy:'summary',sample:190};
const make=(layer,policy,reply,extra={})=>{
 const base={...opts,replies:{driver:[reply,reply^255],link:[]},...extra};
 if(policy==='retained')base.spiReadPolicy=policy;
 return layer==='router'?createFccSpiRouteFixture(base):createUnifiedEpoch({...base,configSeed:15,eHz:2000000,phaseOffset:0,eeprom:new Uint8Array(512),readyScripts:[[0]]});
};
const err=(layer,policy)=>layer==='router'||policy==='retained'?/owned completion and status required/:/discard boundary/;
for(const layer of ['router','unified'])for(const policy of ['owned','retained'])for(const reply of [0,105,255])for(const deselect of [false,true]){
 cases++;const d=make(layer,policy,reply),m=new Uint8Array(65536);let now=0;
 const advance=n=>{now+=n;d.afterCycles(m,now,n,{kind:'bus'});};
 const snapshot=()=>layer==='router'?d.snapshot():d.snapshot().router;
 d.init(m);eq(d.read(0x1029,m),0);deny(d,()=>d.read(0x102a,m),err(layer,policy));
 eq(d.write(0x1028,0x54,m),true);eq(d.write(0x403,0,m),true);
 for(const [i,value] of [reply,reply^255].entries()){
  eq(d.write(0x102a,0xa5,m),true);advance(15);eq(d.read(0x1029,m),0);
  deny(d,()=>d.read(0x102a,m),/owned completion and status required/);
  advance(1);deny(d,()=>d.read(0x102a,m),/owned completion and status required/);
  eq(d.read(0x1029,m),128);eq(d.read(0x102a,m),value);
  if(deselect)eq(d.write(0x403,4,m),true);
  for(const statusFirst of [false,true,true]){
   if(statusFirst)eq(d.read(0x1029,m),0);
   if(policy==='retained'){const before=d.snapshot();eq(d.read(0x102a,m),value);eq(d.snapshot(),before);repeats++;}
   else deny(d,()=>d.read(0x102a,m),err(layer,policy));
  }
  const s=snapshot();eq(s.owner,null);eq(s.used.driver,i+1);eq(s.peripheral.spi.pending,null);eq(s.peripheral.spi.transport.receive,value);
  if(deselect&&i===0)eq(d.write(0x403,0,m),true);
 }
}
for(const policy of ['owned','retained'])for(const known of [false,true])for(const authorized of [false,true]){
 cases++;let calls=0;const d=make('unified',policy,105,authorized?{authorizeDiscard:({known:k})=>{eq(k,known);calls++;return 0x33;}}:{}),m=new Uint8Array(65536);d.init(m);
 if(known){d.write(0x1028,0x54,m);d.write(0x403,0,m);d.write(0x102a,0xa5,m);d.afterCycles(m,16,16,{kind:'bus'});eq(d.read(0x1029,m),128);eq(d.read(0x102a,m),105);d.write(0x403,4,m);}
 d.beginRecord();eq(d.read(0x1029,m),0);
 if(authorized){eq(d.read(0x102a,m),known?105:0x33);eq(calls,1);eq(d.snapshot().discards.length,1);discards++;}
 else deny(d,()=>d.read(0x102a,m),/discard authorization/);
 d.endRecord();eq(d.snapshot().records.length,1);
}
for(const layer of ['router','unified']){assert.throws(()=>make(layer,'owned',0,{spiReadPolicy:'invalid'}),/invalid SPI read policy/);checks++;}
console.log(JSON.stringify({status:'SCOPED_SPI_RETAINED_READ_PASS',cases,checks,repeats,discards}));
