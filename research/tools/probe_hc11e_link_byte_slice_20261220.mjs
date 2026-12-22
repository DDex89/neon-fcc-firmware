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
let captured;const trace=[];
function run(second,notificationBudget,configSeed,disabledCopPolicy,sciBaudWritePolicy,reply,linkRequestPulsePolicy,spiReadPolicy,pprogWritePolicy){
 const legacy=configSeed===null;
 const dev=legacy?irqDevice([],{timerOrder:'clearWins',wordBus:true,gatedPulseAccumulator:true,batteryAdcRaw:190}):createUnifiedEpoch({notificationBudget,configSeed,eHz:2000000,phaseOffset:0,eeprom:ee,readyScripts:[],priorBaud:4,priorDivider:0,baudPolicy:'summary',sample:190,replies:{driver:second===null?[reply]:[reply,second],link:[]},adcProvider:provider,adcReadPolicy:'slot',disabledCopPolicy,sciBaudWritePolicy,linkRequestPulsePolicy,spiReadPolicy,pprogWritePolicy});
 let initialized=false,cpu,pc=0,clock=0,error=null,last=null,io=[],iterations=0,irq=0,baudWitness=null,spiWitness=null,strobeWitness=null;const cpuPath=crypto.createHash('sha256');let pathCount=0;const irqEvents=[],strobeEvents=[],counter=[],tx=[];
 const isIO=p=>p>=0x1000&&p<0x1040||p>=0x400&&p<=0x403;
 const wrap=(kind,p,v,m)=>{
 if(kind==='write'&&p===0x167)counter.push({pc,clock,old:m[p],v});
 if(kind==='write'&&p===0x102a){const a=dev.snapshot().router;tx.push({pc,clock,v,selected:a.selected,owner:a.owner,used:a.used,busy:a.peripheral.spi.transport.busy,pending:a.peripheral.spi.pending});}
 if(isIO(p))last={kind,p,v,pc,clock};const witness=kind==='write'&&p===0x102b&&v===0x22&&baudWitness===null;
 if(witness)baudWitness={clock,pc,before:dev.snapshot().router.peripheral.sci};
 if(kind==='write'&&p===0x102a&&spiWitness===null) {const s=dev.snapshot().router;spiWitness={clock,pc,selected:s.selected,owner:s.owner,spcr:s.peripheral.spcr,spi:s.peripheral.spi,history:s.history,used:s.used};}
 if(kind==='write'&&p===0x0402&&((m[p]^v)&8)){const q=dev.snapshot();strobeWitness={clock,pc,old:m[p],new:v,active:q.active,phase:q.phase,record:q.record,index:q.index,selected:q.router.selected,owner:q.router.owner};strobeEvents.push(strobeWitness);}
 try{const r=kind==='read'?dev.read(p,m):dev.write(p,v,m);
 if(witness)baudWitness.after=dev.snapshot().router.peripheral.sci;if(isIO(p))io.push({...last,result:kind==='read'?r??m[p]:r??false});return r;}catch(e){if(isIO(p))io.push({...last,error:String(e)});throw e;}};
 cpu=machine({chunks:[{start:0x1200,bytes:rom.subarray(0,0xb600-0x1200)},{start:0xb800,bytes:rom.subarray(0xb800-0x1200)}]},{...dev,read(p,m){if(!initialized){if((p>=0x1200&&p<0xb600)||(p>=0xb800&&p<=0xffff))return undefined;throw Error('unexpected construction read');}return wrap('read',p,null,m)},write(p,v,m){if(p>=0xb600&&p<0xb800)throw Error('EEPROM write outside scope');return wrap('write',p,v,m)}});
 const m=cpu.m;dev.init(m);initialized=true;m.set(ee,0xb600);m[0x1000]=133;m[3]=m[4]=255;cpu.start(cpu.rw(0xfffe),{cc:0xd0});
 const reset=cpu.state();
 try{while(cpu.clock()<350000&&iterations<180000){iterations++;const st=cpu.state();pc=st.pc;clock=cpu.clock();
 if(pc===(part==='5269646'?0x5a10:0x5a41)&&!captured)captured={state:st,mem:Uint8Array.from(m)};
 if(captured&&trace.length<100)trace.push(pc);cpuPath.update(pc+':'+clock+';');pathCount++;const vec=pendingVector(m,st.cc);dev.begin?.(st.cc);if(vec!==null){irqEvents.push({vector:vec,clock,pc});cpu.enterInterrupt(vec);irq++;}else cpu.tick();}}catch(e){error=String(e);}
 const snap=legacy?null:dev.snapshot();
 return {second,counter,tx,timeoutTrace:snap.timeoutTrace,linkSteadyRecovery:snap?.linkSteadyRecovery??null,linkRetryRecovery:snap?.linkRetryRecovery??null,pprogWritePolicy,storageAtStop:snap?.storage??null,reply,spiReadPolicy,linkRequestPulsePolicy,spiAtStop:snap?.router?{selected:snap.router.selected,owner:snap.router.owner,used:snap.router.used,spi:snap.router.peripheral.spi,history:snap.router.history}:null,linkStateAtStop:snap?{active:snap.active,record:snap.record,phase:snap.phase,events:snap.events,discards:snap.discards}:null,linkRequestPulse:snap?.linkRequestPulse??null,spiWitness,strobeWitness,strobeEvents,irqEvents,pathSha256:cpuPath.digest('hex'),pathCount,memory:m,configSeed,disabledCopPolicy,sciBaudWritePolicy,baudWitness,reset,iterations,clock:cpu.clock(),state:cpu.state(),error,last,irq,ioCount:io.length,io,firstIO:io.slice(0,12),configuration:snap?.configuration??null,cop:snap?.cop??null,copWrites:io.filter(e=>e.kind==='write'&&e.p===0x103a),routerClock:snap?.router.now??null,eepromUnchanged:sha(m.subarray(0xb600,0xb800))===sha(ee)&&(!snap||sha(snap.bytes)===sha(ee))};
}



const fixture={cpuOnly:true,chunks:[{start:0x1200,bytes:rom.subarray(0,0xb600-0x1200)},{start:0xb800,bytes:rom.subarray(0xb800-0x1200)}]};
const full=[];
for(const b of [0,255]){
 captured=null;trace.length=0;
 const r=run(b,8,11,'reject','equal-rate-preamble',0,'bounded-timeout','retained','idle-zero');
 full.push({b,path:trace.slice(),hash:r.pathSha256,stored:r.memory[0x1d1]});
}
const split=full[0].path.findIndex((p,i)=>p!==full[1].path[i]);
if(split<1)throw Error('no divergence in trace');
const rows=[];
for(let value=0;value<256;value++){
 const writes=[],path=[];
 const cpu=machine(fixture,{write(p,v){writes.push([p,v]);return false;}});
 cpu.m.set(captured.mem);cpu.m[0x102a]=value;cpu.start(captured.state.pc,captured.state);
 for(let i=0;i<=split;i++){path.push(cpu.state().pc);if(i<split)cpu.tick();}
 if(cpu.m[0x1d1]!==value||!writes.some(([p,v])=>p===0x1d1&&v===value))throw Error('missing byte store');
 const parity=full.findIndex(f=>JSON.stringify(f.path.slice(0,split+1))===JSON.stringify(path));
 rows.push({value,parity,branch:path.at(-1),stored:cpu.m[0x1d1],cycles:cpu.clock()});
}
console.log(JSON.stringify({part,rom:sha(rom),split,entry:captured.state,full,rows}));
