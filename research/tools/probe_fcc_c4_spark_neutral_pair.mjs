// Research only: native spark tail paired AF vs AF=0. No firmware output.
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




function run(machine,base,image,{a,af,ais,offset,speed}){
 const c=machine({...base,chunks:[{start:0x1200,bytes:image}]}),q=c.m;q[0x65]=0x10;q[0xaf]=af;q[0xa]=ais;q[0x90]=255;q[0x49]=speed;q[0x20d]=offset;q[0x465]=180;q[0x466]=1;q[0x33]=200;q[0x8b]=180;q[0x4fe]=0x12;q[0x4ff]=0;
 c.start(0xa833,{a,sp:0x4fd,cc:0,x:0x1000});let err=null,seen=[];for(let i=0;i<2000;i++){let p=c.state().pc;if(p===0x1200)break;if([0xa857,0xa86c,0xa874,0xab68,0xab82,0xab85,0xab90].includes(p))seen.push(p);try{c.tick()}catch(e){err=String(e);break}}
 return {c8:q[0xc8],inc:q[0x18d],offset:q[0x20d],pc:c.state().pc,sp:c.state().sp,err,seen};
}
function matrix(machine,base,image){let stats={pairs:0,checks:0,naiveWrong:0,neutralPairOk:0,deltaOutsideRaw:0,maxDelta:0,neutralRuns:0,byContext:{},issues:0},examples=[],issues=[];const sg=x=>x<128?x:x-256;const ck=(v,k,r)=>{stats.checks++;if(!v){stats.issues++;if(issues.length<4)issues.push({k,r})}};
 for(let a=0;a<256;a++)for(let ais of [0,8])for(let [offset,speed] of [[0,0],[127,0],[128,0],[0,1]]){let ref=run(machine,base,image,{a,af:0,ais,offset,speed});stats.neutralRuns++;for(let af of [1,25,231,255]){let r=run(machine,base,image,{a,af,ais,offset,speed}),inc=sg(r.inc),diff=sg(r.c8)-sg(ref.c8),naive=(r.c8-inc)&255;stats.pairs++;ck(!r.err&&!ref.err&&r.pc===0x1200&&ref.pc===0x1200&&r.sp===1279&&ref.sp===1279&&ref.inc===0,"return",{a,af,ais,offset,speed,r,ref});let k=offset+":"+speed,s=stats.byContext[k]??={n:0,wrong:0,deltaOutsideRaw:0};s.n++;if(naive!==ref.c8){stats.naiveWrong++;s.wrong++;if(examples.length<10)examples.push({a:sg(a),af:sg(af),ais,offset:sg(offset),speed,inc,trimmed:sg(r.c8),neutral:sg(ref.c8),naive:sg(naive),effectiveDelta:diff})}if(diff!==inc){stats.deltaOutsideRaw++;s.deltaOutsideRaw++}stats.maxDelta=Math.max(stats.maxDelta,Math.abs(diff));let packed=(ref.c8<<8)|r.c8;ck((packed>>8)===ref.c8&&(packed&255)===r.c8,"dual representation",{packed,r,ref});stats.neutralPairOk++}}
 return {stats,examples,issues};
}
const result=matrix(machine,base,patch(bytes));console.log(JSON.stringify(result,null,2));if(result.stats.issues||result.stats.pairs!==8192||!result.stats.naiveWrong)process.exitCode=2;
