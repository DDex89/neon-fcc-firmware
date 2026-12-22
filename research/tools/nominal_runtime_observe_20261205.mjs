// Selected runtime counter boundaries and passive native accumulation.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {restoreStock} from './compare_fcc_stock_enhanced.mjs';
import {engineProbe} from './probe_fcc_audited_timing.mjs';
function observe(machine,engineProbe,fixture,profile,rpm,start){let changes=[],wraps=0,checks=0,errors=[],last=null,visits=0;const wrapped=(f,dev)=>{let cpu=machine(f,dev),m=cpu.m,tick=cpu.tick;cpu.tick=()=>{let pc=cpu.state().pc;if(pc===0xf88c){visits++;last={loop:m[0xb2],rt:m[0x38],key:m[0xb1],flags:m[0x71],clock:cpu.clock()};}let old=m[0x38],key=m[0xb1],loop=m[0xb2];let r=tick();if(loop===255&&m[0xb2]===0){wraps++;changes.push({kind:"wrap",clock:cpu.clock(),flags:m[0x71],rt:m[0x38],key:m[0xb1]});}if(old!==m[0x38]||key!==m[0xb1]){changes.push({kind:"counter",pc,clock:cpu.clock(),old,rt:m[0x38],keyBefore:key,key:m[0xb1],flags:m[0x71],loop:m[0xb2]});checks++;if(m[0xb2]!==0||old!==m[0x38]&&(m[0x71]&128||m[0x38]!==Math.min(255,old+1)))errors.push("counter");}return r};return cpu};let r=engineProbe(wrapped,fixture,profile,{rpm,start,cycles:32,drain:6000,timerOrder:"clearWins",wordBus:true,gatedPulseAccumulator:true,batteryAdcRaw:190});return{error:r.error,main:r.main,phase:r.phaseCount,wrong:r.wrong,visits,wraps,checks,errors,changes,last,clock:r.clock}}
const profile=JSON.parse(fs.readFileSync(new URL('../profiles/NEON_420A_CANDIDATE_01.json',import.meta.url),'utf8'));
const pins=[[5007033,'21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf','12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6'],[5269718,'62598894ced362a8bbfce6e9a8399583c20c3a35a6258714188823d5220873ef','db0b88190e14bdb86be18f655cd4b49d87675876aeb89dabfd47410c5669bab7']];
const sha=x=>crypto.createHash('sha256').update(Buffer.from(x)).digest('hex');
const paths=process.argv.slice(2);if(paths.length!==2)throw Error('two enhanced ROM inputs required');
const rows=[];
for(let i=0;i<2;i++){const [part,enh,stock]=pins[i],raw=fs.readFileSync(paths[i]);if(raw.length!==60928||sha(raw)!==enh)throw Error('input identity');const bytes=restoreStock(raw);if(sha(bytes)!==stock)throw Error('stock identity');const fixture={chunks:[{start:0x1200,bytes:bytes.slice(0,0xb600-0x1200)},{start:0xb800,bytes:bytes.slice(0xb800-0x1200)}]};for(const rpm of [1000,1200])for(const start of [0,119]){const o=observe(machine,engineProbe,fixture,profile,rpm,start);rows.push({part,rpm,start,error:o.error,main:o.main,phase:o.phase,wrong:o.wrong,visits:o.visits,wraps:o.wraps,checks:o.checks,errorCount:o.errors.length});}}
console.log(JSON.stringify(rows,null,2));if(rows.some(r=>r.error||r.errorCount||r.wrong))process.exitCode=1;
