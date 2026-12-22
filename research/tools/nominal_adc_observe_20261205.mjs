// Selected runtime counter boundaries and passive native accumulation.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {restoreStock} from './compare_fcc_stock_enhanced.mjs';
import {engineProbe} from './probe_fcc_audited_timing.mjs';
const profile=JSON.parse(fs.readFileSync(new URL('../profiles/NEON_420A_CANDIDATE_01.json',import.meta.url),'utf8'));
const pins=[[5007033,'21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf','12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6'],[5269718,'62598894ced362a8bbfce6e9a8399583c20c3a35a6258714188823d5220873ef','db0b88190e14bdb86be18f655cd4b49d87675876aeb89dabfd47410c5669bab7']];
const sha=x=>crypto.createHash('sha256').update(Buffer.from(x)).digest('hex');
const paths=process.argv.slice(2);if(paths.length!==2)throw Error('two enhanced ROM inputs required');
const rows=[];
for(let i=0;i<2;i++){
 const [part,enh,stock]=pins[i],raw=fs.readFileSync(paths[i]);
 if(raw.length!==60928||sha(raw)!==enh)throw Error('input identity');
 const bytes=restoreStock(raw);if(sha(bytes)!==stock)throw Error('stock identity');
 const fixture={chunks:[{start:0x1200,bytes:bytes.slice(0,0xb600-0x1200)},{start:0xb800,bytes:bytes.slice(0xb800-0x1200)}]};
 for(const rpm of [1000,1200])for(const batteryAdcRaw of [147,170,190]){
  const r=engineProbe(machine,fixture,profile,{rpm,start:0,cycles:8,drain:6000,timerOrder:'clearWins',wordBus:true,gatedPulseAccumulator:true,batteryAdcRaw});
  rows.push({part,rpm,batteryAdcRaw,error:r.error,main:r.main,phase:r.phaseCount,wrong:r.wrong,adc:r.adc,modeledDivisionEvents:r.divisionEvents.length});
 }
}
console.log(JSON.stringify(rows,null,2));if(rows.some(r=>r.error||r.wrong||r.adc.early||!r.main||!r.adc.conversions))process.exitCode=1;
