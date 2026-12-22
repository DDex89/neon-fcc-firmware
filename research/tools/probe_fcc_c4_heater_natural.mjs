// Natural heater progression, exact composite only. No counter compression.
// Existing HC11 CPU/timer model; synthetic ADC and companion ACK.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice,pendingVector} from './probe_fcc_audited_timing.mjs';
export function natural(machine,irqDevice,pendingVector,base,bytes,{channels=3,accept=true,mode="pass",stepLimit=10000000}={}){
 let cpu,events=[],samples=[],state3=0,lastState=-1,step=0,exit=null,error=null,active=null,irq=0,changes=0,minSP=0x4ff,lastFeed=0,phase=0,feeds=0,maxGap=0,stageCount=0,previousCount=null,countJumps=[],firstStage=null,lastStage=null,compares=0;
 const dev=irqDevice([],{timerOrder:"clearWins",wordBus:true,timerTrace:e=>{if(e.ch===2&&e.kind==="compare")compares++}});
 cpu=machine({...base,chunks:[{start:0x1200,bytes}]},{...dev,read(p,m){dev.read(p,m);if(p===0x400)return m[p]|64;if(p===0x1032&&!(m[0x1030]&4))return 200;if((p===0x1033&&!(m[0x1030]&4))||(p===0x1032&&(m[0x1030]&4))){let state=m[0x109]&15,load=!!(m[0xee]&8),v=40;if(load)v=state===3?(state3===1?(mode==="baseline-reject"?118:50):90):state===4?100:state===5?80:50;return v}},write(p,v,m){if(p===0x103a){if(v===85)phase=1;else{if(v===170&&phase){maxGap=Math.max(maxGap,cpu.clock()-lastFeed);lastFeed=cpu.clock();feeds++}phase=0}}return dev.write(p,v,m)}});
 const m=cpu.m;dev.init(m);dev.write(0x1024,1,m);m[0x113]=channels&1?0x90:0;m[0x114]=channels&2?0x90:0;m[0x8c]=255;m[0x38]=255;m[0xb5]=1;m[0x1022]=255;m[0x4fe]=3;m[0x4ff]=0;cpu.start(0x947b,{sp:0x4fd,cc:0xd0});
 const inspect=()=>[...m.slice(0xf4,0xf9),m[0x10c],m[0x1030]&127,m[0x400]&3].join();
 for(;step<stepLimit;step++){let s=cpu.state(),p=s.pc,st=m[0x109]&15;minSP=Math.min(minSP,s.sp);
 if(active&&s.sp===active.s.sp&&p===active.s.pc){if(active.check&&(inspect()!==active.data||["a","b","x","y","cc"].some(k=>s[k]!==active.s[k])))changes++;active=null}
 if(!active){if(p===0x9526)m[0xf0]|=1;if(p===0x9831)m[0xf0]|=8;if(p===0x9878)m[0xf0]&=~8;
 if(p===0x9543){let c=cpu.rw(0x10a);stageCount++;firstStage??=cpu.clock();lastStage=cpu.clock();if(previousCount!==null&&c!==previousCount+1)countJumps.push([previousCount,c]);previousCount=c}
 if(p===0x97d9){if(st===3)state3++;samples.push({st,count:cpu.rw(0x10a),cycle:cpu.clock()})}if(st!==lastState){events.push({st,flags:m[0x109],cycle:cpu.clock()});lastState=st}
 if(p===0x97d2||p===0x300){exit={pc:p,flags:m[0x109],status:[m[0x113],m[0x114]],count:cpu.rw(0x10a),cool:m[0x108],i:!!(s.cc&16)};break}}
 let vec=accept?pendingVector(m,s.cc):null;if(vec!==null){if(active||vec!==0xffe8){error="unexpected IRQ "+vec.toString(16);break}active={s,data:inspect(),check:p>=0x97d9&&p<=0x9890};irq++;dev.begin(s.cc);cpu.enterInterrupt(vec);continue}try{dev.begin(s.cc);cpu.tick()}catch(e){error=String(e);break}}
 return {channels,accept,mode,step,exit,error,pc:cpu.state().pc.toString(16),cycles:cpu.clock(),events,samples,stageCount,previousCount,countJumps:countJumps.slice(0,10),firstStage,lastStage,compares,irq,changes,minSP,feeds,maxGap,tailGap:cpu.clock()-lastFeed,conversions:dev.conversions.length,early:dev.early.length,aborts:dev.aborts.length}
}
const bytes=Array.from(fs.readFileSync(process.argv[2]));
if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite image required');
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const r=natural(machine,irqDevice,pendingVector,base,bytes,{channels:3,accept:true});
console.log(JSON.stringify(r,null,2));
if(r.error||r.exit?.pc!==0x97d2||r.exit.status.join()!=='212,212'||r.exit.count!==96||r.exit.cool!==1||r.events.map(e=>e.st).join()!=='0,1,2,3,4,5'||r.samples.map(s=>s.count).join()!=='51,64,80,96'||r.countJumps.flat().join()!=='65535,0'||r.irq!==5040||r.cycles!==19614552||r.compares!==96||r.conversions!==16||r.early||r.aborts||r.changes||r.maxGap!==12048)process.exitCode=2;
