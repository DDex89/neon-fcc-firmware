// Research-only ROM overlay: E11E..E13F observed FF, NOT qualified code space.
// Conservative read-only latch policy; no deployable firmware output.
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
function run(machine,irqDevice,pendingVector,base,image,{mode,af,ais,raw=null,gate=0x10,hold=0,b7=0}){
 const d=irqDevice([],{timerOrder:"clearWins",wordBus:true}),c=machine({...base,chunks:[{start:0x1200,bytes:image}]},{...d,read(p,m){if(raw!==null&&p===0x1031)return raw;return d.read(p,m)}}),q=c.m;d.init(q);d.write(0x1024,1,q);
 let [map,flags,fault]=mode==="invalid"?[180,0,0]:mode==="boost"?[220,1,0]:mode==="held"?[198,0xa1,0]:mode==="release"?[196,0xa1,0]:mode==="equal"?[200,1,0]:mode==="equalheld"?[200,0xa1,0]:mode==="mapfault"?[180,1,0x80]:mode==="tpsfault"?[180,1,0x20]:mode==="bothfault"?[180,1,0xa0]:mode==="wide"?[300,1,0]:[180,1,0];
 q[0x464]=map>>8;q[0x465]=map&255;q[0x466]=flags;q[0x33]=200;q[0x8b]=Math.min(255,map);q[0x65]=gate;q[0x66]=hold;q[0xb7]=b7;q[0xaf]=af;q[0xa]=ais;q[0x90]=180;q[0x71]=0;q[0x97]=26;q[0x58]=fault;q[0x4fe]=0x12;q[0x4ff]=0;
 if(raw!==null){q[0x1022]=4;q[0x1014]=3;q[0x1015]=232;q[0x1010]=4;q[0x1011]=176;q[0x74]=0x80;q[0x75]=0x62;q[0x5a]=8;q[0x449]=7;q[0x1026]=0x40;q[0x18f]=10;q[0x190]=20;q[0x400]=0x10;q[0x82]=raw;q[0x7a]=26;}
 c.start(0x9333,{sp:0x4fd,cc:0,x:0x1000});let seen=[],err=null,accepted=0,active=null,restored=null,afterIrq=null,irqSites=[],stamp=null;
 const state=()=>{let s=c.state();return [s.a,s.b,s.x,s.y,s.cc,s.sp,s.pc].join()};
 for(let i=0;i<30000;i++){let s=c.state(),p=s.pc;if(active&&p===0x9333&&s.sp===active.sp){restored=state()===active.state;active=null;afterIrq={map:c.rw(0x464),flags:q[0x466],af:q[0xaf],f65:q[0x65],f66:q[0x66]}}
 if(p===0x9336&&!active){stamp={advance:q[0xc8],inc:q[0x18d],af:q[0xaf],flags:q[0x466],f65:q[0x65],f66:q[0x66],abi:state(),ram:Array.from(q.slice(0,0x4c4)),cycle:c.clock()};break}
 if(raw!==null&&p===0x9333&&!accepted){q[0x1023]|=4;const vec=pendingVector(q,s.cc);if(vec!==0xffee){err="pending "+vec;break}active={sp:s.sp,state:state()};d.begin(s.cc);if(!c.enterInterrupt(vec)){err="IRQ rejected";break}accepted++;continue}
 if(active&&[0x83e4,0x84f9,0x84f1,0xde90,0xdea1,0xded7,0xdeda,0xdeef,0x88b2].includes(p))irqSites.push(p.toString(16));
 if(!active&&[0xa833,0xa841,0xe11e,0xa857,0xa870,0xab90].includes(p))seen.push(p.toString(16));
 try{d.begin(s.cc);c.tick()}catch(e){err=String(e);break}}
 return {mode,af,ais,raw,err,accepted,restored,afterIrq,irqSites,seen,stamp};
}
function matrix(machine,irqDevice,pendingVector,base,original,trial){
let stats={cases:0,checks:0,valid:0,blocked:0,validABI:0,validRAM:0,nonzeroBlockedBefore:0,nativePairs:0,nativeAccepted:0,nativeAbove:0,nativeStale:0,nativeBlocked:0,stockGates:0,validExtraE:[Infinity,0],issues:0},issues=[],examples=[];function ck(v,k,r){stats.checks++;if(!v){stats.issues++;if(issues.length<5)issues.push({k,r:{mode:r.mode,af:r.af,ais:r.ais,raw:r.raw,err:r.err,stamp:r.stamp&&{...r.stamp,ram:undefined}}})}}
for(let mode of ["valid","equal","invalid","boost","held","release","equalheld","mapfault","tpsfault","bothfault","wide"])for(let ais of [0,8])for(let af=0;af<256;af++){
 let o={mode,ais,af},a=run(machine,irqDevice,pendingVector,base,original,o),r=run(machine,irqDevice,pendingVector,base,trial,o),allow=mode==="valid"||mode==="equal";stats.cases++;ck(!a.err&&!r.err&&a.stamp&&r.stamp,"return",r);if(!a.stamp||!r.stamp)continue;ck(r.stamp.flags===a.stamp.flags&&r.stamp.af===af&&r.stamp.f65===a.stamp.f65&&r.stamp.f66===a.stamp.f66,"read-only",r);if(allow){stats.valid++;ck(a.stamp.advance===r.stamp.advance&&a.stamp.inc===r.stamp.inc,"valid outputs",r);ck(a.stamp.abi===r.stamp.abi,"valid ABI",r);ck(a.stamp.ram.join()===r.stamp.ram.join(),"valid RAM",r);stats.validABI+=+(a.stamp.abi===r.stamp.abi);stats.validRAM+=+(a.stamp.ram.join()===r.stamp.ram.join());let dt=r.stamp.cycle-a.stamp.cycle;stats.validExtraE=[Math.min(stats.validExtraE[0],dt),Math.max(stats.validExtraE[1],dt)]}else{stats.blocked++;stats.nonzeroBlockedBefore+=a.stamp.inc!==0;ck(r.stamp.inc===0&&!r.seen.includes("a857"),"blocked",r)}
}
for(let raw of [0,32,64,100,128,160,192,224,255])for(let ais of [0,8])for(let af of [0,1,15,25,231,241,255]){
 let o={mode:"valid",raw,ais,af},a=run(machine,irqDevice,pendingVector,base,original,o),r=run(machine,irqDevice,pendingVector,base,trial,o);stats.nativePairs++;stats.nativeAccepted+=a.accepted+r.accepted;ck(!a.err&&!r.err&&a.stamp&&r.stamp&&a.restored&&r.restored,"native return",r);if(!a.stamp||!r.stamp)continue;ck(a.irqSites.includes("deda")&&r.irqSites.includes("deda")&&JSON.stringify(a.afterIrq)===JSON.stringify(r.afterIrq),"native predecessor",r);let above=a.afterIrq.map>200;if(above){stats.nativeAbove++;stats.nativeStale+=+(a.stamp.inc!==0);stats.nativeBlocked+=+(r.stamp.inc===0);ck(a.afterIrq.flags===0x21&&a.afterIrq.af===af&&(a.afterIrq.f65&16)!==0,"native stale state",r);ck(r.stamp.inc===0&&!r.seen.includes("a857"),"native block",r)}else ck(a.stamp.advance===r.stamp.advance&&a.stamp.inc===r.stamp.inc,"native vacuum",r);
 if(ais===8&&af===25)examples.push({raw,map:a.afterIrq.map,flags:a.afterIrq.flags,original:{advance:a.stamp.advance,inc:a.stamp.inc},trial:{advance:r.stamp.advance,inc:r.stamp.inc}});
}
for(let mode of ["valid","invalid","boost"])for(let ais of [0,8])for(let af of [1,25,231,255])for(let g of [{gate:0},{hold:0x40},{b7:1}]){
 let o={mode,ais,af,...g},a=run(machine,irqDevice,pendingVector,base,original,o),r=run(machine,irqDevice,pendingVector,base,trial,o);stats.stockGates++;ck(!a.err&&!r.err&&a.stamp&&r.stamp&&r.stamp.inc===0&&!r.seen.includes("e11e")&&r.stamp.abi===a.stamp.abi&&r.stamp.ram.join()===a.stamp.ram.join(),"stock gates",r)
}
return {stats,issues,examples}
}
const original=patch(bytes),trial=guardOverlay(original),result=matrix(machine,irqDevice,pendingVector,base,original,trial);console.log(JSON.stringify(result,null,2));if(result.stats.issues||result.stats.cases!==5632||result.stats.nativePairs!==126||result.stats.stockGates!==72)process.exitCode=2;
