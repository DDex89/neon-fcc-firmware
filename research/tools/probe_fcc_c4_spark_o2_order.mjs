// Research only: contiguous Main spark-to-force-open segment with selected TIC1 injection.
// Next spark call is explicit, not a continuous full next Main pass.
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


function run(machine,irqDevice,pendingVector,base,candidate,{mode,af,ais,irq=false}){
 const dev=irqDevice([],{timerOrder:"clearWins",wordBus:true}),c=machine({...base,chunks:[{start:0x1200,bytes:candidate}]},dev),q=c.m;dev.init(q);dev.write(0x1024,1,q);
 q[0x465]=mode==="boost"?220:mode==="held"?198:180;q[0x466]=mode==="invalid"?0:mode==="held"?0xa1:1;q[0x33]=200;q[0x8b]=q[0x465];q[0x65]=0x10;q[0xaf]=af;q[0xa]=ais;q[0x90]=180;q[0x71]=0;q[0x97]=26;q[0x58]=mode==="mapfault"?0x80:mode==="tpsfault"?0x20:0;q[0x4fe]=0x12;q[0x4ff]=0;
 if(irq){q[0x1022]=4;q[0x1014]=3;q[0x1015]=232;q[0x1010]=4;q[0x1011]=176;q[0x74]=0x80;q[0x75]=0x63;q[0x5a]=8;q[0x449]=7;q[0x1026]=0x40;q[0x18f]=10;q[0x190]=20;q[0x400]=0x10;}
 c.start(0x9333,{sp:0x4fd,cc:0,x:0x1000});let seen=[],err=null,ad=null,after=null,second=null,accepted=0,active=null,restored=null,irqRead=null,irqSchedule=null,minSP=0x4ff,stage=0,stamp=null;
 const state=()=>{let s=c.state();return [s.a,s.b,s.x,s.y,s.cc,s.sp,s.pc].join()};
 for(let i=0;i<100000;i++){let s=c.state(),p=s.pc;minSP=Math.min(minSP,s.sp);if(active&&p===active.p&&s.sp===active.sp){restored=state()===active.state;active=null}
 if(stage===0&&p===0x933f&&!active){after={advance:q[0xc8],increment:q[0x18d],af:q[0xaf],f65:q[0x65],f66:q[0x66],flags:q[0x466],sp:s.sp,cycle:c.clock()};stage=1;
 q[0x4fe]=0x12;q[0x4ff]=0;c.start(0xa74b,{sp:0x4fd,cc:s.cc,x:s.x,y:s.y});continue}
 if(stage===1&&p===0x1200){second={advance:q[0xc8],increment:q[0x18d],af:q[0xaf],f65:q[0x65],sp:s.sp};break}
 if(stage===0&&p===0x9336&&!active&&!stamp){stamp={advance:q[0xc8],increment:q[0x18d],af:q[0xaf],cycle:c.clock()};if(irq){q[0x1023]|=4;const vec=pendingVector(q,s.cc);if(vec!==0xffee){err="pending "+vec;break}active={p,sp:s.sp,state:state()};dev.begin(s.cc);if(!c.enterInterrupt(vec)){err="IRQ rejected";break}accepted++;continue}}
 if(active&&p===0x7b64)irqRead={p,advance:q[0xc8],a:s.a};
 if(active&&p===0x7b7a)irqSchedule={p,advance:q[0xc8],temp5:q[0xf9],cycle:c.clock()};
 if(stage===0&&[0xa74b,0xa833,0xa857,0xab90,0x48e7,0xdf53,0x4972].includes(p)){seen.push(p.toString(16));if(p===0xab90)ad=s.b}
 try{dev.begin(s.cc);c.tick()}catch(e){err=String(e);break}
 }
 return {mode,af,ais,irq,err,ad,stamp,after,second,accepted,restored,irqRead,irqSchedule,seen,minSP,pc:c.state().pc.toString(16)};
}
function matrix(machine,irqDevice,pendingVector,base,candidate){
const stats={cases:0,checks:0,irq:0,stale:0,staleAtSchedule:0,secondCleared:0,range:{},minSP:1279,windowNoIRQ:[Infinity,0]},issues=[];const ck=(v,k,r)=>{stats.checks++;if(!v)issues.push({k,r})};
for(let mode of ["invalid","boost","held","mapfault","tpsfault"])for(let ais of [0,8])for(let irq of [false,true]){
let key=mode+":"+ais+":"+irq,ref=null;
for(let af of [0,1,5,15,25,26,127,128,230,231,241,251,255]){
let r=run(machine,irqDevice,pendingVector,base,candidate,{mode,af,ais,irq});if(af===0)ref=r;stats.cases++;stats.minSP=Math.min(stats.minSP,r.minSP);
ck(!r.err&&r.pc==="1200"&&r.stamp&&r.after&&r.second,"end",r);
if(!r.stamp||!r.after||!r.second||!ref?.stamp)continue;
let val=r.stamp.increment<128?r.stamp.increment:r.stamp.increment-256,baseAdvance=ref.stamp.advance,expected=(baseAdvance+val)&255;
ck(r.stamp.advance===expected&&r.ad===expected,"published",r);
ck(r.after.af===0&&!(r.after.f65&16)&&(r.after.f66&0x14)===0x14&&r.after.advance===r.stamp.advance&&r.after.increment===r.stamp.increment&&r.seen.includes("df53"),"force open",r);
ck(r.second.increment===0&&r.second.af===0&&r.second.advance===ref.second.advance&&r.second.sp===1279,"next spark",r);
ck((af<=25||af>=231)||val===0,"outside range",r);
if(irq){ck(r.accepted===1&&r.restored===true&&r.irqSchedule?.temp5===r.stamp.advance,"IRQ consumer",r);stats.irq+=r.accepted;stats.staleAtSchedule+=+(val!==0)}else{let w=r.after.cycle-r.stamp.cycle;stats.windowNoIRQ=[Math.min(stats.windowNoIRQ[0],w),Math.max(stats.windowNoIRQ[1],w)]}
stats.stale+=+(val!==0);stats.secondCleared+=+(r.second.increment===0);let rr=stats.range[ais]??=[Infinity,-Infinity];rr[0]=Math.min(rr[0],val);rr[1]=Math.max(rr[1],val)
}}
return {stats,issueCount:issues.length,issues:issues.slice(0,5)}
}
const result=matrix(machine,irqDevice,pendingVector,base,patch(bytes));console.log(JSON.stringify(result,null,2));if(result.issueCount||result.stats.cases!==260||result.stats.irq!==130)process.exitCode=2;
