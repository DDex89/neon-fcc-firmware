// Research only. Combined in-memory compaction, no deployable ROM output.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
const bytes=Array.from(fs.readFileSync(process.argv[2]));if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite required');
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const manifest=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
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

function layout(original,mods,combined,manifest){
 const touched=new Map(),overlaps=[];mods.forEach((fn,j)=>fn(original).forEach((v,i)=>{if(v!==original[i]&&i+0x1200!==0xff50){if(touched.has(i))overlaps.push([i+0x1200,touched.get(i),j]);touched.set(i,j)}}));
 const mismatch=[];for(let i=0;i<original.length;i++)if(i+0x1200!==0xff50&&((combined[i]!==original[i])!==touched.has(i)))mismatch.push(i+0x1200);
 const protectedDiff=manifest.entries.filter(e=>original.slice(e.offset,e.offset+e.length).join()!==combined.slice(e.offset,e.offset+e.length).join()).map(e=>e.name);let runs=[[0xdffa,0xe000],[0xfe36,0xfe40],[0xdf3d,0xdf48],[0xff1c,0xff2e]].map(([lo,hi])=>({lo,hi,ok:combined.slice(lo-0x1200,hi-0x1200).every(v=>v===255),size:hi-lo}));return {overlaps,mismatch,protectedDiff,runs,changed:combined.reduce((n,v,i)=>n+(v!==original[i]),0),checksum:(combined.slice(0,0xb600-0x1200).reduce((a,b)=>a+b,0)+combined.slice(0xb800-0x1200).reduce((a,b)=>a+b,0))&255}
}
function run(machine,base,image,{kind,mode,af,ba,gate,ais,coolant,speed}){
 const c=machine({...base,chunks:[{start:0x1200,bytes:image}]}),q=c.m;
 let [map,flags,fault]=mode==="invalid"?[180,0,0]:mode==="boost"?[220,1,0]:mode==="held"?[198,0xa1,0]:mode==="release"?[196,0xa1,0]:mode==="mapfault"?[180,1,0x80]:mode==="tpsfault"?[180,1,0x20]:[180,1,0];
 q[0x464]=map>>8;q[0x465]=map&255;q[0x466]=flags;q[0x33]=200;q[0x8b]=map;q[0x58]=fault;q[0x65]=gate;q[0xaf]=af;q[0xba]=ba;q[0xa]=ais;q[0x90]=coolant;q[0x49]=speed;q[0x97]=26;q[0x96]=64;q[0x7a]=26;q[0x98]=0x13;q[0x99]=0x57;q[0x20d]=127;q[0x4fe]=0x12;q[0x4ff]=0;q[0x18d]=0x55;
 c.start(kind==="fuel"?0x76a1:0xa74b,{sp:0x4fd,cc:0,x:0xf4,y:0,a:10});let err=null,min=1279,seen=[],trace=[];
 for(let i=0;i<30000;i++){let s=c.state(),p=s.pc;min=Math.min(min,s.sp);if(p===0x1200)break;if([0xdfe0,0xdf00,0xff51,0xff72,0xb553,0xfe63,0xab90,0xb4a8,0xb4ac,0xb3fb].includes(p))seen.push(p);let old=q[0x466];try{c.tick()}catch(e){err=String(e);break}if(q[0x466]!==old)trace.push(q[0x466]);}
 let s=c.state();return {abi:[s.pc,s.a,s.b,s.x,s.y,s.cc,s.sp],ram:Array.from(q.slice(0,0x4c4)),min,cycles:c.clock(),seen,trace,err};
}
function matrix(machine,base,original,combined){
 let stats={pairs:0,checks:0,issues:0,completed:0,blocked:0,fuel:0,spark:0,commit:0,discard:0,rowSigned:0,rowUnsigned:0,coldOffIdle:0,coldComplete:0,deltaFuel:[],deltaSpark:[],min:1279},issues=[];let add=(a,v)=>{if(!a.includes(v))a.push(v)};
 for(let kind of ["fuel","spark"])for(let mode of ["valid","invalid","boost","held","release","mapfault","tpsfault"])for(let gate of [0,16,128,129,144,145])for(let [af,ba] of [[0,0],[25,64],[231,128],[127,255]])for(let ais of [0,8])for(let [coolant,speed] of [[255,0],[194,0],[255,1]]){
 let o={kind,mode,gate,af,ba,ais,coolant,speed},r=run(machine,base,original,o),t=run(machine,base,combined,o);stats.pairs++;stats[kind]++;let cold=kind==="spark"&&(gate&128)&&coolant===194;if(cold)stats.coldOffIdle++;if(r.err||t.err){stats.blocked++;stats.checks++;if(r.err!==t.err||r.abi[0]!==t.abi[0]){stats.issues++;if(issues.length<4)issues.push({o,r:{...r,ram:undefined},t:{...t,ram:undefined}})}continue}stats.completed++;if(cold)stats.coldComplete++;let commit=kind==="fuel"&&r.seen.includes(0xff51)&&!r.seen.includes(0xff72),discard=kind==="fuel"&&r.seen.includes(0xff72),dt=t.cycles-r.cycles;stats.commit+=+commit;stats.discard+=+discard;stats.rowSigned+=+r.seen.includes(0xb4a8);stats.rowUnsigned+=+r.seen.includes(0xb4ac);stats.min=Math.min(stats.min,r.min,t.min);add(kind==="fuel"?stats.deltaFuel:stats.deltaSpark,dt);let expected=kind==="fuel"?(r.seen.includes(0xdfe0)?-10:0)+(commit?3:0):0;stats.checks+=5;if(r.abi[0]!==0x1200||t.abi[0]!==0x1200||r.abi.join()!==t.abi.join()||r.ram.join()!==t.ram.join()||r.min!==t.min||r.seen.join()!==t.seen.join()||r.trace.join()!==t.trace.join()||dt!==expected){stats.issues++;if(issues.length<4)issues.push({o,r:{...r,ram:undefined},t:{...t,ram:undefined},expected})}
 }
 return {stats,issues};
}
const original=patch(bytes),mods=[compact,tailCompact,compactGuard,x=>rowOverlay(x,false)],combined=mods.reduce((x,f)=>f(x),original),l=layout(original,mods,combined,manifest),result=matrix(machine,base,original,combined);console.log(JSON.stringify({l,result},null,2));if(l.overlaps.length||l.mismatch.length||l.protectedDiff.length||l.checksum!==0x33||l.runs.some(x=>!x.ok)||result.stats.issues||result.stats.pairs!==2016)process.exitCode=2;
