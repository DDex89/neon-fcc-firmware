// Combined compaction IRQ research. No deployable ROM.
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


function run(machine,irqDevice,pendingVector,base,image,{kind="fuel",mode="valid",vec=0xffee,site=null,at=null,raw=100,af=25,gate=16,flags=1}={}){
 let events=at!==null&&vec===0xffee?[{cycle:at,ch:1,high:true}]:[];
 let log=[],d=irqDevice(events,{timerOrder:"clearWins",wordBus:true,timerTrace:e=>log.push(e)}),c=machine({...base,chunks:[{start:0x1200,bytes:image}]},{...d,read(p,m){if(p===0x1031)return raw;return d.read(p,m)}}),q=c.m;d.init(q);d.write(0x1024,1,q);
 q[0x464]=0;q[0x465]=mode==="held"?198:180;q[0x466]=kind==="tail"?flags:mode==="held"?0xa1:mode==="invalid"?0:1;q[0x33]=200;q[0x8b]=180;q[0x65]=gate;q[0xaf]=af;q[0xba]=64;q[0xa]=8;q[0x90]=255;q[0x71]=0;q[0x97]=26;q[0x96]=64;q[0x7a]=26;q[0x98]=0x13;q[0x99]=0x57;q[0x20d]=127;q[0x18d]=0x55;q[0x1022]=vec===0xffee?4:128;q[0x1021]=0x10;q[0x1014]=3;q[0x1015]=232;q[0x1010]=4;q[0x1011]=176;q[0x74]=0x80;q[0x75]=0x62;q[0x5a]=8;q[0x449]=7;q[0x1026]=0x40;q[0x18f]=10;q[0x190]=20;q[0x400]=0x10;q[0x82]=raw;
 let sp=kind==="tail"?0x4f9:0x4fd;if(kind==="tail"){q[0xf4]=0x12;q[0xf5]=0x34;for(let i=1;i<=4;i++)q[sp+i]=i*17;}q[0x4fe]=0x12;q[0x4ff]=0;
 if(at!==null&&vec===0xffe8){let t=Math.floor(at/4);q[0x1016]=t>>8;q[0x1017]=t&255;}
 c.start(kind==="tail"?0xff51:kind==="fuel"?0x76a1:0xa74b,{sp,cc:kind==="tail"?16:0,x:0xf4,y:0,a:10,b:20});
 let err=null,active=null,accept=[],seen=[],producer=0,min=1279,asserted=false,firstPending=null,restores=[],publish=null;const state=()=>{let s=c.state();return [s.a,s.b,s.x,s.y,s.cc,s.sp,s.pc].join()};
 for(let i=0;i<50000;i++){let s=c.state(),p=s.pc;min=Math.min(min,s.sp);if(active&&p===active.p&&s.sp===active.sp){restores.push(state()===active.state);active=null}
 if(!active&&p===0x1200)break;
 if(active&&p===0xdeda)producer++;
 if(!active){seen.push(p);if(p===0xff51)publish=c.clock();}
 if(!active&&site===p&&!asserted){q[0x1023]|=vec===0xffee?4:128;asserted=true;firstPending=c.clock();}
 if(!active&&!accept.length){if(firstPending===null&&(q[0x1023]&(vec===0xffee?4:128)))firstPending=c.clock();let pending=pendingVector(q,s.cc);if(pending===vec){active={p,sp:s.sp,state:state()};accept.push({at:c.clock(),pc:p});d.begin(s.cc);if(!c.enterInterrupt(vec)){err="reject";break}continue}}
 try{d.begin(s.cc);c.tick()}catch(e){err=String(e);break}}
 let s=c.state();return {err,abi:[s.pc,s.a,s.b,s.x,s.y,s.cc,s.sp],seen,accept,restores,producer,min,cycles:c.clock(),firstPending,publish,fields:[q[0x466],q[0x464],q[0x465],q[0x98],q[0x99],q[0xc8],q[0x18d],q[0xaf],q[0xba]],captures:d.irqStats.captures,compares:d.irqStats.compares,log:log.slice(0,5),pending:!!(q[0x1023]&(vec===0xffee?4:128))};
}
function matrix(machine,irqDevice,pendingVector,base,original,combined){
 const stats={boundary:0,tail:0,checks:0,issues:0,accepted:0,restored:0,producer:0,min:1279,boundaryFieldDiff:0,boundaryAbiDiff:0,boundaryAdmissionDelta:[],tailBoth:0,tailNeither:0,tailOne:0,tailFieldDiff:0,tailCommitDelta:[],tailDiscardDelta:[],tailTic:0,tailOc:0,tailMaxWait:[0,0]},issues=[],examples=[];
 const add=(a,x)=>{if(!a.includes(x))a.push(x)},ck=(ok,k,o,r,t)=>{stats.checks++;if(!ok){stats.issues++;if(issues.length<5)issues.push({k,o,r:{...r,seen:undefined},t:{...t,seen:undefined}})}};
 const pair=(o,tail)=>{let r=run(machine,irqDevice,pendingVector,base,original,o),t=run(machine,irqDevice,pendingVector,base,combined,o);stats[tail?"tail":"boundary"]++;for(let x of [r,t]){stats.accepted+=x.accept.length;stats.restored+=x.restores.filter(Boolean).length;stats.producer+=x.producer;stats.min=Math.min(stats.min,x.min)}ck([r,t].every(x=>!x.err&&x.abi[0]===4608&&x.abi[6]===1279&&x.restores.length===x.accept.length&&x.restores.every(Boolean)),"return/RTI",o,r,t);
 if(!tail){ck(r.accept.length===1&&t.accept.length===1,"boundary accepted",o,r,t);stats.boundaryFieldDiff+=+(r.fields.join()!==t.fields.join());stats.boundaryAbiDiff+=+(r.abi.join()!==t.abi.join());if(r.accept.length&&t.accept.length)add(stats.boundaryAdmissionDelta,t.accept[0].at-r.accept[0].at);if((r.fields.join()!==t.fields.join()||r.abi.join()!==t.abi.join())&&examples.length<4)examples.push({o,r:{...r,seen:undefined},t:{...t,seen:undefined}})}
 else{let n=r.accept.length+t.accept.length;stats[n===2?"tailBoth":n===1?"tailOne":"tailNeither"]++;stats[o.vec===0xffee?"tailTic":"tailOc"]++;stats.tailFieldDiff+=+(r.fields.join()!==t.fields.join());if(n===2){let delta=t.accept[0].at-r.accept[0].at;add((o.flags&1)&&!(o.flags&32)?stats.tailCommitDelta:stats.tailDiscardDelta,delta);for(let [i,x] of [r,t].entries())stats.tailMaxWait[i]=Math.max(stats.tailMaxWait[i],x.accept[0].at-(o.vec===0xffee?o.at:x.log[0]?.cycle??x.firstPending));ck(r.fields.join()===t.fields.join()&&r.abi.join()===t.abi.join(),"tail matched admitted",o,r,t)}if(n===1&&examples.length<8)examples.push({o,r:{...r,seen:undefined},t:{...t,seen:undefined}})}
 };
 for(let kind of ["fuel","spark"])for(let mode of ["valid","held","invalid"])for(let gate of [16,145])for(let raw of [64,100])for(let vec of [0xffee,0xffe8]){let o={kind,mode,gate,raw,vec},dry=run(machine,irqDevice,pendingVector,base,original,o),d2=run(machine,irqDevice,pendingVector,base,combined,o);for(let site of (kind==="fuel"?[0x76a1,0xdfe0,0xdf00,0xb553,0x77c4,0x77e0,0x77ec,0xff51]:[0xa74b,0xfe63,0xff00,0xa833,0xab90]).filter(p=>dry.seen.includes(p)&&d2.seen.includes(p)))pair({...o,site},false)}
 for(let flags of [0,1,0x21,0x41])for(let vec of [0xffee,0xffe8])for(let at of [8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80])pair({kind:"tail",flags,vec,at},true);
 return {stats,issues,examples};
}
const original=patch(bytes),combined=rowOverlay(compactGuard(tailCompact(compact(original))),false),result=matrix(machine,irqDevice,pendingVector,base,original,combined);console.log(JSON.stringify(result,null,2));if(result.stats.issues||result.stats.tail!==152)process.exitCode=2;
