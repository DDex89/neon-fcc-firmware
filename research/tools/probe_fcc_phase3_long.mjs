import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {engineProbe} from './probe_fcc_audited_timing.mjs';
import {assemble,exactExperiment} from './probe_fcc_exact_lut_experiment.mjs';
import {variants,timed} from './probe_fcc_phase3_experiment.mjs';
const sum=b=>b.reduce((s,v,i)=>i+0x1200>=0xb600&&i+0x1200<0xb800?s:(s+v)&255,0);
function longer(machine,engineProbe,assemble,exactExperiment,base,profile,enh){
 const images=variants(assemble,exactExperiment(machine,engineProbe,base,profile,enh,true).trial);
 const combined=images.fuel.slice(),at=0xb5d9,short=images.short.slice(0xb597-0x1200,0xb597-0x1200+24);if(!combined.slice(at-0x1200,at-0x1200+short.length).every(v=>v===255))throw Error("gap");
 combined.splice(at-0x1200,short.length,...short);for(const p of [0xde6b,0xde7d]){if(combined.slice(p-0x1200,p-0x1200+3).join()!=="189,250,207")throw Error("signature");combined.splice(p-0x1200,3,0xbd,at>>8,at&255);}
 combined[0xff50-0x1200]=(combined[0xff50-0x1200]+sum(images.prior)-sum(combined))&255;if(sum(combined)!==sum(images.prior))throw Error("sum");images.combined=combined;
 const rows=[];for(const rpm of [6000,6600,8000]){const opt={rpm,start:0,cycles:40,drain:6000};rows.push(Object.fromEntries(["prior","short","fuel","combined"].map(k=>[k,timed(machine,engineProbe,base,profile,images[k],opt)])));}return rows;
}
const image=Array.from(fs.readFileSync(process.argv[2]));if(crypto.createHash('sha256').update(Buffer.from(image)).digest('hex')!=='21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf')throw Error('Unexpected image');const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));console.log(JSON.stringify(longer(machine,engineProbe,assemble,exactExperiment,read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),read('../profiles/NEON_420A_CANDIDATE_01.json'),image),null,2));
