// Research-only Row0 layout comparisons. No firmware output.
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








function rowOverlay(raw,shared){
 const b=raw.slice(),o=p=>p-0x1200,prefix=[0x86,0x10,0x3d,0x37,0x16,0x3a,0x33,0xa6,0,0xa0,1],old=[...prefix,0x7e,0xb4,0xa8,...Array(18).fill(0),...prefix,0x7e,0xb4,0xac];if(b.slice(o(0xff00),o(0xff2e)).join()!==old.join())throw Error("row sig");if(b.slice(o(0xb553),o(0xb556)).join()!=="189,255,32"||b.slice(o(0xfe63),o(0xfe66)).join()!=="189,255,0")throw Error("caller sig");
 const next=shared?[0x8d,3,0x7e,0xb4,0xa8,...prefix,0x39,0x8d,0xf2,0x7e,0xb4,0xac]:[...prefix,0x7e,0xb4,0xa8,...prefix,0x7e,0xb4,0xac];
 b.splice(o(0xff00),46,...next,...Array(46-next.length).fill(255));b[o(0xb555)]=shared?0x11:0x0e;
 const s=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-s(b))&255;if(s(b)!==0x33)throw Error("checksum");return b
}
function run(machine,base,image,{signed,b,lo,hi,cc}){
 const c=machine({...base,chunks:[{start:0x1200,bytes:image}]}),q=c.m,entry=signed?0xfe63:0xb553,end=entry+3,idx=(b*16)>>8;
 for(let i=0;i<17;i++)q[0x300+i]=(i*29+7)&255;q[0x300+idx]=lo;q[0x301+idx]=hi;
 c.start(entry,{a:0x57,b,x:0x300,y:0x400,sp:0x4ff,cc});let err=null,min=1279,seen=[];
 for(let i=0;i<80;i++){let s=c.state();min=Math.min(min,s.sp);if(s.pc===end)break;seen.push(s.pc);try{c.tick()}catch(e){err=String(e);break}}
 let s=c.state();return {abi:[s.pc,s.a,s.b,s.x,s.y,s.cc,s.sp],ram:Array.from(q.slice(0,0x4c4)),stack:Array.from(q.slice(0x4c4,0x500)),cycles:c.clock(),min,err,tail:seen.includes(signed?0xb4a8:0xb4ac)}
}
function matrix(machine,base,image,reloc,shared){let stats={cases:0,checks:0,issues:0,relocDelta:[],sharedDelta:[],relocDepth:[],sharedDepth:[],relocStackDiff:0,sharedStackDiff:0,minOriginal:1279,minShared:1279},issues=[];const add=(a,v)=>{if(!a.includes(v))a.push(v)};for(let signed of [false,true])for(let b=0;b<256;b++)for(let [lo,hi] of [[0,255],[255,0],[127,128],[128,127],[0,0],[255,255],[40,71],[71,40]])for(let cc of [0,1,16,63]){let o={signed,b,lo,hi,cc},r=run(machine,base,image,o),t=run(machine,base,reloc,o),u=run(machine,base,shared,o);stats.cases++;stats.checks+=6;add(stats.relocDelta,t.cycles-r.cycles);add(stats.sharedDelta,u.cycles-r.cycles);add(stats.relocDepth,r.min-t.min);add(stats.sharedDepth,r.min-u.min);stats.relocStackDiff+=+(r.stack.join()!==t.stack.join());stats.sharedStackDiff+=+(r.stack.join()!==u.stack.join());stats.minOriginal=Math.min(stats.minOriginal,r.min);stats.minShared=Math.min(stats.minShared,u.min);if([r,t,u].some(x=>x.err||!x.tail||x.abi[0]!== (signed?0xfe66:0xb556)||x.abi[6]!==1279)||r.abi.join()!==t.abi.join()||r.abi.join()!==u.abi.join()||r.ram.join()!==t.ram.join()||r.ram.join()!==u.ram.join()||r.stack.join()!==t.stack.join()||r.cycles!==t.cycles||u.cycles-r.cycles!==11||r.min-t.min!==0||r.min-u.min!==2){stats.issues++;if(issues.length<3)issues.push({o,r:{...r,ram:undefined,stack:undefined},t:{...t,ram:undefined,stack:undefined},u:{...u,ram:undefined,stack:undefined}})}}return {stats,issues}}
const image=patch(bytes),result=matrix(machine,base,image,rowOverlay(image,false),rowOverlay(image,true));console.log(JSON.stringify(result,null,2));if(result.stats.issues||result.stats.cases!==16384)process.exitCode=2;
