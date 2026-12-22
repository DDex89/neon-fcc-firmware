// Research only: native single foreground execution plus isolated pair arithmetic.
// Reference executions are test oracles, not a proposed production second pass.
// No persistent storage assignment, hooks or modified firmware output.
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





function run(machine,base,image,{a,af=0,ais=0,offset=0,speed=0,coolant=255,gate=0x10,hold=0,b7=0,retard=0,entry=0xa833,common=0}){
 const c=machine({...base,chunks:[{start:0x1200,bytes:image}]}),q=c.m;q[0x65]=gate;q[0x66]=hold;q[0xb7]=b7;q[0xaf]=af;q[0xa]=ais;q[0x90]=coolant;q[0x49]=speed;q[0x20d]=offset;q[0x465]=180;q[0x466]=1;q[0x33]=200;q[0x8b]=180;q[0x4fe]=0x12;q[0x4ff]=0;q[0x197]=retard;q[0x7a]=100;q[0x7b]=100;q[0x7d]=0;q[0x198]=77;q[0x70]=3;q[0xc6]=42;q[0xc8]=0x55;q[0x18d]=0x55;q[0xf4]=a;
 c.start(entry,{a,b:common,sp:0x4fd,cc:0,x:0x1000});let err=null,neutral=null,trimmed=null,shared=null,extra=0,usedOffset=false,visits=0,publication=0,lookup=0,vAtFinal=null;
 for(let i=0;i<5000;i++){let s=c.state(),p=s.pc;if(p===0x1200)break;if(p===0xa833)neutral=s.a;if(p===0xa857)lookup++;if(p===0xab68){visits++;shared=s.b;trimmed=q[0xf4];if(neutral===null)neutral=trimmed;}if(p===0xab7f){usedOffset=true;extra=q[0x20d];}if(p===0xab85)vAtFinal=!!(s.cc&2);if(p===0xab90)publication++;try{c.tick()}catch(e){err=String(e);break}}
 return {c8:q[0xc8],inc:q[0x18d],pc:c.state().pc,sp:c.state().sp,err,neutral,trimmed,shared,extra,usedOffset,visits,publication,lookup,vAtFinal,effects:[q[0xc6],q[0x70],q[0x198],q[0x197],q[0x20d],q[0x65],q[0x66]],cycles:c.clock()};
}
function arithmetic(machine,base,image){
 // Test-only image retains required dispatch table. No production placement.
 const tmp=image.slice(),pc=0xe11e,code=[0x9b,0xc6,0xdb,0xc6,0x9b,0xf5,0xdb,0xf5,0x39];if(!tmp.slice(pc-0x1200,pc-0x1200+code.length).every(x=>x===255))throw Error("test filler");tmp.splice(pc-0x1200,code.length,...code);
 const c=machine({...base,chunks:[{start:0x1200,bytes:tmp}]});
 return (a,b,shared,extra)=>{let q=c.m;q[0xc6]=shared;q[0xf5]=extra;q[0x4fe]=0x12;q[0x4ff]=0;c.start(pc,{a,b,sp:0x4fd,cc:0});for(let i=0;i<5;i++)c.tick();let s=c.state();return {a:s.a,b:s.b,pc:s.pc,sp:s.sp,cycles:c.clock()}};
}
function matrix(machine,base,image){
 const calc=arithmetic(machine,base,image),stats={pairs:0,checks:0,referenceCalls:0,primaryCalls:0,lookupCalls:0,tailContexts:0,nonzeroCommon:0,offsetPath:0,finalVSet:0,helperCycles:[],issues:0},issues=[];
 const ck=(ok,k,r)=>{stats.checks++;if(!ok){stats.issues++;if(issues.length<6)issues.push({k,r})}};
 const contexts=[{offset:0,speed:0},{offset:127,speed:0},{offset:128,speed:0},{offset:255,speed:0},{offset:91,speed:1},{offset:91,speed:0,coolant:194},{offset:91,speed:0,gate:0},{offset:91,speed:0,hold:64},{offset:91,speed:0,b7:1}];
 for(let a=0;a<256;a++)for(let ais of [0,8])for(let ctx of contexts){
 const o={a,ais,...ctx},ref=run(machine,base,image,{...o,af:0});stats.referenceCalls++;
 for(let af of [1,25,26,230,231,255]){let r=run(machine,base,image,{...o,af});stats.pairs++;stats.primaryCalls++;stats.lookupCalls+=r.lookup;stats.offsetPath+=+r.usedOffset;stats.finalVSet+=+r.vAtFinal;let h=calc(r.neutral,r.trimmed,r.shared,r.extra);if(!stats.helperCycles.includes(h.cycles))stats.helperCycles.push(h.cycles);
 ck(!r.err&&!ref.err&&r.pc===4608&&ref.pc===4608&&r.sp===1279&&r.visits===1&&r.publication===1&&r.lookup<=1,"native once",{o,af,r,ref});
 ck(h.a===ref.c8&&h.b===r.c8&&h.pc===4608&&h.sp===1279,"dual pair",{o,af,r,ref,h});
 ck(r.effects.join()===ref.effects.join()&&r.shared===ref.shared&&r.extra===ref.extra&&!r.vAtFinal,"effects / operands",{o,af,r,ref});
 }}
 for(let a of [0,1,63,126,127,128,129,192,254,255])for(let t of [0,1,127,128,255])for(let shared of [0,1,63,127,128,192,255])for(let offset of [0,1,127,128,255])for(let speed of [0,1]){
 const o={entry:0xab68,offset,speed,common:shared},n=run(machine,base,image,{...o,a}),r=run(machine,base,image,{...o,a:t}),h=calc(a,t,shared,r.extra);stats.tailContexts++;stats.nonzeroCommon+=+(shared!==0);ck(!n.err&&!r.err&&n.pc===4608&&r.pc===4608&&n.visits===1&&r.visits===1&&h.a===n.c8&&h.b===r.c8&&n.effects.join()===r.effects.join()&&!r.vAtFinal,"arbitrary tail",{o,a,t,n,r,h});
 }
 return {stats,issues};
}
const result=matrix(machine,base,patch(bytes));console.log(JSON.stringify(result,null,2));if(result.stats.issues||result.stats.pairs!==27648||result.stats.tailContexts!==3500)process.exitCode=2;
