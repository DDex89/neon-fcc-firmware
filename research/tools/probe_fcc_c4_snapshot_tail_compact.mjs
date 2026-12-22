// Research-only C4 shared stack cleanup candidate. No ROM output.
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








function tailCompact(raw){const b=raw.slice(),o=p=>p-0x1200;let old="1c 00 40 31 31 0e 39 31 31 31 31 0e 39";if(b.slice(o(0xfe2b),o(0xfe38)).map(x=>x.toString(16).padStart(2,"0")).join(" ")!==old)throw Error("tail sig");if(b.slice(o(0xff72),o(0xff75)).join()!=="126,254,50")throw Error("discard sig");b.splice(o(0xfe2b),13,0x1c,0,0x40,0x20,2,0x31,0x31,0x31,0x31,0x0e,0x39,255,255);b[o(0xff74)]=0x30;let s=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-s(b))&255;if(s(b)!==0x33)throw Error("checksum");return b}
function run(machine,base,image,{flags,a,b,cc,stage,sp=0x4f9}){const c=machine({...base,chunks:[{start:0x1200,bytes:image}]}),q=c.m;q[0x466]=flags;q[0xf4]=0x12;q[0xf5]=0x34;q[0x452]=0xa7;q[0x467]=0x9a;q[0x98]=0x11;q[0x99]=0x22;q[0x9c]=0x33;q[0x9d]=0x44;for(let i=1;i<=4;i++)q[sp+i]=(stage+17*i)&255;q[sp+5]=0x12;q[sp+6]=0;c.start(0xff51,{a,b,cc,sp,x:0x1234,y:0x400});let min=sp,err=null,unmask=null;for(let i=0;i<100;i++){let s=c.state();min=Math.min(min,s.sp);if(s.pc===0x1200)break;let op=q[s.pc];try{c.tick()}catch(e){err=String(e);break}if(op===0x0e)unmask=c.clock()}let s=c.state();return {abi:[s.pc,s.a,s.b,s.x,s.y,s.cc,s.sp],ram:Array.from(q.slice(0,0x500)),pub:[q[0x452],q[0x467],q[0x98],q[0x99],q[0x9c],q[0x9d],q[0x466]],cycles:c.clock(),unmask,min,err}}
function matrix(machine,base,image,trial){let s={pairs:0,checks:0,commit:0,discard:0,issues:0,commitDelta:[],discardDelta:[],unmaskCommitDelta:[],unmaskDiscardDelta:[],min:1279},issues=[];for(let flags=0;flags<256;flags++)for(let a of [0,127,128,255])for(let b of [0,255])for(let cc of [0,1,16,63]){let stage=(flags+a+b+cc)&255,o={flags,a,b,cc,stage},r=run(machine,base,image,o),t=run(machine,base,trial,o),commit=(flags&1)&&!(flags&0x20),dt=t.cycles-r.cycles,du=t.unmask-r.unmask;s.pairs++;s.checks+=5;s[commit?"commit":"discard"]++;let k=commit?"commitDelta":"discardDelta",ku=commit?"unmaskCommitDelta":"unmaskDiscardDelta";if(!s[k].includes(dt))s[k].push(dt);if(!s[ku].includes(du))s[ku].push(du);s.min=Math.min(s.min,r.min,t.min);let expected=commit?[a,b,0x12,0x34,(stage+17)&255,(stage+34)&255,flags|64]:[0xa7,0x9a,0x11,0x22,0x33,0x44,flags];if(r.err||t.err||r.abi[0]!==0x1200||r.abi[6]!==0x4ff||r.abi.join()!==t.abi.join()||r.ram.join()!==t.ram.join()||r.pub.join()!==expected.join()||dt!==(commit?3:0)||du!==dt||r.min!==t.min){s.issues++;if(issues.length<4)issues.push({o,r:{...r,ram:undefined},t:{...t,ram:undefined},expected})}}return {stats:s,issues}}
const image=patch(bytes),result=matrix(machine,base,image,tailCompact(image));console.log(JSON.stringify(result,null,2));if(result.stats.issues||result.stats.pairs!==8192||result.stats.commit!==2048||result.stats.discard!==6144)process.exitCode=2;
