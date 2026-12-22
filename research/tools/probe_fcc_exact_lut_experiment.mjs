import fs from 'node:fs';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {machine} from './verify_fcc_binary_isr.mjs';
import {engineProbe} from './probe_fcc_audited_timing.mjs';
export function assemble(build){const bytes=[],labels={},fix=[];const emit=(...b)=>bytes.push(...b),label=s=>{labels[s]=bytes.length;},branch=(op,s)=>{emit(op,0);fix.push([bytes.length-1,s]);};build(emit,label,branch);for(const [i,s] of fix){if(!(s in labels))throw Error("label "+s);const n=labels[s]-i-1;if(n< -128||n>127)throw Error("branch");bytes[i]=n&255;}return bytes;}
export function exactExperiment(machine,engineProbe,base,profile,enh,buildOnly=false){
 const make=bytes=>machine({...base,chunks:[{start:0x1200,bytes}]});
 function one(cpu,kind,raw,cc=0xd0,x=0x1000,y=0x1234){
  cpu.m[0x46b]=0x55;cpu.m[0x464]=0x5a;cpu.m[0x465]=0xa5;
  const entry=kind==="obd"?0x1412:0xb4e0,stop=kind==="obd"?0x141c:0x6000;
  cpu.start(entry,{a:raw,b:raw^255,x,y,cc,sp:kind==="obd"?0x4ff:0x4fd});if(kind==="map"){cpu.m[0x4fe]=stop>>8;cpu.m[0x4ff]=stop&255;}
  for(let j=0;j<1000&&cpu.state().pc!==stop;j++)cpu.tick();
  const s=cpu.state();if(s.pc!==stop||s.sp!==0x4ff)throw Error("slice completion "+kind);return {...s,kpa:cpu.m[0x46b],map:cpu.rw(0x464),cycles:cpu.clock()};
 }
 const ref=make(enh),obd=Array.from({length:256},(_,i)=>one(ref,"obd",i)),map=Array.from({length:256},(_,i)=>one(ref,"map",i));
 const hCodes=obd.flatMap((r,i)=>r.cc&32?[i]:[]),threshold=obd.findIndex(r=>r.a===255);
 if(threshold!==110||hCodes.length!==9||!obd.every((r,i)=>r.b===map[i].b&&!(r.cc&1)&&r.a===(i>=threshold?255:r.b))||!map.every((r,i)=>r.a===(i<111?0:i<195?1:2)))throw Error("unsupported calibration");
 const obdRoutine=assemble((e,l,b)=>{
  e(0x3c,0x16);for(const raw of hCodes){e(0xc1,raw);b(0x27,"setH");}
  e(0x86,0,0x8b,0);b(0x20,"lookup");l("setH");e(0x86,15,0x8b,1);
  l("lookup");e(0xce,0xfe,0x0a,0x3a,0xa6,0,0xb7,0x04,0x6b,0xce,0xde,0x8c,0x3a,0xc1,threshold,0xe6,0);b(0x24,"sat");e(0x17);b(0x20,"done");l("sat");e(0x86,0xff);l("done");e(0x4d,0x38,0x39);
 });
 const mapRoutine=assemble((e,l,b)=>{
  e(0x3c,0x16,0x86,0,0x8b,0,0xc1,26);b(0x25,"zero");e(0xc1,231);b(0x24,"clamp");
  e(0xce,0xde,0x8c,0x3a,0xc1,111);b(0x25,"hi0");e(0xc1,195);b(0x25,"hi1");e(0x86,2);b(0x20,"low");
  l("hi0");e(0x86,0);b(0x20,"low");l("hi1");e(0x86,1);l("low");e(0xe6,0,0x1a,0x83,0x02,0x6d,0x38,0x39);
  l("zero");e(0x4f,0x5f,0x38,0x39);l("clamp");e(0xcc,0x02,0x6d,0x0c,0x38,0x39);
 });
 const trial=enh.slice(),put=(p,bytes,blank=true)=>{if(blank&&!trial.slice(p-0x1200,p-0x1200+bytes.length).every(x=>x===255))throw Error("nonblank "+p.toString(16));trial.splice(p-0x1200,bytes.length,...bytes);};
 put(0xb516,obdRoutine);const mapAt=0xb516+obdRoutine.length;put(mapAt,mapRoutine);put(0xde8c,obd.map(r=>r.b));put(0xfe0a,obd.map(r=>r.kpa));put(0x1412,[0xbd,0xb5,0x16,0x20,5,255,255,255,255,255],false);
 const sum=bytes=>bytes.reduce((s,b,i)=>i+0x1200>=0xb600&&i+0x1200<0xb800?s:(s+b)&255,0);const fix=bytes=>{bytes[0xff50-0x1200]=(bytes[0xff50-0x1200]+sum(enh)-sum(bytes))&255;if(sum(bytes)!==sum(enh))throw Error("checksum");};
 fix(trial);const obdOnly=trial.slice();put(0xb4e0,[0x7e,mapAt>>8,mapAt&255],false);fix(trial);
 if(buildOnly)return {trial,obdOnly,mapAt};
 const test=make(trial),results={};
 for(const kind of ["obd","map"]){let cases=0,checks=0,min=Infinity,max=0,saveMin=Infinity,saveMax=0;const diffs=[];
  for(let raw=0;raw<256;raw++)for(let cc=0;cc<256;cc++)for(const [x,y] of [[0x1000,0x1234],[0x4321,0xabcd]]){
   const a=one(ref,kind,raw,cc,x,y),b=one(test,kind,raw,cc,x,y);cases++;
   for(const k of ["a","b","x","y","cc","sp","pc","kpa","map"]){if(a[k]!==b[k]){if(diffs.length<10)diffs.push({raw,cc,k,a:a[k],b:b[k]});}else checks++;}
   min=Math.min(min,b.cycles);max=Math.max(max,b.cycles);saveMin=Math.min(saveMin,a.cycles-b.cycles);saveMax=Math.max(saveMax,a.cycles-b.cycles);
  }
  results[kind]={cases,checks,diffs,min,max,saveMin,saveMax};if(diffs.length)throw Error(JSON.stringify({kind,...results[kind]}));
 }
 const compact=r=>({rpm:r.opt.rpm,start:r.opt.start,error:r.error,steady:r.steadyDispatches,wrong:r.wrong,drops:r.syncDrops,loss:r.stats.enabledOverwrites.IC1??0,load:r.activeIsrPct,oc1:r.costs.ffe8?.max??null,p3:r.costs["ffee:3"]?.max??null,main:r.main,latency:r.latencies.length?Math.max(...r.latencies):null,maxDepth:r.maxDepth});
 const rows=[];for(const opt of [{rpm:850,start:0},{rpm:3000,start:0},...[6000,6600,7000,7500,8000].flatMap(rpm=>[0,119,500].map(start=>({rpm,start})))]){const o={...opt,cycles:5,drain:6000};rows.push(Object.fromEntries([["original",enh],["exactObd",obdOnly],["combined",trial]].map(([k,bytes])=>[k,compact(engineProbe(machine,{...base,chunks:[{start:0x1200,bytes}]},profile,o))])));}
 const counts={};for(const k of ["original","exactObd","combined"]){const rr=rows.map(r=>r[k]);counts[k]={complete:rr.filter(r=>!r.error).length,phasePass:rr.filter(r=>!r.error&&r.steady===32&&!r.wrong).length,lossFree:rr.filter(r=>!r.error&&r.steady===32&&!r.wrong&&!r.loss&&!r.drops).length,loss:rr.reduce((s,r)=>s+r.loss,0)};}
 return {hCodes,threshold,obdBytes:obdRoutine.length,mapBytes:mapRoutine.length,mapAt,tableBytes:512,results,counts,rows};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const image=Array.from(fs.readFileSync(process.argv[2]));if(crypto.createHash('sha256').update(Buffer.from(image)).digest('hex')!=='21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf')throw Error('Unexpected image');const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));console.log(JSON.stringify(exactExperiment(machine,engineProbe,read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),read('../profiles/NEON_420A_CANDIDATE_01.json'),image),null,2));

}
