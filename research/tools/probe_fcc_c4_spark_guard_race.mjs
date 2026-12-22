// Research only: reproduce race in unqualified Spark Guard.
// Actual phase3 then phase0 TIC1; seeded capture inputs, no physical waveform.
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



function guardOverlay(raw){
 let b=raw.slice(),p=0xe11e,code=[],branches=[];const e=(...x)=>code.push(...x),bad=(...op)=>{e(...op,0);branches.push(code.length-1)};
 e(0x96,0x58,0x85,0xa0);bad(0x26);e(0x7d,4,0x66);bad(0x2f);e(0x7d,4,0x64);bad(0x26);e(0xb6,4,0x65,0x91,0x33);bad(0x22);e(0x96,0xaf,0xb1,0xba,0x45,0x7e,0xa8,0x46);let dest=code.length;e(0x7e,0xa8,0x70);for(const i of branches)code[i]=dest-i-1;
 if(code.length!==34||!b.slice(p-0x1200,p-0x1200+code.length).every(x=>x===255))throw Error("scratch overlay");
 if(b.slice(0xa841-0x1200,0xa846-0x1200).join()!=="150,175,177,186,69")throw Error("hook");
 b.splice(p-0x1200,code.length,...code);b.splice(0xa841-0x1200,5,0x7e,0xe1,0x1e,1,1);
 const sum=x=>(x.slice(0,0xb600-0x1200).reduce((a,b)=>a+b,0)+x.slice(0xb800-0x1200).reduce((a,b)=>a+b,0))&255;
 b[0xff50-0x1200]=(b[0xff50-0x1200]+b[0xb805-0x1200]-sum(b))&255;if(sum(b)!==0x33)throw Error("sum");return b;
}

function run(machine,irqDevice,pendingVector,base,image,{af=25,ais=8,raw=100,site=0xe131}={}){
 const d=irqDevice([],{timerOrder:"clearWins",wordBus:true}),c=machine({...base,chunks:[{start:0x1200,bytes:image}]},{...d,read(p,m){if(p===0x1031)return raw;return d.read(p,m)}}),q=c.m;d.init(q);d.write(0x1024,1,q);
 q[0x464]=0;q[0x465]=180;q[0x466]=1;q[0x33]=200;q[0x8b]=180;q[0x65]=0x10;q[0xaf]=af;q[0xa]=ais;q[0x90]=180;q[0x71]=0;q[0x97]=26;q[0x4fe]=0x12;q[0x4ff]=0;
 q[0x1022]=4;q[0x1014]=3;q[0x1015]=232;q[0x1010]=4;q[0x1011]=176;q[0x74]=0x80;q[0x75]=0x62;q[0x5a]=8;q[0x449]=7;q[0x1026]=0x40;q[0x18f]=10;q[0x190]=20;q[0x400]=0x10;q[0x82]=raw;q[0x7a]=26;
 c.start(0x9333,{sp:0x4fd,cc:0,x:0x1000});let err=null,active=null,accepted=0,restores=[],afterIrq=null,stamp=null,schedule=null,done=false,sites=[],minSP=0x4ff;
 const state=()=>{let s=c.state();return [s.a,s.b,s.x,s.y,s.cc,s.sp,s.pc].join()};
 const inject=(s,p)=>{q[0x1023]|=4;const vec=pendingVector(q,s.cc);if(vec!==0xffee){err="pending "+vec;return false}active={p,sp:s.sp,state:state(),num:accepted+1};d.begin(s.cc);if(!c.enterInterrupt(vec)){err="IRQ rejected";return false}accepted++;return true};
 for(let i=0;i<50000;i++){let s=c.state(),p=s.pc;minSP=Math.min(minSP,s.sp);
 if(active&&p===active.p&&s.sp===active.sp){restores.push(state()===active.state);if(active.num===1)afterIrq={map:c.rw(0x464),flags:q[0x466],af:q[0xaf],f65:q[0x65],phase:q[0x75]};else done=true;active=null}
 if(active?.num===1&&[0x83e4,0xdeda,0x88b2].includes(p))sites.push(p.toString(16));
 if(active?.num===2&&p===0x7b7a)schedule={advance:q[0xc8],temp5:q[0xf9],inc:q[0x18d],flags:q[0x466],cycle:c.clock()};
 if(p===0x9336&&!active){if(!stamp){stamp={advance:q[0xc8],inc:q[0x18d],flags:q[0x466],map:c.rw(0x464),cycle:c.clock()};q[0x1014]=4;q[0x1015]=176;q[0x1010]=5;q[0x1011]=120;if(!inject(s,p))break;continue}if(done)break}
 if(!active&&p===site&&!accepted){if(!inject(s,p))break;continue}
 try{d.begin(s.cc);c.tick()}catch(e){err=String(e);break}}
 return {af,ais,raw,site,err,accepted,restores,afterIrq,stamp,schedule,sites,done,minSP,pc:c.state().pc.toString(16)};
}
function matrix(machine,irqDevice,pendingVector,base,trial){
 const sites=[0xa841,0xe11e,0xe120,0xe122,0xe124,0xe127,0xe129,0xe12c,0xe12e,0xe131,0xe133,0xe135,0xe137,0xe13a,0xa846,0xa848,0xa84b,0xa84d,0xa850,0xa857,0xa859,0xa85c,0xa85f,0xa861,0xa86c,0xa86e,0xa874,0xab90];
 let stats={conditions:0,checks:0,accepted:0,blocked:0,escaped:0,scheduled:0,positive:0,negative:0,minSP:1279,byRaw:{},issues:0},issues=[];
 const ck=(ok,k,r)=>{stats.checks++;if(!ok){stats.issues++;if(issues.length<5)issues.push({k,r})}};
 for(let site of sites)for(let raw of [100,128])for(let ais of [0,8])for(let af of [25,231]){
 let r=run(machine,irqDevice,pendingVector,base,trial,{site,raw,ais,af});stats.conditions++;stats.accepted+=r.accepted;stats.minSP=Math.min(stats.minSP,r.minSP);
 ck(!r.err&&r.done&&r.pc==="9336"&&r.accepted===2&&r.restores.every(Boolean)&&r.restores.length===2,"RTI",r);
 ck(r.afterIrq?.map===(raw===100?253:325)&&r.afterIrq?.flags===0x21&&r.afterIrq?.af===af&&(r.afterIrq?.f65&16)!==0&&r.sites.join()==="83e4,deda,88b2","producer",r);
 let escape=site>=0xe131&&site<=0xe13a||site===0xe12c&&raw===128||site===0xe12e&&raw===128||site>=0xa846&&site<=0xa874||site===0xab90;let v=escape?(af===25?-(ais?4:2):(ais?4:2)):0;
 ck(r.stamp?.inc===(v&255)&&r.stamp?.advance===(ais?16:20)+v,"publication",r);
 ck(r.schedule?.temp5===r.stamp?.advance&&r.schedule?.inc===r.stamp?.inc,"scheduler",r);
 stats.escaped+=+(r.stamp?.inc!==0);stats.blocked+=+(r.stamp?.inc===0);stats.scheduled+=+(r.schedule?.inc!==0);stats.positive+=+(v>0);stats.negative+=+(v<0);
 let a=stats.byRaw[raw]??={blocked:0,escaped:0};a[escape?"escaped":"blocked"]++;
 }
 return {stats,issues}
}
const result=matrix(machine,irqDevice,pendingVector,base,guardOverlay(patch(bytes)));console.log(JSON.stringify(result,null,2));if(result.stats.issues||result.stats.conditions!==224||result.stats.escaped!==160||result.stats.scheduled!==160)process.exitCode=2;
