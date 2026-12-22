import fs from 'node:fs';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {machine} from './verify_fcc_binary_isr.mjs';
import {engineProbe} from './probe_fcc_audited_timing.mjs';
import {exactExperiment} from './probe_fcc_exact_lut_experiment.mjs';
export function windowOverlay(base,open){const out=base.slice(),at=0xb597,hook=0x1412-0x1200,code=[open?0x0e:0x01,0xbd,0xb5,0x16,open?0x0f:0x01,0x39];if(out.slice(hook,hook+3).join()!=="189,181,22"||!out.slice(at-0x1200,at-0x1200+code.length).every(x=>x===255))throw Error("overlay signature");out.splice(at-0x1200,code.length,...code);out.splice(hook,3,0xbd,at>>8,at&255);const sum=b=>b.reduce((s,v,i)=>i+0x1200>=0xb600&&i+0x1200<0xb800?s:(s+v)&255,0);out[0xff50-0x1200]=(out[0xff50-0x1200]+sum(base)-sum(out))&255;if(sum(out)!==sum(base))throw Error("checksum");return out;}
function auditRun(machine,engineProbe,base,profile,bytes,opt){
 const frames=[],captureReads=[],clears=[],nested=[],unmasked=[],conflicts=[],adcAborts=[],nestCounts={},stats={ic1Entries:0,entryReadDifferent:0,readClearDifferent:0,clearInstructionArrival:0,maxEntryToRead:0,maxReadToClear:0,stackLow:0x4ff,readAfterNestedWrite:0},maxSamples=30;
 const id=e=>e?.cycle??null;
 const wrapped=(fixture,dev)=>{
  let cpu,pc=0,now=0,writeFlag=null,adcStart=null,lastAdcOwner=null;
  const mem=p=>p>=5&&p<0x438;
  function touch(p,write,v){if(!mem(p)||!frames.length)return;const f=frames.at(-1);if(write){for(const parent of frames.slice(0,-1))parent.nestedWrites.add(p);}else if(f.nestedWrites.has(p)&&!f.hazards.has(p)){f.hazards.add(p);stats.readAfterNestedWrite++;if(conflicts.length<maxSamples)conflicts.push({cycle:now,pc,owner:f.vec,address:p,value:v});}}
  cpu=machine(fixture,{...dev,read(p,m){const f=frames.at(-1);touch(p,false,m[p]);if(p===0x1010&&f?.vec===0xffee&&!f.read){f.read={cycle:now,capture:id(dev.latestCapture.IC1),pc};stats.maxEntryToRead=Math.max(stats.maxEntryToRead,now-f.time);if(f.read.capture!==f.capture)stats.entryReadDifferent++;}return dev.read(p,m);},write(p,v,m){touch(p,true,v);const f=frames.at(-1);if(p===0x1023&&(v&4))writeFlag={pc,cycle:now,prior:id(dev.latestCapture.IC1),read:f?.read??null,owner:f?.vec??0,flag:!!(m[p]&4)};if(p===0x1030)adcStart={cycle:now,pc,owner:f?.vec??0,depth:frames.length,control:v};return dev.write(p,v,m);},afterCycles(m,end,cost,ev){
   const n=dev.aborts.length;dev.afterCycles(m,end,cost,ev);
   if(adcStart){if(dev.aborts.length>n&&adcAborts.length<maxSamples)adcAborts.push({previous:lastAdcOwner,new:adcStart,aborted:dev.aborts.at(-1)});lastAdcOwner=adcStart;adcStart=null;}
   if(writeFlag){const q={...writeFlag,end,latest:id(dev.latestCapture.IC1),after:!!(m[0x1023]&4)};const diff=q.read&&q.read.capture!==q.latest,arrival=q.prior!==q.latest;if(diff)stats.readClearDifferent++;if(arrival)stats.clearInstructionArrival++;if((diff||arrival)&&clears.length<maxSamples)clears.push(q);if(q.read)stats.maxReadToClear=Math.max(stats.maxReadToClear,end-q.read.cycle);writeFlag=null;}
  }});
  return {...cpu,enterInterrupt(vec){const s=cpu.state();now=cpu.clock();pc=s.pc;const cap=vec===0xffee?id(dev.latestCapture.IC1):null,parent=frames.at(-1),ok=cpu.enterInterrupt(vec);if(ok){if(vec===0xffee)stats.ic1Entries++;if(parent){const k=parent.vec.toString(16)+">"+vec.toString(16);nestCounts[k]=(nestCounts[k]??0)+1;if(nested.length<maxSamples)nested.push({cycle:now,vec,parent:parent.vec,pc,sp:s.sp,cc:s.cc,cap});}frames.push({vec,time:now,capture:cap,read:null,nestedWrites:new Set(),hazards:new Set()});stats.stackLow=Math.min(stats.stackLow,cpu.state().sp);}return ok;},tick(){const s=cpu.state();pc=s.pc;now=cpu.clock();const f=frames.at(-1),rti=cpu.rb(pc)===0x3b,q=cpu.tick();stats.stackLow=Math.min(stats.stackLow,q.sp);if(f&&(s.cc&16)&&!(q.cc&16)&&!rti&&unmasked.length<maxSamples)unmasked.push({cycle:cpu.clock(),pc,owner:f.vec});if(f&&rti){if(f.vec===0xffee&&f.read&&captureReads.length<maxSamples)captureReads.push({entry:f.time,entryCapture:f.capture,...f.read});frames.pop();}return q;}};
 };
 const r=engineProbe(wrapped,{...base,chunks:[{start:0x1200,bytes}]},profile,opt);
 return {opt,error:r.error,clock:r.clock,end:r.end,phase:r.steadyDispatches,wrong:r.wrong,drops:r.syncDrops,loss:r.stats.enabledOverwrites,depth:r.maxDepth,load:r.activeIsrPct,adc:r.adc,stats,nestCounts,nested,unmasked,clears,conflicts,captureReads,adcAborts};
}
function matrix(machine,engineProbe,exactExperiment,base,profile,enh,angles=[0]){const orig=exactExperiment(machine,engineProbe,base,profile,enh,true).trial;const images={base:orig,maskedControl:windowOverlay(orig,false),open:windowOverlay(orig,true)};const rows=[];for(const rpm of [6000,8000])for(const start of angles)for(const [variant,bytes] of Object.entries(images))rows.push({variant,...auditRun(machine,engineProbe,base,profile,bytes,{rpm,start,cycles:40,drain:6000})});return rows;}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const image=Array.from(fs.readFileSync(process.argv[2]));if(crypto.createHash('sha256').update(Buffer.from(image)).digest('hex')!=='21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf')throw Error('ROM hash');const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));console.log(JSON.stringify(matrix(machine,engineProbe,exactExperiment,read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),read('../profiles/NEON_420A_CANDIDATE_01.json'),image,process.argv[3]===undefined?[0]:[Number(process.argv[3])]),null,2));

}
