import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice,pendingVector} from './probe_fcc_audited_timing.mjs';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const rom=fs.readFileSync(process.argv[2]);
const pins={"4874154":"8dfb0f1f657c988a196d759ba21fe57384488498e60975c8a3534f99768bcdab","5007033":"12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6","5269646":"c532ea723317afe6402a45cd7a392f1d760461361c26de6714fe5bfc15ee0caa","5269709":"d4e9992a6d9a7e9bff33f8cf7bb882ea22d677deee0ebe80cb993d76838e9d98"};
const part=process.argv[3];
if(!Object.hasOwn(pins,part)||rom.length!==60928||sha(rom)!==pins[part])throw Error('ROM identity');
const ee=rom.subarray(0xb600-0x1200,0xb800-0x1200);
const high=[[32,70,97,123],[45,89,133,177],[61,79,101,127],[17,39,63,95]];
const provider=({mux})=>[81,190,112,56,...high[mux]];
// No inferred peer replies, input capture schedule, watchdog phase or target CONFIG.
// Two explicit synthetic CONFIG hypotheses; stop at the first unsupported access.
function run(configSeed,disabledCopPolicy,sciBaudWritePolicy,reply,linkRequestPulsePolicy,spiReadPolicy,pprogWritePolicy){
 const legacy=configSeed===null;
 const dev=legacy?irqDevice([],{timerOrder:'clearWins',wordBus:true,gatedPulseAccumulator:true,batteryAdcRaw:190}):createUnifiedEpoch({configSeed,eHz:2000000,phaseOffset:0,eeprom:ee,readyScripts:[],priorBaud:4,priorDivider:0,baudPolicy:'summary',sample:190,replies:{driver:reply===null?[]:[reply],link:[]},adcProvider:provider,adcReadPolicy:'slot',disabledCopPolicy,sciBaudWritePolicy,linkRequestPulsePolicy,spiReadPolicy,pprogWritePolicy});
 let initialized=false,cpu,pc=0,clock=0,error=null,last=null,io=[],iterations=0,irq=0,baudWitness=null,spiWitness=null,strobeWitness=null;const cpuPath=crypto.createHash('sha256');let pathCount=0;const irqEvents=[],strobeEvents=[];
 const isIO=p=>p>=0x1000&&p<0x1040||p>=0x400&&p<=0x403;
 const wrap=(kind,p,v,m)=>{if(isIO(p))last={kind,p,v,pc,clock};const witness=kind==='write'&&p===0x102b&&v===0x22&&baudWitness===null;
 if(witness)baudWitness={clock,pc,before:dev.snapshot().router.peripheral.sci};
 if(kind==='write'&&p===0x102a&&spiWitness===null) {const s=dev.snapshot().router;spiWitness={clock,pc,selected:s.selected,owner:s.owner,spcr:s.peripheral.spcr,spi:s.peripheral.spi,history:s.history,used:s.used};}
 if(kind==='write'&&p===0x0402&&((m[p]^v)&8)){const q=dev.snapshot();strobeWitness={clock,pc,old:m[p],new:v,active:q.active,phase:q.phase,record:q.record,index:q.index,selected:q.router.selected,owner:q.router.owner};strobeEvents.push(strobeWitness);}
 try{const r=kind==='read'?dev.read(p,m):dev.write(p,v,m);
 if(witness)baudWitness.after=dev.snapshot().router.peripheral.sci;if(isIO(p))io.push({...last,result:kind==='read'?r??m[p]:r??false});return r;}catch(e){if(isIO(p))io.push({...last,error:String(e)});throw e;}};
 cpu=machine({chunks:[{start:0x1200,bytes:rom.subarray(0,0xb600-0x1200)},{start:0xb800,bytes:rom.subarray(0xb800-0x1200)}]},{...dev,read(p,m){if(!initialized){if((p>=0x1200&&p<0xb600)||(p>=0xb800&&p<=0xffff))return undefined;throw Error('unexpected construction read');}return wrap('read',p,null,m)},write(p,v,m){if(p>=0xb600&&p<0xb800)throw Error('EEPROM write outside scope');return wrap('write',p,v,m)}});
 const m=cpu.m;dev.init(m);initialized=true;m.set(ee,0xb600);m[0x1000]=133;m[3]=m[4]=255;cpu.start(cpu.rw(0xfffe),{cc:0xd0});
 const reset=cpu.state();
 try{while(cpu.clock()<100000&&iterations<50000){iterations++;const st=cpu.state();pc=st.pc;clock=cpu.clock();cpuPath.update(pc+':'+clock+';');pathCount++;const vec=pendingVector(m,st.cc);dev.begin?.(st.cc);if(vec!==null){irqEvents.push({vector:vec,clock,pc});cpu.enterInterrupt(vec);irq++;}else cpu.tick();}}catch(e){error=String(e);}
 const snap=legacy?null:dev.snapshot();
 return {linkSteadyRecovery:snap?.linkSteadyRecovery??null,linkRetryRecovery:snap?.linkRetryRecovery??null,pprogWritePolicy,storageAtStop:snap?.storage??null,reply,spiReadPolicy,linkRequestPulsePolicy,spiAtStop:snap?.router?{selected:snap.router.selected,owner:snap.router.owner,used:snap.router.used,spi:snap.router.peripheral.spi,history:snap.router.history}:null,linkStateAtStop:snap?{active:snap.active,record:snap.record,phase:snap.phase,events:snap.events,discards:snap.discards}:null,linkRequestPulse:snap?.linkRequestPulse??null,spiWitness,strobeWitness,strobeEvents,irqEvents,pathSha256:cpuPath.digest('hex'),pathCount,memory:m,configSeed,disabledCopPolicy,sciBaudWritePolicy,baudWitness,reset,iterations,clock:cpu.clock(),state:cpu.state(),error,last,irq,ioCount:io.length,io,firstIO:io.slice(0,12),configuration:snap?.configuration??null,cop:snap?.cop??null,copWrites:io.filter(e=>e.kind==='write'&&e.p===0x103a),routerClock:snap?.router.now??null,eepromUnchanged:sha(m.subarray(0xb600,0xb800))===sha(ee)&&(!snap||sha(snap.bytes)===sha(ee))};
}
// Complete byte-domain witness. The exact CPU memory is compared byte-for-byte
// before only explicit reply fields are normalized in the full result.
const rows=[];let referenceMemory=null,reference=null,referenceDigest=null;
for(let reply=0;reply<256;reply++){
 const r=run(11,'reject','equal-rate-preamble',reply,'latch-three-timeout','retained','idle-zero'),mem=r.memory;delete r.memory;
 if(referenceMemory===null)referenceMemory=Buffer.from(mem);
 const memoryEqual=Buffer.from(mem).equals(referenceMemory);
 if(!memoryEqual)throw Error('reply-dependent memory: '+reply);
 const reads=r.io.filter(e=>e.p===0x102a&&e.kind==='read');
 if(reads.length!==4||reads.some(e=>e.result!==reply)||r.spiAtStop.used.driver!==1||r.spiAtStop.used.link!==0||r.linkRetryRecovery.retained!==reply||r.linkSteadyRecovery.retained!==reply||r.spiAtStop.spi.transport.receive!==reply)throw Error('explicit reply mismatch');
 const normal=structuredClone(r);normal.reply='reply';
 for(const e of normal.io)if(e.p===0x102a&&e.kind==='read')e.result='reply';
 for(const e of normal.firstIO)if(e.p===0x102a&&e.kind==='read')e.result='reply';
 for(const e of normal.spiAtStop.history)if(e.kind==='read'&&e.peer==='driver'){if(e.value!==reply)throw Error('driver history mismatch');e.value='reply';}
 normal.spiAtStop.spi.transport.receive='reply';normal.linkRetryRecovery.retained='reply';normal.linkSteadyRecovery.retained='reply';
 const normalizedResultSha256=sha(JSON.stringify(normal));
 if(referenceDigest===null){referenceDigest=normalizedResultSha256;reference=r;}
 if(normalizedResultSha256!==referenceDigest)throw Error('reply-dependent result: '+reply);
 rows.push({reply,clock:r.clock,readCount:reads.length,memoryEqual,memorySha256:sha(mem),normalizedResultSha256,pathSha256:r.pathSha256,error:r.error,last:r.last});
}
console.log(JSON.stringify({scope:'Four-ROM complete first driver byte domain through fourth pulse guard; hypothetical replies only',rom:sha(rom),reference,rows},null,2));
