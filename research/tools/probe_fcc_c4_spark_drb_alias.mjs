// Selected DRB RAM2 writer suffix, not full diagnostic admission.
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







function alias(machine,base,image){
 let stats={cases:0,checks:0,unexpected:0},issues=[];for(let dest of [0x464,0x465,0x466,0x467,0x46a,0x46b,0x46c])for(let val=0;val<256;val++){let c=machine({...base,chunks:[{start:0x1200,bytes:image}]}),q=c.m;q[0xd2]=0xff;q[0xd3]=dest-0x438;q[0xd4]=val;q[dest]=val^255;c.start(0x52e4,{sp:0x4fd,cc:0});let err=null;for(let i=0;i<20&&c.state().pc!==0x530d;i++){try{c.tick()}catch(e){err=String(e);break}}let s=c.state();stats.cases++;stats.checks+=2;if(err||s.pc!==0x530d||s.x!==dest||s.sp!==0x4fd||q[dest]!==val||q[0xd2]!==0){stats.unexpected++;if(issues.length<3)issues.push({dest,val,err,s,out:q[dest]})}}return {stats,issues}}
const result=alias(machine,base,patch(bytes));console.log(JSON.stringify(result,null,2));if(result.stats.unexpected||result.stats.cases!==1792)process.exitCode=2;
