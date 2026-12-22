// Extend selected heater-state test through actual RAM save and normal reset.
// Same compressed counter and synthetic ADC/ACK model. No accepted IRQs or COP expiry.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
function heaterRetained(machine,irqDevice,base,bytes,{channels,mode,pending}){
 let keyOff=true,saved=null,boot=null,init=[],afterTest=null,cpu,events=[],stages=[],samples=[],state3=0,seed=false,lastState=-1,step=0,exit=null,error=null;
 const dev=irqDevice([],{timerOrder:"clearWins"});
 cpu=machine({...base,chunks:[{start:0x1200,bytes}]},{...dev,read(p,m){
  dev.read(p,m);
  if(p===0x400)return (m[p]&~64)|(keyOff?64:0);
  if(p===0x1032&&!(m[0x1030]&4))return 200;
  if((p===0x1033&&!(m[0x1030]&4))||(p===0x1032&&(m[0x1030]&4))){
   let state=m[0x109]&15,load=!!(m[0xee]&8),v=40;
   if(load){v=state===3?(state3===1?(mode==="baseline-reject"?118:50):mode==="heat-timeout"?50:90):state===4?100:state===5?(mode==='cool-timeout'?100:80):50;}
   return v;
  }
 }});
 const m=cpu.m;dev.init(m);dev.write(0x1024,1,m);m[0x113]=channels&1?(0x80|(pending?0x10:0)):0;m[0x114]=channels&2?(0x80|(pending?0x10:0)):0;m[0x8c]=255;m[0x38]=255;m[0xb5]=1;m[0x1022]=255;
 m[0x4fe]=3;m[0x4ff]=0;cpu.start(0xfb30,{sp:0x4fd,cc:0xd0});
 for(;step<4200000;step++){
  let s=cpu.state(),p=s.pc,st=m[0x109]&15;
  if(p===0x9526)m[0xf0]|=1;if(p===0x9831)m[0xf0]|=8;if(p===0x9878)m[0xf0]&=~8;
  if(p===0x9543){let before=cpu.rw(0x10a);if(st===2&&before===0&&!seed){m[0x10a]=0;m[0x10b]=50;seed=true;}
   else if(st>=3&&st<=5){let target=(before|15);if(st===3&&mode==="heat-timeout"&&state3>=2)target=2207;
    if(target>before){m[0x10a]=target>>8;m[0x10b]=target&255;}}
   stages.push({st,before,seeded:cpu.rw(0x10a),cycle:cpu.clock()});}
  if(p===0x97d9){if(st===3)state3++;samples.push({st,count:cpu.rw(0x10a),cycle:cpu.clock()});}
  if(st!==lastState){events.push({st,flags:m[0x109],cycle:cpu.clock()});lastState=st;}
  if(p===0x97d2){afterTest=[m[0x113],m[0x114]];exit={pc:p,flags:m[0x109],status:[m[0x113],m[0x114]],count:cpu.rw(0x10a),cool:m[0x108],baseline:[m[0x102],m[0x103]],temp:[m[0xf4],m[0xf5],m[0xf6],m[0xf7]],i:!!(s.cc&16)};keyOff=false;}
  if(p===0xfbb6&&!saved){saved={status:[m[0x113],m[0x114]],sum:cpu.rw(3),independent:[...m.slice(5,0x37),...m.slice(0x100,0x14e)].reduce((a,b)=>a+b,0),faults:[...m.slice(0x135,0x149)]};keyOff=false;} if(p===0xe8ea)init.push([m[0x113],m[0x114]]);if(p===0x9280){boot={status:[m[0x113],m[0x114]],sp:s.sp,i:!!(s.cc&16),faults:[...m.slice(0x135,0x149)]};break;} if(p===0x300){exit={pc:p,flags:m[0x109],status:[m[0x113],m[0x114]]};break;}
  try{dev.begin(s.cc);cpu.tick()}catch(e){error=String(e);break;}
 }
 return {channels,mode,pending,afterTest,saved,boot,init,step,exit,error,pc:cpu.state().pc.toString(16),events,samples,stages,conversions:dev.conversions.length,early:dev.early.length,aborts:dev.aborts.length};
}

const bytes=Array.from(fs.readFileSync(process.argv[2]));if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite image required');
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const rows=[];for(let channels of [1,2,3])for(let pending of [false,true])for(let mode of ['pass','cool-timeout','baseline-reject','heat-timeout'])rows.push(heaterRetained(machine,irqDevice,base,bytes,{channels,mode,pending}));
for(const r of rows){
 const exp=Array.from({length:2},(_,k)=>r.channels&(1<<k)?0x80+(r.pending?16:0)+(r.mode==='pass'?64:r.mode==='cool-timeout'?72+(r.pending?1:0):0):0);
 if(r.error||!r.boot||!r.saved||r.boot.sp!==0x4ff||r.boot.i||r.saved.sum!==r.saved.independent||r.saved.status.join()!==exp.join()||r.boot.status.join()!==exp.map(v=>v|128).join()||r.init.length!==1||r.init[0].join()!==exp.join()||r.saved.faults.some(Boolean)||r.boot.faults.some(Boolean)||r.early||r.aborts)throw Error(JSON.stringify(r));
}
console.log(JSON.stringify(rows,null,2));
