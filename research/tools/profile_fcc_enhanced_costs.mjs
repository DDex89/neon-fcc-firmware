import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {engineProbe} from './probe_fcc_audited_timing.mjs';
import {restoreStock} from './compare_fcc_stock_enhanced.mjs';
const scopes=[["OC1 diagnostic MAP",0x1412,0x141c],["base fuel",0x8a95,0x8ad3],["crank transient",0x89ff,0x8a2a],["final spark",0x7b7c,0x7b7f],["MAPFAC scale B",0x8b52,0x8b55],["MAP conversion",0x84f9,0x84fc],["main spark B",0xa8d8,0xa8db],["main spark C",0xa8e9,0xa8ec],["MAPFAC update",0x7825,0x7828]];
function profileRun(machine,engineProbe,base,profile,bytes,opt){
 const pcStats={},groups={},scopeStats={},open=[],frames=[],account={instructions:0,entry:0,masked:0},begin=opt.begin??100000,end=begin+Math.round(opt.cycles*720*2e6/(6*opt.rpm));
 const clip=(a,b)=>Math.max(0,Math.min(b,end)-Math.max(a,begin));
 function add(map,k,n){const r=map[k]??={count:0,total:0,max:0,min:Infinity};r.count++;r.total+=n;r.max=Math.max(r.max,n);r.min=Math.min(r.min,n);}
 const wrapped=(fixture,dev)=>{
  const cpu=machine(fixture,dev),key=()=>{const f=frames.at(-1);return f?f.vec.toString(16)+(f.phase===null?"":":"+f.phase):"main";};
  return {...cpu,enterInterrupt(vec){const start=cpu.clock(),ok=cpu.enterInterrupt(vec);if(ok){frames.push({vec,phase:null});const n=clip(start,cpu.clock());account.entry+=n;account.masked+=n;if(n)add(groups,vec.toString(16)+" entry",n);}return ok;},tick(){
   const s=cpu.state(),now=cpu.clock(),pc=s.pc,f=frames.at(-1);if(f&&cpu.targets.includes(pc))f.phase=cpu.targets.indexOf(pc);
   for(let i=open.length-1;i>=0;i--){const q=open[i];if(q.depth===frames.length&&pc===q.end){open.splice(i,1);if(q.start>=begin&&now<=end){add(scopeStats,q.owner+" / "+q.name,q.cycles);add(scopeStats,q.owner+" / "+q.name+" wall",now-q.start);}}}
   for(const [name,start,end] of scopes)if(pc===start)open.push({name,start:now,end,depth:frames.length,owner:key(),cycles:0});
   const k=key(),rti=cpu.rb(pc)===0x3b,out=cpu.tick(),after=cpu.clock(),n=clip(now,after);
   for(const q of open)if(q.depth===frames.length)q.cycles+=after-now;
   if(n){account.instructions+=n;if(s.cc&16)account.masked+=n;add(groups,k,n);const stat=pcStats[k]??={};add(stat,pc.toString(16),n);}
   if(rti&&f){frames.pop();for(let i=open.length-1;i>=0;i--)if(open[i].depth>frames.length)open.splice(i,1);}
   return out;
  }};
 };
 const run=engineProbe(wrapped,{...base,chunks:[{start:0x1200,bytes}]},profile,opt);
 const top=Object.fromEntries(Object.entries(pcStats).map(([k,v])=>[k,Object.entries(v).sort((a,b)=>b[1].total-a[1].total).slice(0,12).map(([pc,s])=>({pc,...s}))]));
 const elapsed=Math.max(0,Math.min(run.clock,end)-begin),sum=Object.values(groups).reduce((s,r)=>s+r.total,0);
 if(sum!==account.entry+account.instructions||sum!==elapsed)throw Error("cycle accounting mismatch");
 return {opt,elapsed,account,groups,scopeStats,top,run:{error:run.error,load:run.activeIsrPct,steady:run.steadyDispatches,wrong:run.wrong,drops:run.syncDrops,loss:run.stats.enabledOverwrites,main:run.main,maxDepth:run.maxDepth,latencyMax:Math.max(...run.latencies),costs:run.costs}};
}
function lookupExperiment(machine,base,enh){
 const make=bytes=>machine({...base,chunks:[{start:0x1200,bytes}]});
 function one(cpu,raw,initial){cpu.m[0x46b]=0x55;cpu.start(0x1412,{...initial,a:raw});for(let i=0;i<1000&&cpu.state().pc!==0x141c;i++)cpu.tick();const s=cpu.state();if(s.pc!==0x141c||s.sp!==0x4ff)throw Error("slice did not finish");return {a:s.a,b:s.b,x:s.x,y:s.y,cc:s.cc,kpa:cpu.m[0x46b],cycles:cpu.clock()};}
 const reference=make(enh),table=[],refCycles=[];
 for(let raw=0;raw<256;raw++){const r=one(reference,raw,{b:0,x:0x1000,y:0,cc:0xd0});table.push(r.kpa,r.a,r.b);refCycles.push(r.cycles);}
 // Isolated experimental fixture only: overwrite unrelated code at 6000/6100, NEVER run as complete firmware.
 const trial=enh.slice(),put=(p,bytes)=>trial.splice(p-0x1200,bytes.length,...bytes);
 put(0x1412,[0xbd,0x60,0x00,0x20,0x05,0xff,0xff,0xff,0xff,0xff]);
 put(0x6000,[0x3c,0x16,0xce,0x61,0x00,0x3a,0x3a,0x3a,0xa6,0x00,0xb7,0x04,0x6b,0xe6,0x02,0xa6,0x01,0x38,0x39]);
 put(0x6100,table);
 const candidate=make(trial);let cases=0,contractChecks=0,ccDiff=0,ccDiffMask=0,min=Infinity,max=0,minSave=Infinity,maxSave=0;
 for(let raw=0;raw<256;raw++)for(const cc of [0x10,0x11,0x30,0x31,0xd0,0xd1,0xf0,0xf1])for(const xy of [[0x1000,0x2345],[0x4321,0xabcd]]){
  const init={b:raw^255,x:xy[0],y:xy[1],cc},a=one(reference,raw,init),b=one(candidate,raw,init);cases++;
  for(const k of ["a","b","x","y","kpa"]){if(a[k]!==b[k])throw Error("lookup "+k+" "+raw);contractChecks++;}
  if((a.cc&0xde)!==(b.cc&0xde))throw Error("lookup observed flags");contractChecks++;
  if(a.cc!==b.cc){ccDiff++;ccDiffMask|=a.cc^b.cc;}
  min=Math.min(min,b.cycles);max=Math.max(max,b.cycles);minSave=Math.min(minSave,a.cycles-b.cycles);maxSave=Math.max(maxSave,a.cycles-b.cycles);
 }
 const ff=[];let start=-1;for(let i=0;i<=enh.length;i++){if(i<enh.length&&enh[i]===255){if(start<0)start=i;}else if(start>=0){if(i-start>=32)ff.push({start:start+0x1200,end:i+0x1200,length:i-start});start=-1;}}
 ff.sort((a,b)=>b.length-a.length);
 return {cases,contractChecks,ccDiff,ccDiffMask,tableBytes:table.length,codeBytes:19,originalCycles:{min:Math.min(...refCycles),max:Math.max(...refCycles)},candidateCycles:{min,max},savings:{min:minSave,max:maxSave},blankRuns:ff.slice(0,8),status:"isolated-equivalence-only; no ROM allocation or integration"};
}
function runAll(machine,engineProbe,restoreStock,base,profile,enh){const stock=restoreStock(enh),rows=[];for(const rpm of [850,6000,6600,8000])for(const [variant,bytes] of [["stock",stock],["enhanced",enh]])rows.push({variant,...profileRun(machine,engineProbe,base,profile,bytes,{rpm,start:0,cycles:5,drain:6000})});return {rows,lookup:lookupExperiment(machine,base,enh)};}
const sha=b=>crypto.createHash('sha256').update(Buffer.from(b)).digest('hex');const enhanced=Array.from(fs.readFileSync(process.argv[2]));if(sha(enhanced)!=='21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf'||sha(restoreStock(enhanced))!=='12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6')throw Error('ROM hash');const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));console.log(JSON.stringify(runAll(machine,engineProbe,restoreStock,read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),read('../profiles/NEON_420A_CANDIDATE_01.json'),enhanced),null,2));
