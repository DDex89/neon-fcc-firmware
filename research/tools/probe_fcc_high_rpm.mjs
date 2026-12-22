import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
function timedPeripheral(){
 let clock=0,tcnt=0,phase=0,div=1,locked=false,requested=null,pending=null,adcStart=null,wraps=0;
 const histogram={},conversions=[],early=[],aborts=[],prescale=[],writes=[];
 const low=[81,147,112,56],high=[[32,70,97,123],[45,89,133,177],[61,79,101,127],[17,39,63,95]];
 return {histogram,conversions,early,aborts,prescale,writes,stats:()=>({clock,tcnt,div,phase,wraps}),read(p,m){
  if(p>=0x1031&&p<=0x1034&&pending&&p-0x1031>=pending.done&&early.length<100)early.push({clock,p,done:pending.done,control:pending.control,age:clock-pending.start});
 },write(p,v,m){
  if(p===0x1024){requested=v;return true;}
  if(p===0x1030){if(v&~0x17)throw Error("unmodeled ADCTL "+v.toString(16));const mux=m[0x400]&3,channels=[...low,...high[mux]];adcStart={control:v,mux,values:v&16?channels.slice(v&4,(v&4)+4):Array(4).fill(channels[v&7])};m[p]=v;return true;}
  return false;
 },afterCycles(m,end,cost,ev){
  if(end!==clock+cost)throw Error("noncontiguous clock");clock=end;
  if(ev.kind==="instruction"){const k=(ev.page?ev.page.toString(16)+":":"")+ev.op.toString(16);const row=histogram[k]??={count:0,cycles:0};row.count++;row.cycles+=cost;}
  phase+=cost;const inc=Math.floor(phase/div);phase%=div;
  if(tcnt+inc>65535){wraps+=Math.floor((tcnt+inc)/65536);m[0x1025]|=128;}tcnt=(tcnt+inc)&65535;m[0x100e]=tcnt>>8;m[0x100f]=tcnt&255;
  if(requested!==null){const old=div;if(!locked&&clock<=64){div=[1,4,8,16][requested&3];locked=true;phase=0;prescale.push({clock,old,div});}m[0x1024]=(requested&252)|[1,4,8,16].indexOf(div);requested=null;}
  if(pending){while(pending.done<4&&clock>=pending.start+32*(pending.done+1)){m[0x1031+pending.done]=pending.values[pending.done];pending.done++;}
   if(pending.done===4){m[0x1030]=pending.control|128;conversions.push({control:pending.control,mux:pending.mux,start:pending.start,finish:pending.start+128,observed:clock});pending=null;}}
  if(adcStart){if(pending)aborts.push({clock,control:pending.control,done:pending.done});pending={...adcStart,start:clock,done:0};m[0x1030]=adcStart.control;adcStart=null;}
 }};
}
// Timer-only maskable arbitration; external IRQ and serial sources deliberately absent.
const vectors=[0xfff0,0xffee,0xffec,0xffea,0xffe8,0xffe6,0xffe4,0xffe2,0xffe0,0xffde,0xffdc,0xffda];
const select=[0xffde,0xffdc,0xffda,0xffd8,0xffd6,0xfff2,0xfff2,0xfff0,0xffee,0xffec,0xffea,0xffe8,0xffe6,0xffe4,0xffe2,0xffe0];
function pendingVector(m,cc){
 if(cc&16)return null;
 const f=m[0x1022]&m[0x1023],g=m[0x1024]&m[0x1025],ready=[g&64,f&4,f&2,f&1,f&128,f&64,f&32,f&16,f&8,g&128,g&32,g&16];
 const promoted=select[m[0x103c]&15],ix=vectors.indexOf(promoted);
 if(ix>=0&&ready[ix])return promoted;return vectors.find((v,i)=>ready[i])??null;
}
function irqDevice(events=[]){
 const base=timedPeripheral();let cc=16,w=[],idx=0,rtNext=8192,forced=0;const stats={captures:{},lost:{},enabledOverwrites:{},compares:{},edges:0,force:0};const latestCapture={},overwriteLog=[];
 const rw=(m,p)=>m[p]*256+m[p+1],ww=(m,p,v)=>{m[p]=v>>8;m[p+1]=v&255;};
 const add=(o,k)=>o[k]=(o[k]??0)+1;
 function pinAction(m,ch){let v=m[0x1000];if(ch===1){const mask=m[0x100c]&248;v=(v&~mask)|(m[0x100d]&mask);}else{const bit=1<<(8-ch),mode=m[0x1020]>>(2*(5-ch))&3;if(mode===1)v^=bit;else if(mode===2)v&=~bit;else if(mode===3)v|=bit;}m[0x1000]=v;}
 function edge(m,e,t){stats.edges++;const bit=e.ch===7?128:1<<(3-e.ch),old=!!(m[0x1000]&bit);if(e.ch===7&&m[0x1026]&128)return;m[0x1000]=e.high?m[0x1000]|bit:m[0x1000]&~bit;if(old===e.high)return;
 if(e.ch===7){if(e.high!==!!(m[0x1026]&16))return;if(m[0x1025]&16){add(stats.lost,"PAI");if(m[0x1024]&16)add(stats.enabledOverwrites,"PAI");}latestCapture.PAI=e;m[0x1025]|=16;add(stats.captures,"PAI");if((m[0x1026]&0x60)===0x40){m[0x1027]=(m[0x1027]+1)&255;if(!m[0x1027])m[0x1025]|=32;}return;}
 const mode=m[0x1021]>>(2*(3-e.ch))&3;if(!(mode&(e.high?1:2)))return;const mask=1<<(3-e.ch),k="IC"+e.ch;if(m[0x1023]&mask){add(stats.lost,k);if(m[0x1022]&mask){add(stats.enabledOverwrites,k);overwriteLog.push({channel:k,event:e,prior:latestCapture[k],clock:base.stats().clock});}}latestCapture[k]=e;m[0x1023]|=mask;ww(m,0x1010+2*(e.ch-1),t);add(stats.captures,k);
 }
 return {...base,irqStats:stats,latestCapture,overwriteLog,begin(c){cc=c;},init(m){m.fill(255,0x1016,0x1020);m[0x103c]=0x26;},read(p,m){if(p===0x100b)return 0;return base.read(p,m);},write(p,v,m){if(p>=0x100b&&p<=0x1027||p===0x103c||p===0x1000){if(p===0x1024)return base.write(p,v,m);w.push([p,v]);return true;}return base.write(p,v,m);},afterCycles(m,end,cost,ev){
 const prev=base.stats(),inc=Math.floor((prev.phase+cost)/prev.div);
 // Advance on timer transitions, comparing pre-instruction register values.
 for(let k=1;k<=inc;k++){const t=(prev.tcnt+k)&65535;for(let ch=2;ch<=5;ch++){if(ch===5&&m[0x1026]&4)continue;if(rw(m,0x1016+2*(ch-1))===t){m[0x1023]|=1<<(8-ch);pinAction(m,ch);add(stats.compares,"OC"+ch);}}if(rw(m,0x1016)===t){m[0x1023]|=128;pinAction(m,1);add(stats.compares,"OC1");}
 if(forced){for(let ch=2;ch<=5;ch++)if(forced&(1<<(8-ch))&&!(ch===5&&m[0x1026]&4))pinAction(m,ch);if(forced&128)pinAction(m,1);forced=0;stats.force++;}}
 while(idx<events.length&&events[idx].cycle<=end){const e=events[idx++],delta=Math.max(0,e.cycle-prev.clock),t=(prev.tcnt+Math.floor((prev.phase+delta)/prev.div))&65535;edge(m,e,t);}
 while(rtNext<=end){m[0x1025]|=64;rtNext+=8192*(1<<(m[0x1026]&3));}
 base.afterCycles(m,end,cost,ev);
 for(const [p,v] of w){if(p===0x1023||p===0x1025)m[p]&=~v;else if(p===0x103c){if(cc&16)m[p]=v;}else if(p===0x100b)forced|=v&248;else if(p>=0x100e&&p<=0x1015){}else if(p===0x1000)m[p]=(m[p]&7)|(v&0x78)|((m[0x1026]&128)?v&128:m[p]&128);else m[p]=v;}w=[];
 }};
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
function engineProbe(machine,fixture,profile,opt){
 const wave=waveform(profile,opt),dev=irqDevice(wave.events),divisionEvents=[],cpu=machine(fixture,{...dev,undefinedDivision(e){if(e.loc===0x6175&&e.op===3&&e.divisor>0&&e.dividend>=e.divisor)return 0;if(e.loc===0x6169){divisionEvents.push(e);if(opt.saturation!==undefined&&e.op===3&&e.divisor>0&&e.dividend>=e.divisor)return opt.saturation;}}});
 dev.init(cpu.m);cpu.m[0x1000]=wave.initialPort;cpu.m[3]=cpu.m[4]=255;cpu.start(cpu.rw(0xfffe),{cc:0xd0});
 let entries={},returns={},stack=[],phases=[],main=0,error=null,last,maxDepth=0,isr=0,activeIsr=0,boot=null,prevMain=null,loopCycles=[],rpmSamples=[],latencies=[],syncDrops=0,lastSync=false,firstSync=null,executed=0;
 const trace=[],costs={},blocks=[],boundaryPhases=[];let blocked=null,previousLoss=0,windowState=null;const account=(a,b)=>Math.max(0,Math.min(b,wave.end)-Math.max(a,wave.begin));
 for(let i=0;i<2200000&&cpu.clock()<wave.end+(opt.drain??0);i++){
  const s=cpu.state(),now=cpu.clock();last=s.pc;executed=i+1;const owner=stack.at(-1)?.vec??0;if(now>=wave.end&&!windowState)windowState={clock:now,phaseCount:phases.length,activeVector:owner,phase:stack.at(-1)?.phase??null,flags:cpu.m[0x75],pendingIC1:!!(cpu.m[0x1023]&4)};if(now>=wave.begin&&now<wave.end){if((s.cc&16)&&!blocked)blocked={start:now,pc:s.pc,owner};if(!(s.cc&16)&&blocked){blocks.push({...blocked,end:now,duration:now-blocked.start});blocked=null;}}if(dev.overwriteLog.length>previousLoss){for(const l of dev.overwriteLog.slice(previousLoss))trace.push({...l,observed:now,pc:s.pc,cc:s.cc,owner,frame:stack.at(-1)?.time??null,phase:stack.at(-1)?.phase??null,blocked});previousLoss=dev.overwriteLog.length;}
  if(s.pc===0x9280&&!stack.length){main++;if(boot===null)boot=now;if(prevMain!==null&&prevMain>=wave.begin)loopCycles.push(now-prevMain);prevMain=now;if(now>=wave.begin)rpmSamples.push({cycle:now,raw:cpu.rw(0x7a)});}
  if(now>=wave.begin&&now<wave.end){const sync=(cpu.m[0x75]&0x60)===0x60;if(sync&&firstSync===null)firstSync=now;if(lastSync&&!sync)syncDrops++;lastSync=sync;}
  if(cpu.targets.includes(s.pc)){const f=[...stack].reverse().find(f=>f.vec===0xffee),capture=f?.capture;if(f)f.phase=cpu.targets.indexOf(s.pc);phases.push({clock:now,p:cpu.targets.indexOf(s.pc),expected:capture?.expected??null,reference:capture?.reference??null,engineCycle:capture?.i??null,angle:capture?.a??null,flags:cpu.m[0x75]});}
  const vec=pendingVector(cpu.m,s.cc);dev.begin(s.cc);try{
   if(vec!==null){const capture=vec===0xffee?dev.latestCapture.IC1:vec===0xffea?dev.latestCapture.IC3:vec===0xffda?dev.latestCapture.PAI:null;cpu.enterInterrupt(vec);stack.push({vec,s,time:now,capture});entries[vec]=(entries[vec]??0)+1;maxDepth=Math.max(maxDepth,stack.length);if(capture&&vec===0xffee)latencies.push(now-capture.cycle);continue;}
   cpu.tick();if(stack.length&&cpu.rb(s.pc)===0x3b){const f=stack.pop(),q=cpu.state();for(const k of ["a","b","x","y","cc","sp","pc"])if(q[k]!==f.s[k])throw Error("RTI "+k);returns[f.vec]=(returns[f.vec]??0)+1;const key=f.vec.toString(16)+(f.phase===undefined?'':':'+f.phase);if(f.time>=wave.begin&&cpu.clock()<=wave.end){const r=costs[key]??={count:0,total:0,max:0,min:Infinity};const duration=cpu.clock()-f.time;r.count++;r.total+=duration;r.max=Math.max(r.max,duration);r.min=Math.min(r.min,duration);}if(!stack.length){isr+=cpu.clock()-f.time;activeIsr+=account(f.time,cpu.clock());}}
  }catch(e){error=String(e);break;}
 }
 if(stack.length)activeIsr+=account(stack[0].time,cpu.clock());
 const steady=phases.filter(p=>p.engineCycle!==null&&p.engineCycle>=opt.cycles-2),wrong=steady.filter(p=>p.expected!==p.p||!p.reference).length;
 const elapsed=Math.max(0,Math.min(cpu.clock(),wave.end)-wave.begin);
 const inWindow=steady.filter(p=>p.clock<wave.end),wrongInWindow=inWindow.filter(p=>p.expected!==p.p||!p.reference).length;return {divisionEvents,trace,costs,blocks:blocks.sort((a,b)=>b.duration-a.duration).slice(0,10),windowState,inWindowDispatches:inWindow.length,wrongInWindow,opt,error:error??(cpu.clock()<wave.end?"budget":null),last,clock:cpu.clock(),end:wave.end,executed,boot,main,entries,returns,maxDepth,isr,activeIsr,activeIsrPct:elapsed?100*activeIsr/elapsed:null,firstSync,syncDrops,phaseCount:phases.length,steadyDispatches:steady.length,wrong,sequencePass:!error&&cpu.clock()>=wave.end&&steady.length===32&&!wrong,loopCycles,rpmSamples,latencies,phases,flags:[cpu.m[0x74],cpu.m[0x75],cpu.m[0x71]],rpmRaw:cpu.rw(0x7a),stats:dev.irqStats,adc:{conversions:dev.conversions.length,early:dev.early.length,aborts:dev.aborts.length}};
}
function engineMatrix(machine,fixture,profile){return [300,850,1500,3000,6000,8000].map(rpm=>engineProbe(machine,fixture,profile,{rpm,start:0,cycles:5}));}


const image=fs.readFileSync(process.argv[2]);const blob=crypto.createHash('sha1').update('blob '+image.length+'\0').update(image).digest('hex');if(blob!=='992d67d6f33a66fef6a0727c5088f18ee46cb94a')throw Error('Unexpected image');const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));const base=read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json');for(const ch of base.chunks)for(let i=0;i<ch.bytes.length;i++)if(image[ch.start-0x1200+i]!==ch.bytes[i])throw Error('Fixture mismatch');const fixture={...base,chunks:[{start:0x1200,bytes:image}]},profile=read('../profiles/NEON_420A_CANDIDATE_01.json');const rows=[{"rpm":6000,"start":0,"cycles":5,"drain":6000},{"rpm":6000,"start":119,"cycles":5,"drain":6000},{"rpm":6000,"start":500,"cycles":5,"drain":6000},{"rpm":6500,"start":0,"cycles":5,"drain":6000},{"rpm":6500,"start":119,"cycles":5,"drain":6000},{"rpm":6500,"start":500,"cycles":5,"drain":6000},{"rpm":6600,"start":0,"cycles":5,"drain":6000},{"rpm":6600,"start":119,"cycles":5,"drain":6000},{"rpm":6600,"start":500,"cycles":5,"drain":6000},{"rpm":7000,"start":0,"cycles":5,"drain":6000},{"rpm":7000,"start":119,"cycles":5,"drain":6000},{"rpm":7000,"start":500,"cycles":5,"drain":6000},{"rpm":7200,"start":0,"cycles":5,"drain":6000},{"rpm":7200,"start":119,"cycles":5,"drain":6000},{"rpm":7200,"start":500,"cycles":5,"drain":6000},{"rpm":7500,"start":0,"cycles":5,"drain":6000},{"rpm":7500,"start":119,"cycles":5,"drain":6000},{"rpm":7500,"start":500,"cycles":5,"drain":6000},{"rpm":8000,"start":0,"cycles":5,"drain":6000},{"rpm":8000,"start":119,"cycles":5,"drain":6000},{"rpm":8000,"start":500,"cycles":5,"drain":6000}].map(opt=>engineProbe(machine,fixture,profile,opt));const variants=[0,65535,42330].map(saturation=>engineProbe(machine,fixture,profile,{rpm:8000,start:0,cycles:5,drain:6000,saturation}));console.log(JSON.stringify({blob,rows,variants},null,2));
