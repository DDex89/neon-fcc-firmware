// In-memory only; selected IRQ flag injection, not a continuous crank waveform.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice,pendingVector} from './probe_fcc_audited_timing.mjs';
const bytes=Array.from(fs.readFileSync(process.argv[2]));
if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite required');
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const o=p=>p-0x1200,hex=s=>s.split(/\s+/).map(x=>parseInt(x,16));
function put(b,p,old,next){old=hex(old);next=hex(next);if(old.length!==next.length||old.some((v,i)=>b[o(p)+i]!==v))throw Error('signature '+p.toString(16));b.splice(o(p),old.length,...next);}
const sum=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;
function patch(raw){let b=raw.slice();put(b,0x4d06,'25 27 97 b8 0e b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 09 a6 00 2a 0e','25 02 97 b8 0e 25 23 b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 07 2b 0e');put(b,0x4c44,'23','d9');put(b,0x4c65,'02','b8');b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-sum(b))&255;if(sum(b)!==0x33)throw Error('checksum');return b;}

function run(machine,irqDevice,pendingVector,base,candidate,{ptr,timer,open,af,vec,site,pressure}){
 const dev=irqDevice([],{timerOrder:"clearWins",wordBus:true});const c=machine({...base,chunks:[{start:0x1200,bytes:candidate}]},{...dev});let m=c.m;dev.init(m);dev.write(0x1024,1,m);m[0x465]=180;m[0x466]=1;m[0x33]=200;m[0xb9]=ptr;m[0xd+ptr]=42;m[0xaf]=af;m[0x65]=open;m[0x9a]=1;m[0x9b]=0x13;m[0xb8]=timer;m[0x4fe]=0x12;m[0x4ff]=0;m[0x1022]=vec===0xffee?4:vec===0xffe8?128:0;m[0x1010]=0;m[0x1011]=16;m[0x1014]=0;m[0x1015]=16;m[0x478]=0;c.start(0x4ca9,{cc:0,sp:0x4fd,x:0x1234,y:0x400});
 let restored=null,active=null,err=null,stim=false,minSP=0x4ff,accepted=0,masked=0,entry=null,ret=null,phase4=false;
 const state=()=>{let s=c.state();return [s.a,s.b,s.x,s.y,s.cc,s.sp,s.pc].join()};
 for(let i=0;i<20000;i++){let s=c.state(),p=s.pc;minSP=Math.min(minSP,s.sp);if(active&&s.pc===active.pc&&s.sp===active.sp){restored=state()===active.state;ret=c.clock();active=null}
 if(p===0x1200)break;
 if(active&&p===0x88b2)phase4=true;
 if(!active&&p===site&&!stim){stim=true;if(pressure==="invalid")m[0x466]=0;else if(pressure==="boost")m[0x465]=220;if(vec){m[0x1023]|=vec===0xffee?4:128;if(s.cc&16)masked++}}
 if(!active&&stim&&vec&&!accepted){let actual=pendingVector(m,s.cc);if(actual!==null){if(actual!==vec){err="unexpected "+actual;break}active={pc:p,sp:s.sp,state:state()};entry={p,cycle:c.clock()};dev.begin(s.cc);if(!c.enterInterrupt(vec)){err="rejected";break}accepted++;continue}}
 try{dev.begin(s.cc);c.tick()}catch(e){err=String(e);break}
 }
 return {ptr,timer,open,af,vec,site,pressure,restored,stim,err,accepted,masked,entry,ret,returned:c.state().pc===0x1200,abi:state(),cell:m[0xd+ptr],ba:m[0xba],b8:m[0xb8],afout:m[0xaf],flags:m[0x466],minSP,cycles:c.clock(),phase4};
}
function matrix(machine,irqDevice,pendingVector,base,candidate){
 const issues=[],stats={cases:0,assertions:0,acceptedOC1:0,acceptedTIC1:0,masked:0,pressureRejected:0,lateBelow:0,afterWrite:0,clearedRemainder:0,phase4:0,minSP:0x4ff,sites:{},irqCycles:{}};
 const check=(ok,msg)=>{stats.assertions++;if(!ok)issues.push(msg)};
 for(let ptr=0;ptr<14;ptr++)for(let open of [0,128])for(let af of [1,255])for(let timer of [open?8:7,open?9:8,open?10:9])for(let site of [0x4d06,0x4d0b,0x4d30])for(let pressure of [null,"invalid","boost"]){
 let o={ptr,timer,open,af,site,pressure},ref=run(machine,irqDevice,pendingVector,base,candidate,{...o,vec:null});for(let vec of [null,0xffe8,0xffee]){
 let r=vec?run(machine,irqDevice,pendingVector,base,candidate,{...o,vec}):ref;stats.cases++;stats.minSP=Math.min(stats.minSP,r.minSP);check(r.returned&&!r.err&&r.stim&&r.abi.split(",")[5]==="1279"&&!(Number(r.abi.split(",")[4])&16),{type:"return",r});
 if(vec){check(r.accepted===1&&r.restored,{type:"IRQ",r});check(["abi","cell","ba","b8","afout","flags"].every(k=>r[k]===ref[k]),{type:"difference",r,ref});stats[vec===0xffe8?"acceptedOC1":"acceptedTIC1"]+=r.accepted;stats.masked+=r.masked;stats.phase4+=+r.phase4;if(r.entry&&r.ret!==null){let k=vec.toString(16),d=r.ret-r.entry.cycle;stats.irqCycles[k]??=[d,d];stats.irqCycles[k]=[Math.min(stats.irqCycles[k][0],d),Math.max(stats.irqCycles[k][1],d)];stats.sites[r.entry.p.toString(16)]=(stats.sites[r.entry.p.toString(16)]??0)+1}}
 if(!vec){let th=open?9:8,eligible=timer>=th,late=site===0x4d30,reject=eligible&&pressure!==null&&!late,expected=eligible&&!reject?42+(af===1?1:-1):42,et=reject?0:eligible?timer-th:timer,ef=pressure==="invalid"?0:pressure==="boost"&&reject?161:1;check(r.cell===expected&&r.ba===expected&&r.b8===et&&r.flags===ef,{type:"oracle",r,expected,et,ef});if(reject){stats.pressureRejected++;if(timer>th)stats.clearedRemainder++}if(pressure&&!eligible)stats.lateBelow++;if(pressure&&eligible&&late)stats.afterWrite++}
 }
 }
 return {stats,issues};
}
const result=matrix(machine,irqDevice,pendingVector,base,patch(bytes));console.log(JSON.stringify({stats:result.stats,issues:result.issues.slice(0,20),issueCount:result.issues.length},null,2));if(result.issues.length||result.stats.cases!==4536||result.stats.acceptedOC1!==1512||result.stats.acceptedTIC1!==1512)process.exitCode=2;
