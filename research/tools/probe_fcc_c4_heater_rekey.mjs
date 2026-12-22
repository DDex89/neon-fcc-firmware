// Selected qualified heater-shutdown rekey using existing HC11 CPU and timed device.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
function heaterProbe(machine,irqDevice,base,bytes,{ack,sample,channels}){
 let keyOff=true,events=[],checks=[],adcStart=0,compare=0,stages=[],cpu;
 const dev=irqDevice([],{timerOrder:"clearWins",timerTrace:e=>{if(e.ch===2&&e.kind==="compare")compare++;}});
 cpu=machine({...base,chunks:[{start:0x1200,bytes}]},{...dev,read(p,m){if(p===0x400)return (m[p]&~64)|(keyOff?64:0);return dev.read(p,m);}});
 const m=cpu.m;dev.init(m);dev.write(0x1024,1,m);m[0x113]=channels&1?128:0;m[0x114]=channels&2?128:0;m[0x8c]=255;m[0x38]=255;m[0xb5]=1;m[0x1022]=255;for(let j=0;j<13;j++)m[0xd+j]=0x70+j;
 m[0x4fe]=3;m[0x4ff]=0;cpu.start(0xfb30,{sp:0x4fd,cc:0xd0});
 let saved=null,boot=null,error=null,seeded=false,sampleDone=false,rekeyCycle=null;
 for(let step=0;step<380000;step++){
  const s=cpu.state(),p=s.pc;
  if(p===0x9512||p===0x981b||p===0x9862)events.push({pc:p.toString(16),y:s.y,cycle:cpu.clock()});
  // Explicit companion input stimulus, not physical Link transport.
  if(ack&&[0x9526,0x9831,0x9878].includes(p)){if(p===0x9526)m[0xf0]|=1;else if(p===0x9831)m[0xf0]|=8;else m[0xf0]&=~8;}
  if(p===0x9543){stages.push({cycle:cpu.clock(),state:m[0x109]&15,count:cpu.rw(0x10a)});if(sample&&stages.length===2&&!seeded){m[0x10a]=0;m[0x10b]=50;seeded=true;}}
  if(p===0x97d9)adcStart++;
  if(p===0x95ae)sampleDone=true;
  if(p===0x9779&&compare>0&&(!sample||sampleDone)&&keyOff){keyOff=false;rekeyCycle=cpu.clock();}
  if(p===0x97d2||p===0xfb8b||p===0xfbc9||p===0x8deb)checks.push({pc:p.toString(16),cycle:cpu.clock(),flags:[m[0x113],m[0x114]],state:m[0x109],count:cpu.rw(0x10a),i:!!(s.cc&16),mask:[m[0x1022],m[0x1024]]});
  if(p===0xfbb6&&!saved)saved={sum:cpu.rw(3),independent:[...m.slice(5,0x37),...m.slice(0x100,0x14e)].reduce((a,b)=>a+b,0),sp:s.sp,flags:[m[0x113],m[0x114]]};
  if(p===0x9280){boot={sp:s.sp,i:!!(s.cc&16),cells:[...m.slice(0xd,0x1a)]};break;}
  if(p===0x300){error="unexpected ordinary return";break;}
  try{dev.begin(s.cc);cpu.tick();}catch(e){error=String(e);break;}
 }
 return {ack,sample,channels,boot,error,pc:cpu.state().pc.toString(16),cycles:cpu.clock(),compare,stages,adcStart,sampleDone,rekeyCycle,saved,checks:checks.slice(0,8),attempts:Object.fromEntries(["9512","981b","9862"].map(k=>[k,events.filter(x=>x.pc===k).length])),conversions:dev.conversions.length,early:dev.early.length,aborts:dev.aborts.length,div:dev.stats().div};
}
const bytes=Array.from(fs.readFileSync(process.argv[2]));
if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite image required');
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const rows=[];for(const ack of [true,false])for(const sample of [false,true])rows.push(heaterProbe(machine,irqDevice,base,bytes,{ack,sample,channels:3}));
console.log(JSON.stringify(rows,null,2));
if(rows.some(r=>r.error||!r.boot||r.boot.sp!==0x4ff||r.boot.i||r.boot.cells.join()!==Array.from({length:13},(_,i)=>0x70+i).join()||r.saved?.sum!==r.saved?.independent||r.adcStart!==+r.sample||r.early||r.aborts||r.div!==4))process.exitCode=2;
