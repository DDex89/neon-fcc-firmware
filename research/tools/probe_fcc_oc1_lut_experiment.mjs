import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {engineProbe} from './probe_fcc_audited_timing.mjs';
function experiment(machine,engineProbe,base,profile,enh){
 const make=bytes=>machine({...base,chunks:[{start:0x1200,bytes}]});
 const reference=make(enh);
 function one(cpu,raw,cc=0xd0,x=0x1000,y=0x1234){cpu.m[0x46b]=0x55;cpu.start(0x1412,{a:raw,b:raw^255,x,y,cc});for(let j=0;j<1000&&cpu.state().pc!==0x141c;j++)cpu.tick();const s=cpu.state();if(s.pc!==0x141c||s.sp!==0x4ff)throw Error("slice completion");return {...s,kpa:cpu.m[0x46b],cycles:cpu.clock()};}
 const tab=Array.from({length:256},(_,i)=>one(reference,i)),threshold=tab.findIndex(r=>r.a===255);if(threshold<0||!tab.every((r,i)=>r.a===(i>=threshold?255:r.b)))throw Error("unsupported calibration");
 // Pinned Enhanced-only in-memory experiment; no image file generated.
 const trial=enh.slice(),put=(p,bytes,blank=true)=>{if(blank&&!trial.slice(p-0x1200,p-0x1200+bytes.length).every(x=>x===255))throw Error("nonblank "+p.toString(16));trial.splice(p-0x1200,bytes.length,...bytes);};
 const routine=[0x3c,0x16,0xce,0xfe,0x0a,0x3a,0xa6,0x00,0xb7,0x04,0x6b,0xce,0xde,0x8c,0x3a,0xc1,threshold,0xe6,0x00,0x24,0x03,0x17,0x38,0x39,0x86,0xff,0x38,0x39];
 put(0xb516,routine);put(0xde8c,tab.map(r=>r.b));put(0xfe0a,tab.map(r=>r.kpa));put(0x1412,[0xbd,0xb5,0x16,0x20,0x05,0xff,0xff,0xff,0xff,0xff],false);
 const sum=bytes=>bytes.reduce((s,b,i)=>i+0x1200>=0xb600&&i+0x1200<0xb800?s:(s+b)&255,0);
 trial[0xff50-0x1200]=(trial[0xff50-0x1200]+sum(enh)-sum(trial))&255;if(sum(trial)!==sum(enh))throw Error("checksum");
 const candidate=make(trial);let checks=0,cases=0,diffMask=0,min=Infinity,max=0,savingsMin=Infinity,savingsMax=0;
 for(let raw=0;raw<256;raw++)for(const cc of [0x10,0x11,0x30,0x31,0xd0,0xd1,0xf0,0xf1])for(const [x,y] of [[0x1000,0x1234],[0x4321,0xabcd]]){const a=one(reference,raw,cc,x,y),b=one(candidate,raw,cc,x,y);cases++;for(const k of ["a","b","x","y","kpa","sp","pc"]){if(a[k]!==b[k])throw Error("output "+k);checks++;}if((a.cc&0xde)!==(b.cc&0xde))throw Error("CCR");checks++;diffMask|=a.cc^b.cc;min=Math.min(min,b.cycles);max=Math.max(max,b.cycles);savingsMin=Math.min(savingsMin,a.cycles-b.cycles);savingsMax=Math.max(savingsMax,a.cycles-b.cycles);}
 const compact=r=>({rpm:r.opt.rpm,start:r.opt.start,error:r.error,steady:r.steadyDispatches,wrong:r.wrong,drops:r.syncDrops,loss:r.stats.enabledOverwrites.IC1??0,load:r.activeIsrPct,oc1:r.costs.ffe8?.max??null,phase3:r.costs["ffee:3"]?.max??null,main:r.main,adc:r.adc,latency:Math.max(...r.latencies)});
 const rows=[];for(const opt of [{rpm:850,start:0},{rpm:3000,start:0},...[6000,6600,7000,7500,8000].flatMap(rpm=>[0,119,500].map(start=>({rpm,start})))]){const o={...opt,cycles:5,drain:6000};rows.push({original:compact(engineProbe(machine,{...base,chunks:[{start:0x1200,bytes:enh}]},profile,o)),trial:compact(engineProbe(machine,{...base,chunks:[{start:0x1200,bytes:trial}]},profile,o))});}
 const counts={};for(const k of ["original","trial"]){const rr=rows.map(r=>r[k]);counts[k]={complete:rr.filter(r=>!r.error).length,lossFree:rr.filter(r=>!r.error&&r.steady===32&&!r.wrong&&!r.loss&&!r.drops).length,loss:rr.reduce((s,r)=>s+r.loss,0),phasePass:rr.filter(r=>!r.error&&r.steady===32&&!r.wrong).length};}
 return {threshold,tableBytes:512,codeBytes:routine.length,cases,checks,diffMask,cycles:{min,max,savingsMin,savingsMax},checksum:sum(trial),counts,rows};
}
const image=Array.from(fs.readFileSync(process.argv[2]));if(crypto.createHash('sha256').update(Buffer.from(image)).digest('hex')!=='21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf')throw Error('Unexpected image');const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));console.log(JSON.stringify(experiment(machine,engineProbe,read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),read('../profiles/NEON_420A_CANDIDATE_01.json'),image),null,2));
