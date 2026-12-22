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
export function pendingVector(m,cc){
 if(cc&16)return null;
 const f=m[0x1022]&m[0x1023],g=m[0x1024]&m[0x1025],ready=[g&64,f&4,f&2,f&1,f&128,f&64,f&32,f&16,f&8,g&128,g&32,g&16];
 const promoted=select[m[0x103c]&15],ix=vectors.indexOf(promoted);
 if(ix>=0&&ready[ix])return promoted;return vectors.find((v,i)=>ready[i])??null;
}
export function irqDevice(events=[]){
 const base=timedPeripheral();let cc=16,w=[],idx=0,rtNext=8192,forced=0;const stats={captures:{},lost:{},compares:{},edges:0,force:0};
 const rw=(m,p)=>m[p]*256+m[p+1],ww=(m,p,v)=>{m[p]=v>>8;m[p+1]=v&255;};
 const add=(o,k)=>o[k]=(o[k]??0)+1;
 function pinAction(m,ch){let v=m[0x1000];if(ch===1){const mask=m[0x100c]&248;v=(v&~mask)|(m[0x100d]&mask);}else{const bit=1<<(8-ch),mode=m[0x1020]>>(2*(5-ch))&3;if(mode===1)v^=bit;else if(mode===2)v&=~bit;else if(mode===3)v|=bit;}m[0x1000]=v;}
 function edge(m,e,t){stats.edges++;const bit=e.ch===7?128:1<<(3-e.ch),old=!!(m[0x1000]&bit);if(e.ch===7&&m[0x1026]&128)return;m[0x1000]=e.high?m[0x1000]|bit:m[0x1000]&~bit;if(old===e.high)return;
 if(e.ch===7){if(e.high!==!!(m[0x1026]&16))return;if(m[0x1025]&16)add(stats.lost,"PAI");m[0x1025]|=16;add(stats.captures,"PAI");if((m[0x1026]&0x60)===0x40){m[0x1027]=(m[0x1027]+1)&255;if(!m[0x1027])m[0x1025]|=32;}return;}
 const mode=m[0x1021]>>(2*(3-e.ch))&3;if(!(mode&(e.high?1:2)))return;const mask=1<<(3-e.ch),k="IC"+e.ch;if(m[0x1023]&mask)add(stats.lost,k);m[0x1023]|=mask;ww(m,0x1010+2*(e.ch-1),t);add(stats.captures,k);
 }
 return {...base,irqStats:stats,begin(c){cc=c;},init(m){m.fill(255,0x1016,0x1020);m[0x103c]=0x26;},read(p,m){if(p===0x100b)return 0;return base.read(p,m);},write(p,v,m){if(p>=0x100b&&p<=0x1027||p===0x103c||p===0x1000){if(p===0x1024)return base.write(p,v,m);w.push([p,v]);return true;}return base.write(p,v,m);},afterCycles(m,end,cost,ev){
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
export function probe(machine,fixture,events=[],limit=16){const dev=irqDevice(events),cpu=machine(fixture,{...dev,undefinedDivision(e){if(e.loc===0x6175&&e.op===3&&e.divisor>0&&e.dividend>=e.divisor)return 0;}});dev.init(cpu.m);cpu.m[3]=cpu.m[4]=255;cpu.start(cpu.rw(0xfffe),{cc:0xd0});let passes=0,boot=null,error=null,stack=[],entries={},returns={},maxDepth=0,isrCycles=0,last=null;const durations={},loopCycles=[];let previous=null;
 for(let i=0;i<400000;i++){let s=cpu.state();last=s.pc;if(s.pc===0x9280&&!stack.length){if(!boot)boot=cpu.clock();else{loopCycles.push(cpu.clock()-previous);if(++passes===limit)break;}previous=cpu.clock();}
 const vec=pendingVector(cpu.m,s.cc);dev.begin(s.cc);try{if(vec!==null){const before=cpu.clock();if(!cpu.enterInterrupt(vec))throw Error("masked IRQ");stack.push({vec,state:s,start:before});entries[vec]=(entries[vec]??0)+1;maxDepth=Math.max(maxDepth,stack.length);continue;}cpu.tick();if(stack.length&&cpu.rb(s.pc)===0x3b){const frame=stack.pop(),q=cpu.state();for(const k of ["a","b","x","y","cc","sp","pc"])if(q[k]!==frame.state[k])throw Error("RTI "+k);returns[frame.vec]=(returns[frame.vec]??0)+1;const dur=cpu.clock()-frame.start,stat=durations[frame.vec]??={min:Infinity,max:0,total:0};stat.min=Math.min(stat.min,dur);stat.max=Math.max(stat.max,dur);stat.total+=dur;if(!stack.length)isrCycles+=dur;}}catch(e){error=String(e);break;}}
 return {passes,boot,error:error??(passes===limit?null:"budget"),last,state:cpu.state(),clock:cpu.clock(),entries,returns,maxDepth,isrCycles,durations,loopCycles,irqStats:dev.irqStats,flags:[cpu.m[0x1023],cpu.m[0x1025]],masks:[cpu.m[0x1022],cpu.m[0x1024]],hprio:cpu.m[0x103c],adcConversions:dev.conversions.length,adcEarly:dev.early.length,adcAborts:dev.aborts.length};}
export function irqChecks(){
 let n=0;const ck=(v,msg)=>{if(!v)throw Error(msg);n++;};const m=new Uint8Array(65536);
 // All subsets of timer requests with all 16 HPRIO selections, global mask, and local masks.
 for(let bits=0;bits<4096;bits++){m[0x1022]=255;m[0x1024]=240;m[0x1023]=((bits>>1)&7)*0+((bits&2)?4:0)+((bits&4)?2:0)+((bits&8)?1:0)+((bits>>4&31)*0);for(let j=0;j<5;j++)if(bits&(16<<j))m[0x1023]|=128>>j;m[0x1025]=(bits&1?64:0)|(bits&512?128:0)|(bits&1024?32:0)|(bits&2048?16:0);
 for(let p=0;p<16;p++){m[0x103c]=p;let expected=null;const promote=vectors.indexOf(select[p]);if(promote>=0&&(bits&(1<<promote)))expected=select[p];else for(let j=0;j<12;j++)if(bits&(1<<j)){expected=vectors[j];break;}ck(pendingVector(m,0)===expected,"priority");ck(pendingVector(m,16)===null,"global mask");}m[0x1022]=m[0x1024]=0;ck(pendingVector(m,0)===null,"local mask");}
 const q=new Uint8Array(65536),dev=irqDevice([{cycle:10,ch:1,high:true},{cycle:12,ch:1,high:false},{cycle:15,ch:3,high:true},{cycle:17,ch:7,high:true},{cycle:18,ch:7,high:false}]);dev.init(q);q[0x1021]=0x31;q[0x1026]=0x40;q[0x101a]=0;q[0x101b]=20;q[0x1020]=0x30;let e=0;const advance=k=>dev.afterCycles(q,e+=k,k,{kind:"irq"});advance(20);ck((q[0x1023]&0x25)===0x25,"capture compare flags");ck(q[0x1011]===12&&q[0x1015]===15,"capture times");ck(dev.irqStats.lost.IC1===1,"overwritten pending capture");ck((q[0x1025]&16)!==0&&q[0x1027]===1,"PAI falling");ck((q[0x1000]&32)!==0,"OC3 pin");dev.write(0x1023,4,q);advance(1);ck((q[0x1023]&0x25)===0x21,"W1C selective");dev.begin(0);dev.write(0x103c,2,q);advance(1);ck(q[0x103c]===0x26,"HPRIO locked");dev.begin(16);dev.write(0x103c,2,q);advance(1);ck(q[0x103c]===2,"HPRIO write");dev.write(0x100b,32,q);advance(1);advance(1);ck(dev.irqStats.force===1,"force compare");
 return n;
}

const image=fs.readFileSync(process.argv[2]);const blob=crypto.createHash('sha1').update('blob '+image.length+'\0').update(image).digest('hex');if(blob!=='992d67d6f33a66fef6a0727c5088f18ee46cb94a')throw Error('Unexpected image');const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));for(const ch of base.chunks)for(let i=0;i<ch.bytes.length;i++)if(image[ch.start-0x1200+i]!==ch.bytes[i])throw Error('Fixture mismatch');const fixture={...base,chunks:[{start:0x1200,bytes:image}]};const result={blob,irqAssertions:irqChecks(),idle:probe(machine,fixture),edges:probe(machine,fixture,[{"cycle":80000,"ch":3,"high":true},{"cycle":80040,"ch":3,"high":false},{"cycle":80100,"ch":7,"high":true},{"cycle":80200,"ch":7,"high":false}])};console.log(JSON.stringify(result,null,2));if(result.idle.error||result.edges.error)process.exitCode=2;
