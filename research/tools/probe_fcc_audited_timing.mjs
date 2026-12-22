import fs from 'node:fs';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {machine,instructionCycles} from './verify_fcc_binary_isr.mjs';
function timedPeripheral(audit={}){
 let clock=0,tcnt=0,phase=0,div=1,locked=false,requested=null,pending=null,adcStart=null,wraps=0;
 const histogram={},conversions=[],early=[],aborts=[],prescale=[],writes=[];
 const batteryRaw=audit.batteryAdcRaw??147;if(!Number.isInteger(batteryRaw)||batteryRaw<0||batteryRaw>255)throw Error('batteryAdcRaw must be an unsigned byte');
 const low=[81,batteryRaw,112,56],high=[[32,70,97,123],[45,89,133,177],[61,79,101,127],[17,39,63,95]];
 return {histogram,conversions,early,aborts,prescale,writes,stats:()=>({clock,tcnt,div,phase,wraps}),read(p,m){
  if(p>=0x1031&&p<=0x1034&&pending&&p-0x1031>=pending.done&&early.length<100)early.push({clock,p,done:pending.done,control:pending.control,age:clock-pending.start});
 },write(p,v,m){
  if(p>=0x1031&&p<=0x1034)return true; // read-only ADR registers
  if(p===0x1024){requested=v&0xf3;return true;}
  if(p===0x1030){if(v&~0x17)throw Error("unmodeled ADCTL "+v.toString(16));const mux=m[0x400]&3,channels=[...low,...high[mux]];adcStart={control:v,mux,values:v&16?channels.slice(v&4,(v&4)+4):Array(4).fill(channels[v&7])};m[p]=v;return true;}
  return false;
 },afterCycles(m,end,cost,ev){
  if(end!==clock+cost)throw Error("noncontiguous clock");clock=end;
  if(ev.kind==="instruction"){const k=(ev.page?ev.page.toString(16)+":":"")+ev.op.toString(16);const row=histogram[k]??={count:0,cycles:0};row.count++;row.cycles+=ev.fullCost??cost;}
  phase+=cost;const inc=Math.floor(phase/div);phase%=div;
  if(tcnt+inc>65535){wraps+=Math.floor((tcnt+inc)/65536);m[0x1025]|=128;}tcnt=(tcnt+inc)&65535;m[0x100e]=tcnt>>8;m[0x100f]=tcnt&255;
  if(requested!==null){const old=div;if(!locked&&clock<=64){div=[1,4,8,16][requested&3];locked=true;phase=0;prescale.push({clock,old,div});}m[0x1024]=(requested&252)|[1,4,8,16].indexOf(div);requested=null;}
  if(pending){while(pending.done<4&&clock>=pending.start+32*(pending.done+1)){m[0x1031+pending.done]=pending.values[pending.done];pending.done++;}
   if(pending.done===4){m[0x1030]=pending.control|128;conversions.push({control:pending.control,mux:pending.mux,start:pending.start,finish:pending.start+128,observed:clock});pending=null;}}
  if(adcStart){if(pending)aborts.push({clock,control:pending.control,done:pending.done});pending={...adcStart,start:clock+1,done:0};m[0x1030]=adcStart.control;adcStart=null;}
 }};
}
// Timer-only maskable arbitration; external IRQ and serial sources deliberately absent.
const vectors=[0xfff0,0xffee,0xffec,0xffea,0xffe8,0xffe6,0xffe4,0xffe2,0xffe0,0xffde,0xffdc,0xffda];
const select=[0xffde,0xffdc,0xffda,0xffd8,0xffd6,0xfff2,0xfff2,0xfff0,0xffee,0xffec,0xffea,0xffe8,0xffe6,0xffe4,0xffe2,0xffe0];
export function pendingVector(m,cc,allow=null){
 if(cc&16)return null;
 const f=m[0x1022]&m[0x1023],g=m[0x1024]&m[0x1025],ready=[g&64,f&4,f&2,f&1,f&128,f&64,f&32,f&16,f&8,g&128,g&32,g&16];
 const promoted=select[m[0x103c]&15],ix=vectors.indexOf(promoted);
 if(ix>=0&&ready[ix]&&(!allow||allow.includes(promoted)))return promoted;return vectors.find((v,i)=>ready[i]&&(!allow||allow.includes(v)))??null;
}
export function irqDevice(events=[],audit={}){
 if(audit.timerOrder!==undefined&&!['legacy','clearWins','setWins'].includes(audit.timerOrder))throw Error('unknown timer order');
 const chronological=audit.timerOrder==='clearWins'||audit.timerOrder==='setWins';const wordBus=!!audit.wordBus;if(wordBus&&!chronological)throw Error('wordBus requires chronological mode');
 events=events.map(e=>({...e,cycle:e.cycle+(audit.captureDelay??0)}));
 const base=timedPeripheral(audit);let cc=16,w=[],idx=0,rtNext=8192,forced=0;
 // Opt-in gated time model: free-running E/64, tick-before-edge and before
 // instruction-boundary writes. Input PA7 only; actual divider phase and
 // TFLG2 same-boundary W1C priority are not hardware-qualified.
 const gated=!!audit.gatedPulseAccumulator;
 if(gated&&!chronological)throw Error("gatedPulseAccumulator requires chronological mode");
 let paNext=64;
 const paStats={ticks:0,overflows:0};
 function advancePA(m,end){
  if(!gated||paNext>end)return;
  const n=1+Math.floor((end-paNext)/64);paNext+=n*64;
  const ctl=m[0x1026];
  if((ctl&0x60)!==0x60)return;
  if((ctl&0x80)||(m[0x100c]&0x80))throw Error("gated PA7 output mode not qualified");
  if(!!(m[0x1000]&0x80)===!!(ctl&0x10))return;
  const total=m[0x1027]+n,overflows=Math.floor(total/256);
  m[0x1027]=total&255;paStats.ticks+=n;paStats.overflows+=overflows;
  if(overflows)m[0x1025]|=0x20;
 }const stats={captures:{},lost:{},enabledOverwrites:{},compares:{},edges:0,force:0};const latestCapture={},overwriteLog=[];const chronology={sameBoundaryClears:0,retainedSetFlags:0};const bus={reads:0,writes:0,deferredCaptures:0,inhibitedComparisons:0,readSites:{},writeSites:{}};let holdIC=0,held=null,holdOC=0;const readIdentity={};
 const rw=(m,p)=>m[p]*256+m[p+1],ww=(m,p,v)=>{m[p]=v>>8;m[p+1]=v&255;};
 const add=(o,k)=>o[k]=(o[k]??0)+1;
 function pinAction(m,ch,kind='compare',at=null,t=null){const before=m[0x1000];let v=before;if(ch===1){const mask=m[0x100c]&248;v=(v&~mask)|(m[0x100d]&mask);}else{const bit=1<<(8-ch),mode=m[0x1020]>>(2*(5-ch))&3;if(mode===1)v^=bit;else if(mode===2)v&=~bit;else if(mode===3)v|=bit;}m[0x1000]=v;if(audit.timerTrace)audit.timerTrace({kind,ch,cycle:at,tcnt:t,target:rw(m,0x1016+2*(ch-1)),before,after:v,mode:ch===1?m[0x100c]:m[0x1020]>>(2*(5-ch))&3,enabled:!!(m[0x1022]&(1<<(8-ch)))});}
 function edge(m,e,t){stats.edges++;const bit=e.ch===7?128:1<<(3-e.ch),old=!!(m[0x1000]&bit);if(e.ch===7&&m[0x1026]&128)return;m[0x1000]=e.high?m[0x1000]|bit:m[0x1000]&~bit;if(old===e.high)return;
 if(e.ch===7){if(e.high!==!!(m[0x1026]&16))return;if(m[0x1025]&16){add(stats.lost,"PAI");if(m[0x1024]&16)add(stats.enabledOverwrites,"PAI");}latestCapture.PAI=e;m[0x1025]|=16;add(stats.captures,"PAI");if((m[0x1026]&0x60)===0x40){m[0x1027]=(m[0x1027]+1)&255;if(!m[0x1027])m[0x1025]|=32;}return;}
 const mode=m[0x1021]>>(2*(3-e.ch))&3;if(!(mode&(e.high?1:2)))return;const mask=1<<(3-e.ch),k="IC"+e.ch;if(m[0x1023]&mask){add(stats.lost,k);if(m[0x1022]&mask){add(stats.enabledOverwrites,k);overwriteLog.push({channel:k,event:e,prior:latestCapture[k],clock:base.stats().clock});}}m[0x1023]|=mask;add(stats.captures,k);if(holdIC===e.ch){held={k,e,t,ch:e.ch};bus.deferredCaptures++;}else{latestCapture[k]=e;ww(m,0x1010+2*(e.ch-1),t);}
 }
 const flushCapture=m=>{if(held){latestCapture[held.k]=held.e;ww(m,0x1010+2*(held.ch-1),held.t);held=null;}holdIC=0;};
 return {...base,paStats,irqStats:stats,latestCapture,overwriteLog,chronology,bus,readIdentity,begin(c){cc=c;},init(m){m.fill(255,0x1016,0x1020);m[0x103c]=0x26;},read(p,m){if(p===0x100b)return 0;return base.read(p,m);},write(p,v,m){if(p>=0x100b&&p<=0x1027||p===0x103c||p===0x1000){if(p===0x1024)return base.write(p,v,m);w.push([p,v]);return true;}return base.write(p,v,m);},readWord(p,m,ins){if(!wordBus||p<0x100e||p>0x1014||(p&1))return undefined;const hi=ins.end-1;if(base.stats().clock>=hi)throw Error('word read ordering');advance(m,hi,hi-base.stats().clock,{kind:'bus'});const high=m[p],low=p===0x100e?m[p+1]:null;holdIC=p===0x100e?0:1+((p-0x1010)>>1);if(holdIC)readIdentity[ins.loc]=latestCapture['IC'+holdIC];advance(m,ins.end,1,{kind:'bus'});const result=high*256+(low??m[p+1]);flushCapture(m);bus.reads++;add(bus.readSites,ins.loc.toString(16));return result;},writeWord(p,v,m,ins){if(!wordBus||p<0x1016||p>0x101e||(p&1))return false;const hi=ins.end-1;if(base.stats().clock>=hi)throw Error('word write ordering');advance(m,hi,hi-base.stats().clock,{kind:'bus'});m[p]=v>>8;holdOC=1+((p-0x1016)>>1);advance(m,ins.end,1,{kind:'bus'});m[p+1]=v&255;holdOC=0;bus.writes++;add(bus.writeSites,ins.loc.toString(16));return true;},afterCycles(m,end,cost,ev){return advance(m,end,end-base.stats().clock,{...ev,fullCost:cost});}};
 function advance(m,end,cost,ev){
 const prev=base.stats(),inc=Math.floor((prev.phase+cost)/prev.div);
 const takeEdge=()=>{const e=events[idx++];advancePA(m,e.cycle);const delta=Math.max(0,e.cycle-prev.clock),t=(prev.tcnt+Math.floor((prev.phase+delta)/prev.div))&65535;edge(m,e,t);};
 const advanceTick=k=>{const t=(prev.tcnt+k)&65535,at=prev.clock+k*prev.div-prev.phase;for(let ch=2;ch<=5;ch++){if(ch===5&&m[0x1026]&4)continue;if(rw(m,0x1016+2*(ch-1))===t&&holdOC===ch){bus.inhibitedComparisons++;}else if(rw(m,0x1016+2*(ch-1))===t){m[0x1023]|=1<<(8-ch);pinAction(m,ch,'compare',at,t);add(stats.compares,"OC"+ch);}}if(rw(m,0x1016)===t&&holdOC===1){bus.inhibitedComparisons++;}else if(rw(m,0x1016)===t){m[0x1023]|=128;pinAction(m,1,'compare',at,t);add(stats.compares,"OC1");}
 if(forced){for(let ch=2;ch<=5;ch++)if(forced&(1<<(8-ch))&&!(ch===5&&m[0x1026]&4))pinAction(m,ch,'force',at,t);if(forced&128)pinAction(m,1,'force',at,t);forced=0;stats.force++;}};
 if(!chronological){for(let k=1;k<=inc;k++)advanceTick(k);while(idx<events.length&&events[idx].cycle<=end)takeEdge();}
 else{
  // Only TFLG1 W1C is swept: other writes and reads retain legacy instruction-boundary timing.
  // Tick/edge ties use tick before edge; W1C tie priority is deliberately a hypothesis.
  const mask=w.filter(([p])=>p===0x1023).reduce((s,[p,v])=>s|v,0);
  let earlyClear=false;
  function clearAtBoundary(){if(earlyClear||audit.timerOrder!=="setWins"||!mask)return;earlyClear=true;chronology.sameBoundaryClears++;m[0x1023]&=~mask;}
  for(let k=1;k<=inc;k++){const at=prev.clock+k*prev.div-prev.phase;while(idx<events.length&&events[idx].cycle<at)takeEdge();if(at===end)clearAtBoundary();advanceTick(k);while(idx<events.length&&events[idx].cycle===at)takeEdge();}
  while(idx<events.length&&events[idx].cycle<end)takeEdge();clearAtBoundary();while(idx<events.length&&events[idx].cycle===end)takeEdge();
  if(earlyClear){chronology.retainedSetFlags+=((m[0x1023]&mask)!==0?1:0);w=w.filter(([p])=>p!==0x1023);}
 }
 advancePA(m,end);
 while(rtNext<=end){m[0x1025]|=64;rtNext+=8192*(1<<(m[0x1026]&3));}
 base.afterCycles(m,end,cost,ev);
 for(const [p,v] of w){if(p===0x1023||p===0x1025){m[p]&=~v;if(p===0x1025)m[p]&=0xf0;}else if(p===0x103c){if(cc&16)m[p]=(m[p]&0xf0)|(v&15);}else if(p===0x100b)forced|=v&248;else if(p>=0x100e&&p<=0x1015){}else if(p===0x1000)m[p]=(m[p]&7)|(v&0x78)|((m[0x1026]&128)?v&128:m[p]&128);else m[p]=v;}w=[];
 }
}
function waveform(profile,{rpm,start=0,cycles=5,begin=100000}){
 const w=x=>(x%720+720)%720,hi=(ws,a)=>ws.some(q=>w(a)>=q.start&&w(a)<q.end);
 const events=[],pattern=[...profile.ckpHighWindows.flatMap((q,i)=>[{a:q.start,high:false,ch:1,expected:i%4,reference:false},{a:q.end,high:true,ch:1,expected:i%4,reference:true}]),...profile.cmpHighWindows.flatMap(q=>[{a:q.start,high:false,ch:7},{a:q.end,high:true,ch:7}])];
 for(let i=0;i<cycles;i++)for(const q of pattern){const cycle=begin+Math.round((i*720+w(q.a-start))*2e6/(6*rpm));events.push({...q,cycle,i});if(q.ch===1)events.push({...q,ch:3,cycle,i});}
 events.sort((a,b)=>a.cycle-b.cycle||a.ch-b.ch);
 return {events,begin,end:begin+Math.round(cycles*720*2e6/(6*rpm)),initialPort:(!hi(profile.ckpHighWindows,start-1e-5)?5:0)|(!hi(profile.cmpHighWindows,start-1e-5)?128:0)};
}
function newOpcodeChecks(machine,base){
 const p=0x6000,cpu=machine({...base,chunks:[...base.chunks,{start:p,bytes:[0x18,0xec,1,0x18,0xab,1]}]});let n=0;const ck=(ok,msg)=>{if(!ok)throw Error(msg);n++;};
 for(const v of [0,1,32767,32768,65535]){cpu.m[0x201]=v>>8;cpu.m[0x202]=v&255;const r=cpu.runSlice(p,p+3,{x:0x300,y:0x200,cc:0x13});ck(r.a*256+r.b===v&&r.cc===(0x11|(v===0?4:v&32768?8:0)),"LDD Y");}
 for(let a=0;a<256;a++)for(let b=0;b<256;b++){cpu.m[0x201]=b;const r=cpu.runSlice(p+3,p+6,{a,b:0x55,x:0x300,y:0x200,cc:0x10}),sum=a+b,v=sum&255;ck(r.a===v&&r.b===0x55&&r.cc===(16|((a&15)+(b&15)>15?32:0)|(sum>255?1:0)|(v===0?4:v&128?8:0)|(~(a^b)&(a^v)&128?2:0)),"ADDA Y");}
 return n;
}
export function engineProbe(machine,fixture,profile,opt){
 const wave=waveform(profile,opt),dev=irqDevice(wave.events,opt),divisionEvents=[],cpu=machine(fixture,{...dev,undefinedDivision(e){if(e.loc===0x6175&&e.op===3&&e.divisor>0&&e.dividend>=e.divisor)return 0;if(e.loc===0x6169){divisionEvents.push(e);if(opt.saturation!==undefined&&e.op===3&&e.divisor>0&&e.dividend>=e.divisor)return opt.saturation;}}});
 dev.init(cpu.m);cpu.m[0x1000]=wave.initialPort;cpu.m[3]=cpu.m[4]=255;cpu.start(cpu.rw(0xfffe),{cc:0xd0});
 let entries={},returns={},stack=[],phases=[],main=0,error=null,last,maxDepth=0,isr=0,activeIsr=0,boot=null,prevMain=null,loopCycles=[],rpmSamples=[],latencies=[],syncDrops=0,lastSync=false,firstSync=null,executed=0;
 const trace=[],costs={},blocks=[],boundaryPhases=[];let entryReadDifferent=0,readIdentities=0;let blocked=null,previousLoss=0,windowState=null;const account=(a,b)=>Math.max(0,Math.min(b,wave.end)-Math.max(a,wave.begin));
 for(let i=0;i<2200000&&cpu.clock()<wave.end+(opt.drain??0);i++){
  const s=cpu.state(),now=cpu.clock();last=s.pc;executed=i+1;const owner=stack.at(-1)?.vec??0;if(now>=wave.end&&!windowState)windowState={clock:now,phaseCount:phases.length,activeVector:owner,phase:stack.at(-1)?.phase??null,flags:cpu.m[0x75],pendingIC1:!!(cpu.m[0x1023]&4)};if(now>=wave.begin&&now<wave.end){if((s.cc&16)&&!blocked)blocked={start:now,pc:s.pc,owner};if(!(s.cc&16)&&blocked){blocks.push({...blocked,end:now,duration:now-blocked.start});blocked=null;}}if(dev.overwriteLog.length>previousLoss){for(const l of dev.overwriteLog.slice(previousLoss))trace.push({...l,observed:now,pc:s.pc,cc:s.cc,owner,frame:stack.at(-1)?.time??null,phase:stack.at(-1)?.phase??null,blocked});previousLoss=dev.overwriteLog.length;}
  if(s.pc===0x9280&&!stack.length){main++;if(boot===null)boot=now;if(prevMain!==null&&prevMain>=wave.begin)loopCycles.push(now-prevMain);prevMain=now;if(now>=wave.begin)rpmSamples.push({cycle:now,raw:cpu.rw(0x7a)});}
  if(now>=wave.begin&&now<wave.end){const sync=(cpu.m[0x75]&0x60)===0x60;if(sync&&firstSync===null)firstSync=now;if(lastSync&&!sync)syncDrops++;lastSync=sync;}
  if(cpu.targets.includes(s.pc)){const f=[...stack].reverse().find(f=>f.vec===0xffee),capture=opt.captureIdentity==='read'&&f?.readCaptured?f.readCapture:f?.capture;if(f)f.phase=cpu.targets.indexOf(s.pc);phases.push({clock:now,p:cpu.targets.indexOf(s.pc),expected:capture?.expected??null,reference:capture?.reference??null,engineCycle:capture?.i??null,angle:capture?.a??null,flags:cpu.m[0x75]});}
  const vec=pendingVector(cpu.m,s.cc,stack.length?opt.nestedAllowed??null:null);dev.begin(s.cc);try{
   if(vec!==null){const capture=vec===0xffee?dev.latestCapture.IC1:vec===0xffea?dev.latestCapture.IC3:vec===0xffda?dev.latestCapture.PAI:null;cpu.enterInterrupt(vec);stack.push({vec,s,time:now,capture});entries[vec]=(entries[vec]??0)+1;maxDepth=Math.max(maxDepth,stack.length);if(capture&&vec===0xffee)latencies.push(now-capture.cycle);continue;}
   const firstRead=s.pc===0x7991&&stack.at(-1)?.vec===0xffee,oldCapture=firstRead?dev.latestCapture.IC1:null;
   cpu.tick();if(firstRead){const f=stack.at(-1);f.readCaptured=true;f.readCapture=opt.wordBus?dev.readIdentity[s.pc]:oldCapture;readIdentities++;if(f.readCapture!==f.capture)entryReadDifferent++;}if(stack.length&&cpu.rb(s.pc)===0x3b){const f=stack.pop(),q=cpu.state();for(const k of ["a","b","x","y","cc","sp","pc"])if(q[k]!==f.s[k])throw Error("RTI "+k);returns[f.vec]=(returns[f.vec]??0)+1;const key=f.vec.toString(16)+(f.phase===undefined?'':':'+f.phase);if(f.time>=wave.begin&&cpu.clock()<=wave.end){const r=costs[key]??={count:0,total:0,max:0,min:Infinity};const duration=cpu.clock()-f.time;r.count++;r.total+=duration;r.max=Math.max(r.max,duration);r.min=Math.min(r.min,duration);}if(!stack.length){isr+=cpu.clock()-f.time;activeIsr+=account(f.time,cpu.clock());}}
  }catch(e){error=String(e);break;}
 }
 if(stack.length)activeIsr+=account(stack[0].time,cpu.clock());
 const steady=phases.filter(p=>p.engineCycle!==null&&p.engineCycle>=opt.cycles-2),wrong=steady.filter(p=>p.expected!==p.p||!p.reference).length;
 const elapsed=Math.max(0,Math.min(cpu.clock(),wave.end)-wave.begin);
 const inWindow=steady.filter(p=>p.clock<wave.end),wrongInWindow=inWindow.filter(p=>p.expected!==p.p||!p.reference).length;return {divisionEvents,trace,costs,chronology:dev.chronology,bus:dev.bus,entryReadDifferent,readIdentities,blocks:blocks.sort((a,b)=>b.duration-a.duration).slice(0,10),windowState,inWindowDispatches:inWindow.length,wrongInWindow,opt,error:error??(cpu.clock()<wave.end?"budget":null),last,clock:cpu.clock(),end:wave.end,executed,boot,main,entries,returns,maxDepth,isr,activeIsr,activeIsrPct:elapsed?100*activeIsr/elapsed:null,firstSync,syncDrops,phaseCount:phases.length,steadyDispatches:steady.length,wrong,sequencePass:!error&&cpu.clock()>=wave.end&&steady.length===32&&!wrong,loopCycles,rpmSamples,latencies,phases,flags:[cpu.m[0x74],cpu.m[0x75],cpu.m[0x71]],rpmRaw:cpu.rw(0x7a),stats:dev.irqStats,adc:{conversions:dev.conversions.length,early:dev.early.length,aborts:dev.aborts.length}};
}
function engineMatrix(machine,fixture,profile){return [300,850,1500,3000,6000,8000].map(rpm=>engineProbe(machine,fixture,profile,{rpm,start:0,cycles:5}));}



function auditChecks(machine,orig,instructionCycles){
 let count=0;const ck=(x,msg)=>{if(!x)throw Error(msg);count++;};
 // Literal independent expectations transcribed from Freescale Rev 5.1 Table 4-2.
 const rows=[
 [0,2,[1,6,7,10,11,12,13,14,15,16,17,22,23,25,27,0x40,0x43,0x44,0x46,0x47,0x48,0x49,0x4a,0x4c,0x4d,0x4f,0x50,0x53,0x54,0x56,0x57,0x58,0x59,0x5a,0x5c,0x5d,0x5f]],
 [0,3,[4,5,8,9,0x30,0x31,0x34,0x35,0x36,0x37,0x3a,0x6e,0x7e,0x8f,...Array.from({length:16},(_,i)=>0x20+i)]],
 [0,4,[0x32,0x33,0x3c,0x8c,0x83,0xc3,0x9e,0xde,0xdc,0xdd,0xdf]],
 [0,5,[0x38,0x39,0x9d,0x93,0x9c,0xd3,0xae,0xbe,0xee,0xfe,0xec,0xfc,0xed,0xfd,0xef,0xff]],
 [0,6,[0x12,0x13,0x14,0x15,0x8d,0xad,0xbd,0xac,0xbc,0xa3,0xb3,0xe3,0xf3,0x6c,0x6d,0x6f,0x76,0x79,0x7a,0x7c,0x7d,0x7f]],
 [0,7,[0x1c,0x1d,0x1e,0x1f]],[0,10,[0x3d]],[0,12,[0x3b]],[0,41,[2,3]],
 [0x18,4,[8,9,0x30,0x3a,0x8f,0xce]],[0x18,5,[0xde,0xdf,0x3c,0x8c,0xa1,0xe1,0xab,0xa6,0xe6,0xa7,0xe7]],
 [0x18,6,[0xee,0xfe,0xec,0xed,0xef,0xff,0x38,0x9c]],[0x18,7,[0xad,0xac,0xbc,0xa3,0xe3]],[0x18,8,[0x1c,0x1d,0x1e,0x1f]],
 [0x1a,5,[0x83]],[0x1a,6,[0x93,0xee,0xef]],[0x1a,7,[0xa3,0xb3,0xac]],[0xcd,6,[0xee,0xef]],[0xcd,7,[0xa3,0xac]]
 ];
 for(const [pg,c,ops] of rows)for(const op of ops)ck(instructionCycles(pg,op)===c,"cycles "+pg.toString(16)+":"+op.toString(16));
 const p=0x6000,cpu=machine({...orig,chunks:[...orig.chunks,{start:p,bytes:[0x9b,0x80,0x99,0x80,0xdb,0x80,0xd9,0x80]}]});
 for(let j=0;j<4;j++)for(let x=0;x<256;x++)for(let y=0;y<256;y++)for(let carry=0;carry<2;carry++){
  cpu.m[0x80]=y;const r=cpu.runSlice(p+j*2,p+j*2+2,{a:j<2?x:0x33,b:j>=2?x:0x44,cc:16|carry|(carry?0:32)}),cin=j%2?carry:0,sum=x+y+cin,result=sum&255,signed=(x<128?x:x-256)+(y<128?y:y-256)+cin;
  const expected=16|(((x&15)+(y&15)+cin>15)?32:0)|(sum>255?1:0)|(result===0?4:result&128?8:0)|(signed>127||signed< -128?2:0);
  ck((j<2?r.a:r.b)===result&&r.cc===expected,"ADD/ADC flags "+j);
 }
 let m=new Uint8Array(65536),dev=timedPeripheral(),now=0;const step=k=>dev.afterCycles(m,now+=k,k,{kind:"irq"});
 m[0x1031]=0x55;ck(dev.write(0x1031,0x99,m)&&m[0x1031]===0x55,"ADR read only");
 dev.write(0x1030,0x10,m);step(4);step(32);ck(m[0x1031]===0x55,"ADC one-cycle offset");step(1);ck(m[0x1031]===81,"ADC first result");step(95);ck(m[0x1030]===0x10,"CCF not early");step(1);ck(m[0x1030]===0x90,"CCF");
 dev.write(0x1024,0x1d,m);step(1);ck(!(m[0x1024]&12),"TMSK2 reserved");
 m=new Uint8Array(65536);dev=irqDevice();dev.init(m);dev.begin(16);dev.write(0x103c,0xf2,m);dev.afterCycles(m,2,2,{kind:"irq"});ck(m[0x103c]===0x22,"HPRIO normal mode bits retained");
 return count;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const image=fs.readFileSync(process.argv[2]);const blob=crypto.createHash('sha1').update('blob '+image.length+'\0').update(image).digest('hex');if(blob!=='992d67d6f33a66fef6a0727c5088f18ee46cb94a')throw Error('Unexpected image');const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));const base=read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json');for(const ch of base.chunks)for(let i=0;i<ch.bytes.length;i++)if(image[ch.start-0x1200+i]!==ch.bytes[i])throw Error('Fixture mismatch');const fixture={...base,chunks:[{start:0x1200,bytes:image}]},profile=read('../profiles/NEON_420A_CANDIDATE_01.json');const rows=[{"rpm":6000,"start":0,"cycles":5,"drain":6000},{"rpm":6000,"start":119,"cycles":5,"drain":6000},{"rpm":6000,"start":500,"cycles":5,"drain":6000},{"rpm":6600,"start":0,"cycles":5,"drain":6000},{"rpm":6600,"start":119,"cycles":5,"drain":6000},{"rpm":6600,"start":500,"cycles":5,"drain":6000},{"rpm":7000,"start":0,"cycles":5,"drain":6000},{"rpm":7000,"start":119,"cycles":5,"drain":6000},{"rpm":7000,"start":500,"cycles":5,"drain":6000},{"rpm":7500,"start":0,"cycles":5,"drain":6000},{"rpm":7500,"start":119,"cycles":5,"drain":6000},{"rpm":7500,"start":500,"cycles":5,"drain":6000},{"rpm":8000,"start":0,"cycles":5,"drain":6000},{"rpm":8000,"start":119,"cycles":5,"drain":6000},{"rpm":8000,"start":500,"cycles":5,"drain":6000}].flatMap(opt=>[0,1,2].map(captureDelay=>engineProbe(machine,fixture,profile,{...opt,captureDelay})));console.log(JSON.stringify({blob,assertions:auditChecks(machine,read('../profiles/FCC_BINARY_ISR_FIXTURE.json'),instructionCycles),rows},null,2));

}
