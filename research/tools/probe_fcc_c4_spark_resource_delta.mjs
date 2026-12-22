// Selected StartFuel NOP reclamation and ordinary DRB dispatcher admission checks.
// No deployable ROM output; unresolved indirect references and timing remain.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
const bytes=Array.from(fs.readFileSync(process.argv[2]));
if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite required');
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
function fuel(machine,base,image,{flags,map,baro,fault,cl,cc}){
 const c=machine({...base,chunks:[{start:0x1200,bytes:image}]}),q=c.m;q[0x466]=flags;q[0x464]=map>>8;q[0x465]=map&255;q[0x33]=baro;q[0x58]=fault;q[0x65]=cl;q[0x8b]=180;q[0x7a]=26;q[0x4fe]=0x12;q[0x4ff]=0;c.start(0xdfe0,{a:77,b:165,x:0x1234,y:0x400,sp:0x4fd,cc});
 let err=null,min=1279;for(let i=0;i<200;i++){let s=c.state();min=Math.min(min,s.sp);if([0x76a6,0x76d5].includes(s.pc))break;try{c.tick()}catch(e){err=String(e);break}}let s=c.state();return {abi:[s.pc,s.a,s.b,s.x,s.y,s.cc,s.sp],ram:Array.from(q.slice(0,0x4c4)),live:Array.from(q.slice(s.sp+1,0x500)),dead:Array.from(q.slice(0x4c4,s.sp+1)),cycles:c.clock(),min,err};
}
function matrix(machine,base,image,trial){
 let stats={pairs:0,checks:0,issues:0,cycleDelta:[],min:1279,closed:0,open:0,deadDifference:0},issues=[];let drb={cases:0,admitted:0,rejected:0,checks:0,issues:0};
 for(let flags of [0,1,0x21,0x41,0x81,0xa1,0xc1,0xe1])for(let map of [0,180,200,201,255,256,621])for(let fault of [0,0x20,0x80,0xa0])for(let cl of [0,16])for(let cc of [0,1,2,4,8,16,32,63]){
 let o={flags,map,baro:200,fault,cl,cc},a=fuel(machine,base,image,o),r=fuel(machine,base,trial,o);stats.pairs++;stats.checks+=4;let delta=a.cycles-r.cycles;if(!stats.cycleDelta.includes(delta))stats.cycleDelta.push(delta);stats.min=Math.min(stats.min,a.min,r.min);stats[cl?"closed":"open"]++;stats.deadDifference+=+(a.dead.join()!==r.dead.join());if(a.err||r.err||a.abi[0]!==(cl?0x76a6:0x76d5)||a.abi.join()!==r.abi.join()||a.ram.join()!==r.ram.join()||a.live.join()!==r.live.join()||delta!==10){stats.issues++;if(issues.length<3)issues.push({o,a:{...a,ram:undefined},r:{...r,ram:undefined}})}
 }
 for(let mode=0;mode<256;mode++)for(let rpm of [0,26,100,255])for(let overflow of [0,0x50,0xff]){
 let c=machine({...base,chunks:[{start:0x1200,bytes:image}]}),q=c.m;q[0xd5]=mode;q[0xd2]=0x1e;q[0xd3]=0x32;q[0xd4]=0x5a;q[0x46a]=0xa5;q[0x7a]=rpm;q[0x5d]=overflow;q[0x4fe]=0x12;q[0x4ff]=0;c.start(0x5061,{sp:0x4fd,cc:0});
 let err=null;for(let i=0;i<100;i++){let p=c.state().pc;if(p===0x530d||p===0x1200)break;try{c.tick()}catch(e){err=String(e);break}}let s=c.state(),allow=(mode&0x30)===0;drb.cases++;drb.checks+=2;drb[allow?"admitted":"rejected"]++;if(err||s.pc!==(allow?0x530d:0x1200)||q[0x46a]!==(allow?0x5a:0xa5)||q[0xd2]!==(allow?0:0x1e)){drb.issues++;if(issues.length<6)issues.push({mode,rpm,overflow,err,s,value:q[0x46a]})}
 }
 return {stats,drb,issues}
}
const image=patch(bytes),r=matrix(machine,base,image,compact(image));console.log(JSON.stringify(r,null,2));if(r.stats.issues||r.drb.issues||r.stats.pairs!==3584||r.drb.cases!==3072)process.exitCode=2;
