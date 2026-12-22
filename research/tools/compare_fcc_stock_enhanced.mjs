import fs from 'node:fs';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {machine} from './verify_fcc_binary_isr.mjs';
import {engineProbe} from './probe_fcc_audited_timing.mjs';
export function restoreStock(enh){const stock=Array.from(enh);for(const [a,b] of [[46285,46592],[55820,57344],[64986,65361]])stock.fill(255,a-0x1200,b-0x1200);for(const [a,s] of [[5138,"C6 F4 3D C3 15 DC 24 02 86 FF"],[6912,"22 73"],[28053,"D6 8B D0 83"],[28170,"BB C3 39"],[28208,"96 B2 85 07 26 23 0F 96 85 26 05 96 8B 5F 20 16 18 DE 83 BD FA CF 18 3C 96 8B D6 85 3D 18 30 18 A3 00 18 38 D3 83 DD 83 0E"],[28766,"DC 49 05 05"],[28806,"96 8B 90 33 25 10 20 15"],[29123,"96 8B 90 33 25 02 20 07"],[29698,"13 65 01 38"],[30197,"BD FA CF"],[30757,"BD FA 9D"],[31612,"BD 68 87"],[32971,"B6 00 83 90 8B 2A 01 40"],[34033,"BD 5C 7E 20 03"],[35161,"BD FA 9D"],[35327,"12 65 01 06 96 8B 91 83 25 21 96 85 26 05 96 8B 5F 20 16 18 DE 83 BD FA CF 18 3C 96 8B D6 85 3D 18 30 18 A3 00 18 38 D3 83 DD 83"],[35477,"96 8B CE CE EB BD FA 9D 97 96 96 8B B0 BE B9 24 02 86 00 F6 BE B8 3D 01 01 01 37 36 04 DD F9 D6 97 96 96 CE BE C9 BD B4 37 18 38 4D 27 0E BD FA CF 18 8F D3 F9 24 07 CC FF FF 20 02 DC F9"],[35666,"BD FA CF"],[36655,"B1 E0 25"],[36660,"B6 E0 23"],[36727,"BD E8 D2"],[42931,"BD B4 37"],[43224,"BD B4 37"],[43241,"BD B4 37"],[43353,"BD FA 9D"],[44292,"BD FA 9D"],[50468,"2E"],[52934,"01 EE"],[58897,"96 8B B0 C3 06 24 02 86 06 97 83"],[59485,"12 67 40 04 12 71 80 2C 96 7A CE CA CB BD FA 9D 9B 8B D6 33 25 03 11 23 0A 96 81 B1 CA C9 25 4D 5C 20 42 96 8A B1 CA C8 25 40 96 81 B1 CA CA 25 3C 5A 20 31 12 67 40 32 96 B2 9B 81 25 05 B1 CA C6 25 31 96 82 36 8D 3A B7 01 7D 32 16 BB CA C7 25 15 B1 04 5D 25 10 17 B0 CA C7 25 0A B1 04 5E 23 05 8D 1E 16 8D 0E 14 67 40 7F 00 81 D6 81 5C 27 02 D7 81 39"],[59615,"C6 F4 3D C3 15 DC 24 02 86 FF 39"]]){const p=s.split(" ").map(x=>parseInt(x,16));stock.splice(a-0x1200,p.length,...p);}return stock;}
function compareImages(machine,engineProbe,base,profile,enh,stock){
 const compact=r=>({rpm:r.opt.rpm,start:r.opt.start,error:r.error,steady:r.steadyDispatches,wrong:r.wrong,drops:r.syncDrops,loss:r.stats.enabledOverwrites.IC1??0,load:r.activeIsrPct,oc1:r.costs.ffe8?.max??null,p3:r.costs["ffee:3"]?.max??null,main:r.main,loopMax:r.loopCycles.length?Math.max(...r.loopCycles):null,raw:r.rpmRaw,first:r.trace[0]??null});
 const cases=[{rpm:850,start:0},{rpm:3000,start:0},...[6000,6600,7000,7500,8000].flatMap(rpm=>[0,119,500].map(start=>({rpm,start})))];
 const rows=cases.map(q=>{const opt={...q,cycles:5,drain:6000};return {stock:compact(engineProbe(machine,{...base,chunks:[{start:0x1200,bytes:stock}]},profile,opt)),enhanced:compact(engineProbe(machine,{...base,chunks:[{start:0x1200,bytes:enh}]},profile,opt))};});
 const diff=enh.map((v,i)=>v!==stock[i]?i+0x1200:null).filter(v=>v!==null);
 const sections=[["TOC1 and charging/diagnostic code",0x1219,0x1563],["TIC1 and crank/fuel module",0x78dc,0x8d7f],["RESET",0x8deb,0x9280],["extension gaps",0xb4cd,0xb600],["fuel/spark/pressure extension",0xda0c,0xe000],["OBD extension/checksum",0xfdda,0xff51],["vector table",0xffd6,0x10000]].map(([name,a,b])=>({name,start:a,endExclusive:b,changed:diff.filter(x=>x>=a&&x<b).length}));
 const counts={};for(const variant of ["stock","enhanced"]){const rr=rows.map(r=>r[variant]);counts[variant]={complete:rr.filter(r=>!r.error).length,phasePass:rr.filter(r=>!r.error&&r.steady===32&&!r.wrong).length,lossFreePhasePass:rr.filter(r=>!r.error&&r.steady===32&&!r.wrong&&!r.drops&&!r.loss).length,withOverwrites:rr.filter(r=>r.loss).length,overwrites:rr.reduce((s,r)=>s+r.loss,0)};}
 return {rows,changedBytes:diff.length,sections,counts};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const sha=b=>crypto.createHash('sha256').update(Buffer.from(b)).digest('hex');
const enhanced=Array.from(fs.readFileSync(process.argv[2]));if(sha(enhanced)!=='21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf')throw Error('Unexpected Enhanced image');
const stock=process.argv[3]?Array.from(fs.readFileSync(process.argv[3])):restoreStock(enhanced);if(sha(stock)!=='12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6')throw Error('Unexpected Stock image');
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
console.log(JSON.stringify({stockSHA256:sha(stock),enhancedSHA256:sha(enhanced),...compareImages(machine,engineProbe,read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),read('../profiles/NEON_420A_CANDIDATE_01.json'),enhanced,stock)},null,2));

}
