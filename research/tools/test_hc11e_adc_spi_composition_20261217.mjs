// Offline synthetic composition of independently qualified readiness and retained-buffer policies.
import assert from 'node:assert/strict';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
let cases=0,checks=0,retainedReads=0,adcReads=0,deniedReads=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const deny=(d,f,re)=>{const before=d.snapshot();assert.throws(f,re);checks++;deniedReads++;eq(d.snapshot(),before);};
for(const adcReadPolicy of ['packet','slot'])for(const spiReadPolicy of ['owned','retained'])for(const reply of [0,105,255])for(const control of [16,20]){
 cases++;
 const row=[11,22,33,44,55,66,77,88];
 const options={configSeed:15,eHz:2000000,phaseOffset:0,eeprom:new Uint8Array(512),priorBaud:4,priorDivider:0,baudPolicy:'summary',sample:85,readyScripts:[],replies:{driver:[reply],link:[]},adcReadPolicy,spiReadPolicy,adcProvider:q=>row.map(v=>v+q.generation)};
 const d=createUnifiedEpoch(options),m=new Uint8Array(65536);let now=0;
 const advance=end=>{if(end>now){d.afterCycles(m,end,end-now,{kind:'bus'});now=end;}};
 const adc=()=>d.snapshot().router.peripheral.adc;
 const retained=()=>{eq(d.read(0x1029,m),0);if(spiReadPolicy==='retained'){const before=d.snapshot();eq(d.read(0x102a,m),reply);eq(d.snapshot(),before);retainedReads++;}else deny(d,()=>d.read(0x102a,m),/discard boundary/);};
 d.init(m);eq(d.read(0x1029,m),0);deny(d,()=>d.read(0x102a,m),/discard boundary|owned completion/);
 eq(d.write(0x1039,128,m),true);advance(4);advance(204);
 eq(d.write(0x1028,0x54,m),true);eq(d.write(0x403,0,m),true);
 eq(d.write(0x102a,0xa5,m),true);eq(d.write(0x1030,control,m),true);advance(208);
 const start=adc().input.pending.start;
 eq(start,209);advance(219);eq(d.read(0x1029,m),0);deny(d,()=>d.read(0x102a,m),/owned completion/);
 advance(220);eq(d.read(0x1029,m),128);eq(d.read(0x102a,m),reply);retained();
 for(let done=0;done<=4;done++){
  advance(start+32*done);eq(adc().ready,done===4);
  for(let slot=0;slot<4;slot++){
   if(adcReadPolicy==='slot'?slot<done:done===4){const before=d.snapshot();eq(d.read(0x1031+slot,m)??m[0x1031+slot],row[(control&4)+slot]+1);eq(d.snapshot(),before);adcReads++;}
   else deny(d,()=>d.read(0x1031+slot,m),/no fresh ADC result slot|no fresh complete ADC sequence/);
  }
  retained();
 }
 eq(d.write(0x1030,control,m),true);deny(d,()=>d.read(0x1031,m),/no fresh ADC result slot|no fresh complete ADC sequence/);retained();advance(now+4);
 const next=adc().input.pending.start;advance(next+128);eq(adc().ready,true);eq(d.read(0x1031,m)??m[0x1031],row[control&4]+2);adcReads++;retained();
 const s=d.snapshot();eq(s.router.used,{driver:1,link:0});eq(s.router.owner,null);eq(s.router.peripheral.spi.transport.receive,reply);eq(s.router.peripheral.adc.conversions.length,2);eq(s.router.peripheral.adc.aborts.length,0);eq(s.discards.length,0);
 eq(d.write(0x403,4,m),true);const storage=d.restart();deny(d,()=>d.read(0x102a,m),/inactive epoch/);
 const child=createUnifiedEpoch(options,storage),mem=new Uint8Array(65536);child.init(mem);eq(child.read(0x1029,mem),0);deny(child,()=>child.read(0x102a,mem),/discard boundary|owned completion/);eq(child.snapshot().router.used,{driver:0,link:0});
}
console.log(JSON.stringify({status:'SCOPED_ADC_SPI_COMPOSITION_PASS',cases,checks,retainedReads,adcReads,deniedReads}));
