// F04 correlated native paths; conditional admission, not unseeded diagnosis.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {restoreStock} from './compare_fcc_stock_enhanced.mjs';
import {engineProbe} from './probe_fcc_audited_timing.mjs';
function run(machine,engineProbe,bytes,profile,rpm,conditioned){let counts={},samples=[],devRef,changes=0;const wrapped=(fixture,dev)=>{devRef=dev;const cpu=machine(fixture,dev);const old=cpu.tick;cpu.tick=()=>{let st=cpu.state(),pc=st.pc,m=cpu.m;if(pc===0x8059&&conditioned&&cpu.clock()>300000){m[0x7d]=Math.min(255,2*m[0x7a]);m[0x65]&=~0x81;m[0x83]=m[0x8b];m[0x90]=206;m[0xb1]=23;m[0x1e6]=0;changes++;}if([0x8059,0x8109,0x8131,0x8182,0x83ed,0x83fa,0x7aed,0x7b06,0x7b54,0x7956,0x93b1,0x81d6].includes(pc)){counts[pc.toString(16)]=(counts[pc.toString(16)]||0)+1;if(pc===0x8131)samples.push({clock:cpu.clock(),dividend:st.a*256+st.b,divisor:st.x,raw:cpu.rw(0x47b),period:cpu.rw(0x5e)});}return old()};return cpu};let r=engineProbe(wrapped,{chunks:[{start:0x1200,bytes:bytes.slice(0,0xb600-0x1200)},{start:0xb800,bytes:bytes.slice(0xb800-0x1200)}]},profile,{rpm,start:0,cycles:8,drain:6000,timerOrder:"clearWins",wordBus:true,gatedPulseAccumulator:true});return{rpm,conditioned,error:r.error,last:r.last,clock:r.clock,end:r.end,main:r.main,phaseCount:r.phaseCount,wrong:r.wrong,counts,samples,paStats:devRef.paStats,flags:r.flags,changes}}
const profile=JSON.parse(fs.readFileSync(new URL('../profiles/NEON_420A_CANDIDATE_01.json',import.meta.url),'utf8'));
const pins=[
 [5007033,'21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf','12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6'],
 [5269718,'62598894ced362a8bbfce6e9a8399583c20c3a35a6258714188823d5220873ef','db0b88190e14bdb86be18f655cd4b49d87675876aeb89dabfd47410c5669bab7']
];
const sha=x=>crypto.createHash('sha256').update(Buffer.from(x)).digest('hex');
const paths=process.argv.slice(2);if(paths.length!==2)throw Error('Usage: node tools/probe_fcc_stock_s01_crank_correlated.mjs 5007033-enhanced.bin 5269718-enhanced.bin');
const rows=[];for(let i=0;i<2;i++){const [part,enh,stock]=pins[i];const raw=fs.readFileSync(paths[i]);if(raw.length!==60928||sha(raw)!==enh)throw Error('image '+part);const bytes=restoreStock(raw);if(sha(bytes)!==stock)throw Error('stock '+part);for(const [rpm,n] of [[850,6],[1500,5],[3000,3]]){const r=run(machine,engineProbe,bytes,profile,rpm,true);if(r.error||r.phaseCount!==128||r.wrong||r.samples.length!==n||r.counts['8182']!==1||r.samples.some(s=>s.divisor===0||s.dividend>=s.divisor))throw Error(JSON.stringify({part,r}));rows.push({part,...r});}}
console.log(JSON.stringify({rows,conditionalAdmission:true,physicalQualification:false},null,2));
