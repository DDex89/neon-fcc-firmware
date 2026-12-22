// In-memory no-cave candidate; synthetic phase-3 predecessor and IRQ flag.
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


function phaseRun(machine,irqDevice,pendingVector,base,candidate,{ptr,timer,bc,open,af,site,prior=2,inject=true,pressure=null}){
 const dev=irqDevice([],{timerOrder:"clearWins",wordBus:true});const c=machine({...base,chunks:[{start:0x1200,bytes:candidate}]},{...dev});let m=c.m;dev.init(m);dev.write(0x1024,1,m);m[0x465]=180;m[0x466]=1;m[0x33]=200;m[0xb9]=ptr;m[0xd+ptr]=42;m[0xaf]=af;m[0x65]=open;m[0x9a]=1;m[0x9b]=0x13;m[0xb8]=timer;m[0xbc]=bc;m[0x4fe]=0x12;m[0x4ff]=0;m[0x1022]=4;m[0x1014]=3;m[0x1015]=232;m[0x1010]=4;m[0x1011]=176;m[0x74]=0x80;m[0x75]=0x60|prior;m[0x5a]=8;m[0x449]=7;m[0x1026]=0x40;m[0xc8]=0x3a;m[0x18f]=10;m[0x190]=20;m[0x90]=100;m[0x400]=0x10;c.start(0x4ca9,{cc:0,sp:0x4fd,x:0x1234,y:0x400});
 let active=null,err=null,stim=false,accepted=0,entry=null,restored=null,producer=[],minSP=0x4ff,ret=null;
 const state=()=>{let s=c.state();return [s.a,s.b,s.x,s.y,s.cc,s.sp,s.pc].join()};
 for(let i=0;i<20000;i++){let s=c.state(),p=s.pc;minSP=Math.min(minSP,s.sp);if(active&&s.pc===active.pc&&s.sp===active.sp){restored=state()===active.state;ret=c.clock();active=null}
 if(p===0x1200)break;
 if(active&&[0x83e4,0x88b2,0x88b8,0x88bb,0x88be].includes(p))producer.push({p:p.toString(16),b8:m[0xb8],bc:m[0xbc]});
 if(!active&&p===site&&!stim){stim=true;if(pressure==="invalid")m[0x466]=0;if(inject)m[0x1023]|=4}
 if(!active&&stim&&inject&&!accepted){let actual=pendingVector(m,s.cc);if(actual!==null){if(actual!==0xffee){err="unexpected "+actual;break}active={pc:p,sp:s.sp,state:state()};entry={p,cycle:c.clock()};dev.begin(s.cc);if(!c.enterInterrupt(actual)){err="rejected";break}accepted++;continue}}
 try{dev.begin(s.cc);c.tick()}catch(e){err=String(e);break}
 }
 return {ptr,timer,bc,open,af,site,prior,inject,pressure,restored,stim,err,accepted,entry,ret,returned:c.state().pc===0x1200,abi:state(),cell:m[0xd+ptr],ba:m[0xba],b8:m[0xb8],bcout:m[0xbc],afout:m[0xaf],flags:m[0x466],minSP,cycles:c.clock(),producer};
}
function matrix(machine,irqDevice,pendingVector,base,candidate){
 let stats={cases:0,checks:0,accepted:0,producer:0,masked:0,wrapBC:0,wrapB8:0,lateDiscard:0,minSP:0x4ff,irqCycles:[Infinity,0]},issues=[];
 const ck=(v,k,r)=>{stats.checks++;if(!v)issues.push({k,r})};
 for(let ptr of [0,2,5,13])for(let open of [0,128])for(let af of [1,255])for(let timer of [0,(open?9:8)-1,open?9:8,(open?9:8)+1,255])for(let bc of [0,254,255])for(let site of [0x4d03,0x4d06,0x4d0b,0x4d30])for(let pressure of [null,"invalid"]){
 // 4D03 is after timer read (SBA); 4D06 and 4D0B before arithmetic, 4D30 after write.
 let r=phaseRun(machine,irqDevice,pendingVector,base,candidate,{ptr,open,af,timer,bc,site,pressure});stats.cases++;stats.accepted+=r.accepted;stats.minSP=Math.min(stats.minSP,r.minSP);if(r.entry&&r.ret!==null){let d=r.ret-r.entry.cycle;stats.irqCycles=[Math.min(stats.irqCycles[0],d),Math.max(stats.irqCycles[1],d)]}
 let th=open?9:8,eligible=timer>=th,late=site===0x4d30,reject=eligible&&pressure&&!late,expectedCell=eligible&&!reject?42+(af===1?1:-1):42,rem=eligible?timer-th:timer,et=reject?0:(rem+1)&255;
 ck(r.returned&&!r.err&&r.stim&&r.restored&&r.accepted===1&&r.abi.split(",")[5]==="1279"&&!(Number(r.abi.split(",")[4])&16),"return",r);
 let inc=r.producer.find(x=>x.p==="88bb"),both=r.producer.find(x=>x.p==="88be");ck(inc?.b8===((rem+1)&255)&&both?.bc===((bc+1)&255),"producer",r);stats.producer+=!!both;stats.wrapBC+=bc===255;stats.wrapB8+=rem===255;
 ck(r.cell===expectedCell&&r.ba===expectedCell&&r.b8===et&&r.bcout===((bc+1)&255),"oracle",r);
 ck(r.entry?.p===(late?0x4d30:0x4d0b),"admission",r);stats.masked+=site===0x4d03||site===0x4d06;stats.lateDiscard+=!!reject;
 }
 return {stats,issues};
}
const result=matrix(machine,irqDevice,pendingVector,base,patch(bytes));console.log(JSON.stringify({stats:result.stats,issueCount:result.issues.length,issues:result.issues.slice(0,10)},null,2));if(result.issues.length||result.stats.cases!==1920||result.stats.producer!==1920)process.exitCode=2;
