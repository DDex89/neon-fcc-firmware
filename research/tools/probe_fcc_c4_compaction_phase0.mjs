// Selected residual IRQ order cases and timing-neutral control. Research only.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice,pendingVector} from './probe_fcc_audited_timing.mjs';
const bytes=Array.from(fs.readFileSync(process.argv[2]));if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite required');
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const o=p=>p-0x1200,hex=s=>s.split(/\s+/).map(x=>parseInt(x,16));
function put(b,p,old,next){old=hex(old);next=hex(next);if(old.length!==next.length||old.some((v,i)=>b[o(p)+i]!==v))throw Error('signature '+p.toString(16));b.splice(o(p),old.length,...next);}
const sum=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;
function patch(raw){let b=raw.slice();put(b,0x4d06,'25 27 97 b8 0e b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 09 a6 00 2a 0e','25 02 97 b8 0e 25 23 b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 07 2b 0e');put(b,0x4c44,'23','d9');put(b,0x4c65,'02','b8');b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-sum(b))&255;if(sum(b)!==0x33)throw Error('checksum');return b;}









function compact(image){
 const b=image.slice(),o=p=>p-0x1200;let old=b.slice(o(0xdfe9),o(0xe000));if(old.join()!==[1,1,1,1,1,0xbd,0xde,0xda,0x33,0x38,0x0e,0x4f,0x13,0x65,0x10,3,0x7e,0x76,0xa6,0x7e,0x76,0xd5,255].join())throw Error("signature");
 b.splice(o(0xdfe9),old.length,...old.slice(5,-1),...Array(6).fill(255));
 const s=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-s(b))&255;if(s(b)!==0x33)throw Error("checksum");return b;
}

function tailCompact(raw){const b=raw.slice(),o=p=>p-0x1200;let old="1c 00 40 31 31 0e 39 31 31 31 31 0e 39";if(b.slice(o(0xfe2b),o(0xfe38)).map(x=>x.toString(16).padStart(2,"0")).join(" ")!==old)throw Error("tail sig");if(b.slice(o(0xff72),o(0xff75)).join()!=="126,254,50")throw Error("discard sig");b.splice(o(0xfe2b),13,0x1c,0,0x40,0x20,2,0x31,0x31,0x31,0x31,0x0e,0x39,255,255);b[o(0xff74)]=0x30;let s=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-s(b))&255;if(s(b)!==0x33)throw Error("checksum");return b}

function compactGuard(raw){
 let b=raw.slice();const o=p=>p-0x1200;const put=(p,old,nn)=>{let a=old.split(" ").map(x=>parseInt(x,16)),z=nn.split(" ").map(x=>parseInt(x,16));if(a.length!==z.length||b.slice(o(p),o(p)+a.length).join()!==a.join())throw Error("signature "+p.toString(16));b.splice(o(p),a.length,...z)};
 put(0xdf05,"30","2c");put(0xdf0a,"35","2a");put(0xdf27,"0e","0a");put(0xdf2c,"13","08");put(0xdf2e,"15","0a");
 put(0xdf32,"01 01 01 01 7e b5 f2 01 01 01 01 01 01 01 33 32 0d 39 33 32 0c 39","7e b5 f2 33 32 0d 39 33 32 0c 39 ff ff ff ff ff ff ff ff ff ff ff");
 put(0xb5ef,"7e df 40","7e df 35");put(0xb5fa,"7e df 44","7e df 39");
 const s=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-s(b))&255;if(s(b)!==0x33)throw Error("checksum");return b;
}

function rowOverlay(raw,shared){
 const b=raw.slice(),o=p=>p-0x1200,prefix=[0x86,0x10,0x3d,0x37,0x16,0x3a,0x33,0xa6,0,0xa0,1],old=[...prefix,0x7e,0xb4,0xa8,...Array(18).fill(0),...prefix,0x7e,0xb4,0xac];if(b.slice(o(0xff00),o(0xff2e)).join()!==old.join())throw Error("row sig");if(b.slice(o(0xb553),o(0xb556)).join()!=="189,255,32"||b.slice(o(0xfe63),o(0xfe66)).join()!=="189,255,0")throw Error("caller sig");
 const next=shared?[0x8d,3,0x7e,0xb4,0xa8,...prefix,0x39,0x8d,0xf2,0x7e,0xb4,0xac]:[...prefix,0x7e,0xb4,0xa8,...prefix,0x7e,0xb4,0xac];
 b.splice(o(0xff00),46,...next,...Array(46-next.length).fill(255));b[o(0xb555)]=shared?0x11:0x0e;
 const s=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-s(b))&255;if(s(b)!==0x33)throw Error("checksum");return b
}




function run(machine,irqDevice,pendingVector,base,image,{entry=0x935a,mode="valid",gate=16,raw=100,edge=null,compare=null,order="clearWins",horizon=20000,next=null}){
 let events=edge===null?[]:[{cycle:edge,ch:1,high:true},...(next===null?[]:[{cycle:next,ch:1,high:false},{cycle:next+1000,ch:1,high:true}])],log=[],writes=[],phase0=[],dispatch=[],d=irqDevice(events,{timerOrder:order,wordBus:true,timerTrace:e=>log.push(e)}),c=machine({...base,chunks:[{start:0x1200,bytes:image}]},{...d,read(p,m){if(p===0x1031)return raw;return d.read(p,m)},writeWord(p,v,m,ins){let ok=d.writeWord(p,v,m,ins);if(ok)writes.push({p,v,cycle:ins.end,tcnt:d.stats().tcnt,loc:ins.loc});return ok}}),q=c.m;d.init(q);d.write(0x1024,1,q);
 q[0x464]=0;q[0x465]=mode==="held"?198:180;q[0x466]=mode==="held"?0xa1:mode==="invalid"?0:1;q[0x33]=200;q[0x8b]=180;q[0x65]=gate;q[0xaf]=25;q[0xba]=64;q[0xa]=8;q[0x90]=255;q[0x71]=0;q[0x97]=26;q[0x96]=64;q[0x7a]=26;q[0x98]=0x13;q[0x99]=0x57;q[0x20d]=127;q[0x18d]=0x55;q[0x1022]=(edge!==null?4:0)|(compare!==null?128:0);q[0x1021]=0x10;q[0x1014]=3;q[0x1015]=232;q[0x1010]=4;q[0x1011]=176;q[0x74]=0x80;q[0x75]=0x62;q[0x5a]=8;q[0x449]=7;q[0x1026]=0x40;q[0x18f]=10;q[0x190]=20;q[0x400]=0x10;q[0x82]=raw;
 if(compare!==null){let t=Math.floor(compare/4);q[0x1016]=t>>8;q[0x1017]=t&255;}
 if(image[0x9280-0x1200]!==0x8d||image[0x9281-0x1200]!==0x57)throw Error("parent BSR signature");q[0x4fe]=0x92;q[0x4ff]=0x82;c.start(entry,{sp:0x4fd,cc:0,x:0xf4,y:0,a:10,b:20});let err=null,active=null,accept=[],restores=[],min=1279,publish=null,ret=null,post=null,producer=0,limit=false;const state=()=>{let s=c.state();return [s.a,s.b,s.x,s.y,s.cc,s.sp,s.pc].join()};
 for(let i=0;i<50000;i++){let s=c.state(),p=s.pc;min=Math.min(min,s.sp);if(active&&p===active.p&&s.sp===active.sp){restores.push(state()===active.state);active=null}if(active&&p===0xdeda)producer++;if(active&&[0x83e4,0x7b64,0x7b7a].includes(p))dispatch.push({p,cycle:c.clock(),phase:q[0x75]});if(active&&p===0x7b7a)phase0.push({cycle:c.clock(),c8:q[0xc8],temp5:q[0xf9],flags:q[0x466]});if(c.clock()>=horizon)break;
 if(!active){if(p===0xff51&&publish===null)publish=c.clock();if(p===entry+3&&ret===null)ret=c.clock();if(p===entry+6&&post===null)post=c.clock();let pv=pendingVector(q,s.cc);if(pv&&accept.length<16){active={p,sp:s.sp,state:state()};accept.push({vec:pv,at:c.clock(),pc:p});d.begin(s.cc);if(!c.enterInterrupt(pv)){err="reject";break}continue}if(accept.length>=16&&pv){limit=true;break}}
 try{d.begin(s.cc);c.tick()}catch(e){err=String(e);break}}
 let s=c.state();return {err,limit,phase0,dispatch,tctl2:q[0x1021],active:!!active,phase:q[0x75],lost:d.irqStats.lost,abi:[s.pc,s.a,s.b,s.x,s.y,s.cc,s.sp],ret,post,publish,cycles:c.clock(),accept,restores,producer,min,fields:[q[0x466],q[0x464],q[0x465],q[0x98],q[0x99],q[0xc8],q[0x18d],q[0xaf],q[0xba]],captures:d.irqStats.captures,compares:d.irqStats.compares,log,writes,pending:q[0x1023]&q[0x1022]};
}


function matrix(machine,irqDevice,pendingVector,base,original,trial,neutral,run){
 let stats={conditions:0,runs:0,checks:0,issues:0,accepted:[0,0,0],restored:[0,0,0],active:[0,0,0],captures:[0,0,0],phase0:[0,0,0],minSP:[1279,1279,1279],neutralEqual:0,trialFieldDiff:0,trialPhase0ValueDiff:0,trialPhase0CycleDelta:[],forceCycleDelta:[],coilTargetDiff:0,coilCompareDelta:[],pastTargetWrites:[0,0,0]},rows=[],issues=[];
 const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 for(let order of ["clearWins","setWins"])for(let raw of [64,100])for(let next of [14000,18000]){
 let o={mode:"invalid",raw,order,edge:2929,compare:2933,next,horizon:next+8000},xs=[original,trial,neutral].map(img=>run(machine,irqDevice,pendingVector,base,img,o));stats.conditions++;stats.runs+=3;
 for(let [i,x] of xs.entries()){stats.accepted[i]+=x.accept.length;stats.restored[i]+=x.restores.filter(Boolean).length;stats.active[i]+=+x.active;stats.captures[i]+=x.captures.IC1??0;stats.phase0[i]+=x.phase0.length;stats.minSP[i]=Math.min(stats.minSP[i],x.min);stats.pastTargetWrites[i]+=x.writes.filter(w=>((w.v-w.tcnt+65536)&65535)>=32768).length;stats.checks+=4;if(x.err||x.limit||x.cycles<o.horizon||x.captures.IC1!==2||x.accept.filter(e=>e.vec===0xffee).length!==2||x.phase0.length!==1||!x.restores.every(Boolean)||x.restores.length+Number(x.active)!==x.accept.length){stats.issues++;issues.push({o,i,err:x.err,phase0:x.phase0,accept:x.accept})}}
 let [a,t,n]=xs,projection=x=>({fields:x.fields,phase:x.phase,phase0:x.phase0,dispatch:x.dispatch,accept:x.accept.map(e=>[e.vec,e.at]),log:x.log,writes:x.writes,cycles:x.cycles,active:x.active,restores:x.restores,min:x.min});let same=eq(projection(a),projection(n));stats.neutralEqual+=+same;stats.checks++;if(!same){stats.issues++;issues.push({o,neutralMismatch:true})}
 let av=a.phase0[0],tv=t.phase0[0];stats.trialFieldDiff+=+!eq(a.fields,t.fields);stats.trialPhase0ValueDiff+=+!eq([av?.c8,av?.temp5,av?.flags],[tv?.c8,tv?.temp5,tv?.flags]);let d=tv?.cycle-av?.cycle;stats.trialPhase0CycleDelta.push(d);let force=x=>x.log.filter(e=>e.kind==="force"&&[3,5].includes(e.ch)).map(e=>e.cycle),fa=force(a),ft=force(t);stats.forceCycleDelta.push(ft[0]-fa[0]);let coil=x=>x.writes.filter(w=>[0x101a,0x101e].includes(w.p)).map(w=>[w.p,w.v]);stats.coilTargetDiff+=+!eq(coil(a),coil(t));let cmp=x=>x.log.filter(e=>e.kind==="compare"&&[3,5].includes(e.ch)).map(e=>e.cycle);stats.coilCompareDelta.push(cmp(t)[0]-cmp(a)[0]);rows.push({o,phase0:[av,tv],force:[fa,ft],coil:[coil(a),coil(t)],fields:[a.fields,t.fields],neutralEqual:same});
 }return {stats,rows,issues}
}
const original=patch(bytes),trial=rowOverlay(compactGuard(compact(original)),false),neutral=rowOverlay(compactGuard(original),false),result=matrix(machine,irqDevice,pendingVector,base,original,trial,neutral,run);console.log(JSON.stringify(result,null,2));if(result.stats.issues||result.stats.conditions!==8)process.exitCode=2;
