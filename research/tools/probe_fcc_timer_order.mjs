import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {engineProbe,irqDevice} from './probe_fcc_audited_timing.mjs';
import {exactExperiment} from './probe_fcc_exact_lut_experiment.mjs';
import {windowOverlay} from './probe_fcc_nested_irq.mjs';
function boundaryChecks(irqDevice){
 const rows=[];let checks=0;
 const ck=(b,msg)=>{if(!b)throw Error(msg);checks++;};
 for(const mode of ["legacy","clearWins","setWins"])for(const at of [3,4,5]){
  const dev=irqDevice([{ch:1,high:true,cycle:at}],{timerOrder:mode}),m=new Uint8Array(65536);dev.init(m);m[0x1021]=0x10;m[0x1022]=4;m[0x1023]=4;
  dev.write(0x1023,4,m);dev.afterCycles(m,4,4,{kind:"instruction",loc:0x799b,page:0,op:0xa7});const at4=m[0x1023]&4;
  dev.afterCycles(m,5,1,{kind:"instruction",loc:0,page:0,op:1});const at5=m[0x1023]&4;
  ck(at4===(mode==="setWins"&&at===4?4:0),"IC1 at4 "+mode+at);ck(at5===(at===5||mode==="setWins"&&at===4?4:0),"IC1 at5");ck(dev.latestCapture.IC1.cycle===at,"identity");ck(m[0x1010]*256+m[0x1011]===at,"capture timestamp");
  rows.push({mode,at,at4,at5,overwrites:dev.irqStats.enabledOverwrites.IC1??0});
 }
 for(const mode of ["legacy","clearWins","setWins"])for(const target of [3,4,5]){
  const dev=irqDevice([],{timerOrder:mode}),m=new Uint8Array(65536);dev.init(m);m[0x101a]=0;m[0x101b]=target;m[0x1020]=0x10;m[0x1022]=0x20;m[0x1023]=0x20;
  dev.write(0x1023,0x20,m);dev.afterCycles(m,4,4,{kind:"instruction",loc:0,page:0,op:0xa7});const at4=m[0x1023]&0x20;dev.afterCycles(m,5,1,{kind:"instruction",loc:0,page:0,op:1});const at5=m[0x1023]&0x20;
  ck(at4===(mode==="setWins"&&target===4?32:0),"OC3 at4");ck(at5===(target===5||mode==="setWins"&&target===4?32:0),"OC3 at5");ck(dev.irqStats.compares.OC3===1,"match count");ck(!!(m[0x1000]&32),"pin action independent of flag");
  rows.push({mode,target,at4,at5,pin:!!(m[0x1000]&32)});
 }
 return {checks,rows};
}
function matrix(machine,engineProbe,exactExperiment,windowOverlay,base,profile,enh,rpm,angles,cycles){
 const image=exactExperiment(machine,engineProbe,base,profile,enh,true).trial,rows=[];
 for(const start of angles)for(const variant of ["masked","ckpCmp"])for(const timerOrder of ["legacy","clearWins","setWins"]){
  const bytes=windowOverlay(image,variant==="ckpCmp"),opt={rpm,start,cycles,drain:6000,nestedAllowed:variant==="ckpCmp"?[0xffee,0xffda]:null,timerOrder,captureIdentity:"read"};
  const r=engineProbe(machine,{...base,chunks:[{start:0x1200,bytes}]},profile,opt);
  rows.push({variant,opt,error:r.error,elapsed:r.clock,phase:r.steadyDispatches,wrong:r.wrong,drops:r.syncDrops,loss:r.stats.enabledOverwrites,depth:r.maxDepth,load:r.activeIsrPct,adc:r.adc,entryReadDifferent:r.entryReadDifferent,readIdentities:r.readIdentities,chronology:r.chronology,main:r.main,loopMax:r.loopCycles.length?Math.max(...r.loopCycles):null});
 }
 return rows;
}
const image=Array.from(fs.readFileSync(process.argv[2]));if(crypto.createHash('sha256').update(Buffer.from(image)).digest('hex')!=='21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf')throw Error('ROM hash');const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));console.log(JSON.stringify({checks:boundaryChecks(irqDevice),rows:matrix(machine,engineProbe,exactExperiment,windowOverlay,read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),read('../profiles/NEON_420A_CANDIDATE_01.json'),image,Number(process.argv[3]??8000),process.argv[4]===undefined?[0,119,500]:[Number(process.argv[4])],Number(process.argv[5]??40))},null,2));
