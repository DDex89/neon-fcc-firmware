// Research only: actual full Spark and private stack staging. No dual persistent publication.
// Test-only overlays occupy unqualified padding; no flashable image output.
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






function stackOverlay(raw){
 const b=raw.slice(),o=p=>p-0x1200;
 const add=(p,code,fill)=>{if(!b.slice(o(p),o(p)+code.length).every(x=>x===fill))throw Error("test filler "+p.toString(16));b.splice(o(p),code.length,...code)};
 const hook=(p,old,code)=>{if(b.slice(o(p),o(p)+old.length).join()!==old.join()||code.length!==old.length)throw Error("old "+p.toString(16));b.splice(o(p),old.length,...code)};
 add(0xe11e,[0x4f,0x36,0x36,0xbd,0xa7,0x4b,0x31,0x31,0x39],255);
 add(0xd167,[0x3c,0x30,0xa7,4,0x6c,5,0x38,0x97,0xf4,0x13,0x65,0x10,3,0x7e,0xa8,0x39,0x7e,0xa8,0x70],0);
 add(0xd190,[0x36,0x3c,0x30,0x6d,6,0x27,4,0xa6,5,0x20,2,0x96,0xf4,0x1b,0xa7,5,0x38,0x32,0xd7,0xc6,0xdb,0xf4,0x7e,0xab,0x6c],0);
 add(0xd206,[0xb6,2,0x0d,0x36,0x3c,0x30,0xab,5,0xa7,5,0x38,0x32,0x1b,0x7e,0xab,0x7f],0);
 hook(0xa833,[0x97,0xf4,0x13,0x65,0x10,0x37],[0x7e,0xd1,0x67,1,1,1]);hook(0xab68,[0xd7,0xc6,0xdb,0xf4],[0x7e,0xd1,0x90,1]);hook(0xab7b,[0xb6,2,0x0d],[0x7e,0xd2,0x06]);return b;
}
function run(machine,irqDevice,pendingVector,base,image,{trial=false,af=25,ais=8,gate=0x10,offset=0,speed=0,coolant=255,site=null,vec=0xffee,raw=100,cc=0}={}){
 const d=irqDevice([],{timerOrder:"clearWins",wordBus:true}),c=machine({...base,chunks:[{start:0x1200,bytes:image}]},{...d,read(p,m){if(p===0x1031)return raw;return d.read(p,m)}}),q=c.m;d.init(q);d.write(0x1024,1,q);
 q[0x464]=0;q[0x465]=180;q[0x466]=1;q[0x33]=200;q[0x8b]=180;q[0x65]=gate;q[0xaf]=af;q[0xa]=ais;q[0x90]=coolant;q[0x71]=0;q[0x97]=26;q[0x96]=64;q[0x49]=speed;q[0x20d]=offset;q[0x4fe]=0x12;q[0x4ff]=0;q[0x7a]=26;q[0x1c7]=7;q[0xc8]=0x55;q[0x18d]=0x55;
 if(site!==null){q[0x1022]=vec===0xffee?4:128;q[0x1014]=3;q[0x1015]=232;q[0x1010]=4;q[0x1011]=176;q[0x74]=0x80;q[0x75]=0x62;q[0x5a]=8;q[0x449]=7;q[0x1026]=0x40;q[0x18f]=10;q[0x190]=20;q[0x400]=0x10;q[0x82]=raw;}
 c.start(trial?0xe11e:0xa74b,{sp:0x4fd,cc,x:0x1000});let minSP=1279,err=null,active=null,accepted=0,restored=null,frameIntact=null,frame=null,seen=[],capture=null,common=null,extra=0,sharedBase=null,irqSites=[];
 const state=()=>{let s=c.state();return [s.a,s.b,s.x,s.y,s.cc,s.sp,s.pc].join()};
 for(let i=0;i<30000;i++){let s=c.state(),p=s.pc;minSP=Math.min(minSP,s.sp);
 if(active&&p===active.p&&s.sp===active.sp){restored=state()===active.state;frameIntact=active.frame.join()===[q[0x4fc],q[0x4fd]].join();active=null}
 if(p===0x1200&&!active)break;
 if(active&&[0x83e4,0xdeda,0x88b2].includes(p))irqSites.push(p.toString(16));
 if(!active&&p===0xa833)capture=s.a;
 if(!active&&p===0xab68){common=s.b;sharedBase=q[0xf4]}
 if(!active&&p===0xd209)extra=s.a;
 if(!active&&p===0xe124)frame={neutral:q[0x4fc],marker:q[0x4fd],sp:s.sp,c8:q[0xc8]};
 if(!active&&p===site&&!accepted){q[0x1023]|=vec===0xffee?4:128;let actual=pendingVector(q,s.cc);if(actual!==vec){err="pending "+actual;break}active={p,sp:s.sp,state:state(),frame:[q[0x4fc],q[0x4fd]]};d.begin(s.cc);if(!c.enterInterrupt(vec)){err="IRQ reject";break}accepted++;continue}
 if(!active)seen.push(p.toString(16));
 try{d.begin(s.cc);c.tick()}catch(e){err=String(e);break}}
 return {err,frame,accepted,restored,frameIntact,minSP,capture,common,extra,sharedBase,abi:state(),c8:q[0xc8],inc:q[0x18d],ram:Array.from(q.slice(0,0x4c4)),seen,cycles:c.clock(),pc:c.state().pc,sp:c.state().sp,irqSites};
}
function matrix(machine,irqDevice,pendingVector,base,original,trial){
 let stats={attempts:0,stable:0,blocked:0,blockedChecks:0,checks:0,abi:0,ram:0,idle:0,offIdle:0,extraCycles:[Infinity,0],minStable:1279,minOriginal:1279,irq:0,accepted:0,frameIntact:0,irqRestore:0,minIRQ:1279,ticProducer:0,oc1:0,issues:0},issues=[];
 const ck=(v,k,r)=>{stats.checks++;if(!v){stats.issues++;if(issues.length<4)issues.push({k,r})}};
 for(let gate of [0,16,128,129,144,145])for(let ais of [0,8])for(let af of [0,1,25,26,230,231,255])for(let offset of [0,127,128,255])for(let [speed,coolant] of [[0,255],[1,255],[0,194]]){
 let o={gate,ais,af,offset,speed,coolant},a=run(machine,irqDevice,pendingVector,base,original,o),r=run(machine,irqDevice,pendingVector,base,trial,{...o,trial:true}),n=run(machine,irqDevice,pendingVector,base,original,{...o,af:0});stats.attempts++;
 const desc={o,err:r.err,frame:r.frame,ref:n.c8,trim:a.c8,abi:r.abi,orig:a.abi};
 if(a.err||n.err||r.err){stats.blocked++;stats.blockedChecks++;ck((gate&128)!==0&&coolant===194&&[a,n,r].every(x=>x.err==="Error: unsupported opcode 18:e0 @b3fb"),"unimplemented same opcode",desc);continue}
 stats.stable++;stats[gate&128?"offIdle":"idle"]++;
 ck(a.pc===4608&&n.pc===4608&&r.pc===4608&&r.sp===1279&&r.frame?.sp===1275,"return",desc);
 ck(r.frame?.neutral===n.c8&&r.c8===a.c8&&r.frame?.marker===(gate&128?0:1),"pair",desc);
 ck(r.abi===a.abi,"ABI",desc);stats.abi+=+(r.abi===a.abi);
 ck(r.ram.join()===a.ram.join(),"RAM",desc);stats.ram+=+(r.ram.join()===a.ram.join());
 let t=r.cycles-a.cycles;stats.extraCycles=[Math.min(stats.extraCycles[0],t),Math.max(stats.extraCycles[1],t)];stats.minStable=Math.min(stats.minStable,r.minSP);stats.minOriginal=Math.min(stats.minOriginal,a.minSP);
 }
 for(let gate of [16,129])for(let ais of [0,8])for(let af of [25,231])for(let vec of [0xffee,0xffe8])for(let raw of [64,100]){
 let o={gate,ais,af,offset:127,speed:0,coolant:255,trial:true};let dry=run(machine,irqDevice,pendingVector,base,trial,o);
 let selected=[0xa74b,0xa833,0xd167,0xd169,0xd16b,0xa857,0xab68,0xd190,0xd193,0xd19c,0xab7b,0xd206,0xd209,0xd20c,0xab90,0xe124].filter(p=>dry.seen.includes(p.toString(16)));
 for(let site of selected){let r=run(machine,irqDevice,pendingVector,base,trial,{...o,site,vec,raw});stats.irq++;stats.accepted+=r.accepted;stats.minIRQ=Math.min(stats.minIRQ,r.minSP);stats.frameIntact+=+r.frameIntact;stats.irqRestore+=+r.restored;stats.ticProducer+=+(r.irqSites.includes("deda"));stats.oc1+=+(vec===0xffe8&&r.accepted===1);
 const desc={o,site:site.toString(16),vec,raw,err:r.err,frame:r.frame,accepted:r.accepted,restored:r.restored,frameIntact:r.frameIntact,capture:r.capture,base:r.sharedBase,common:r.common,extra:r.extra,pc:r.pc,sp:r.sp};
 ck(!r.err&&r.pc===4608&&r.sp===1279&&r.frame&&r.accepted===1&&r.restored&&r.frameIntact,"IRQ frame",desc);
 ck(r.frame?.neutral===(((r.capture??r.sharedBase)+r.common+r.extra)&255),"IRQ staged arithmetic",desc);
 }}
 return {stats,issues}
}
const original=patch(bytes),result=matrix(machine,irqDevice,pendingVector,base,original,stackOverlay(original));console.log(JSON.stringify(result,null,2));if(result.stats.issues||result.stats.attempts!==1008||result.stats.stable!==1008||result.stats.blocked!==0||result.stats.irq!==336||result.stats.accepted!==336)process.exitCode=2;
