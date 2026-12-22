// In-memory research only. No BIN output. Requires hash-pinned C3 and composite.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
const [c3Path,compositePath]=process.argv.slice(2);
function input(p,sha){const b=fs.readFileSync(p);if(b.length!==60928||crypto.createHash('sha256').update(b).digest('hex')!==sha)throw Error('Unexpected input '+p);return Array.from(b);}
const c3=input(c3Path,'3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b');
const composite=input(compositePath,'81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13');
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const o=p=>p-0x1200,hex=s=>s.split(/\s+/).map(x=>parseInt(x,16));
function put(b,p,old,next){old=hex(old);next=hex(next);if(old.length!==next.length||old.some((v,i)=>b[o(p)+i]!==v))throw Error('signature '+p.toString(16));b.splice(o(p),old.length,...next);}
const sum=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;
function patch(raw,cave=false){let b=raw.slice();if(cave){put(b,0x4d06,'25 27 97 b8 0e','7e e1 4e 01 01');put(b,0xe14e,'ff ff ff ff ff ff ff ff ff ff ff ff','25 06 97 b8 0e 7e 4d 0b 0e 7e 4d 30');}else{put(b,0x4d06,'25 27 97 b8 0e b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 09 a6 00 2a 0e','25 02 97 b8 0e 25 23 b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 07 2b 0e');}put(b,0x4c44,'23','d9');put(b,0x4c65,'02','b8');b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-sum(b))&255;if(sum(b)!==0x33)throw Error('checksum');return b;}
const test=patch(c3),ref=patch(c3,true),composed=patch(composite);
const cpu=x=>machine({...base,chunks:[{start:0x1200,bytes:x}]});
let c=cpu(test),d=cpu(ref),checks=0,cases=0,redirected=0,compositeCases=0,irqCases=0;
function ck(ok,msg){checks++;if(!ok)throw Error(JSON.stringify(msg));}
function st(c){let {a,b,x,y,sp,pc,cc}=c.state();return [a,b,x,y,sp,pc,cc].join();}
function seed(c,ptr,old,af,op,t,redirect,monitor,hold){let m=c.m;m.fill(0,0,0x400);m[0x49e]=0;m[0x464]=0;m[0x465]=180;m[0x466]=1;m[0x33]=200;m[0xb9]=ptr;m[0x0d+ptr]=old;m[0xaf]=af;m[0x65]=op;m[0x9a]=1;m[0x9b]=0x13;m[0xb8]=t;m[0xd9]=redirect;m[0xdb]=hold;m[0x117]=monitor;m[0x26]=old;m[0x27]=old;m[0x28]=old;}
function pair(ptr,old,af,op,t,redirect,monitor,hold){
 for(let u of [c,d]){seed(u,ptr,old,af,op,t,redirect,monitor,hold);u.runSlice(0x4ca9,0x1200,{a:0x5a,b:0xa5,x:0x1234,y:0x4321,cc:0},true);}
 ck(st(c)===st(d),{ptr,old,af,op,t,redirect,type:'ABI'});
 ck(c.m.slice(0,0x400).every((v,i)=>v===d.m[i]),{ptr,old,af,op,t,redirect,type:'RAM'});
}
for(let ptr=0;ptr<14;ptr++)for(let old=0;old<256;old++)for(let af of [0,127,128,255])for(let op of [0,128])for(let t of [0,(op?9:8)-1,op?9:8,255]){pair(ptr,old,af,op,t,0,0,0);cases++;}
for(let ptr of [2,5,13])for(let old of [0,127,128,255,42])for(let af of [0,127,128,255])for(let op of [0,128])for(let t of [0,7,8,9,255])for(let hold of [0,16])for(let monitor of [0,4]){pair(ptr,old,af,op,t,1,monitor,hold);redirected++;}
let u=cpu(composed),m=u.m,s=x=>x<128?x:x-256;
for(let ptr=0;ptr<14;ptr++)for(let d9 of [0,1])for(let fl37 of [0,8])for(let db of [0,16])for(let af of [0,127,128,255])for(let open of [0,128])for(let timer of [0,7,8,9,255])for(let mode of ['normal','belowPW','inhibit','override','invalidBaro']){
 seed(u,ptr,0x7f,af,open,timer,d9,0,db);m[0x49e]=mode==='override'?16:0;m[0x466]=mode==='invalidBaro'?0:1;m[0x26]=0x80;m[0x27]=0x22;m[0x28]=0x99;m[0x66]=mode==='inhibit'?4:0;m[0x9b]=mode==='belowPW'?0x12:0x13;m[0x37]=fl37;
 let target=0xd+ptr,expectedAF=af,expectedDB=d9?db:0,threshold=open?9:8;
 if(mode!=='invalidBaro'&&d9&&!fl37&&[2,5,13].includes(ptr)){target=ptr===13?0x26:ptr===2?0x27:0x28;if(!db){expectedAF=0;expectedDB=16;}}
 let prior=m[target],update=mode==='normal'&&timer>=threshold,expected=update?Math.min(127,Math.max(-128,s(prior)+(expectedAF&128?-1:1)))&255:prior,et=mode==='invalidBaro'?0:update?timer-threshold:mode==='normal'?timer:Math.min(timer,threshold);
 u.runSlice(0x4ca9,0x1200,{cc:0},true);ck(m[target]===expected,{ptr,mode,type:'cell'});
 ck(m[0xaf]===(mode==='invalidBaro'?af:expectedAF)&&m[0xdb]===(mode==='invalidBaro'?db:expectedDB),{ptr,mode,type:'AFDB'});
 ck(m[0xba]===(mode==='invalidBaro'?0:expected)&&m[0xb8]===et,{ptr,mode,type:'BA/B8'});
 ck(u.state().sp===0x4ff&&!(u.state().cc&16),{ptr,mode,type:'ABI'});compositeCases++;
}
let irqCycles=[];
for(let ptr=0;ptr<14;ptr++)for(let open of [0,128])for(let timer of [0,(open?9:8)-1,open?9:8,255])for(let tc of [0,0x3f00]){
 let run=irq=>{let v=cpu(test),m=v.m;m[0x465]=180;m[0x466]=1;m[0x33]=200;m[0xb9]=ptr;m[0xd+ptr]=42;m[0x65]=open;m[0x9a]=1;m[0x9b]=0x13;m[0xb8]=timer;m[0x100e]=tc>>8;m[0x100f]=tc&255;m[0x478]=5;m[0x1025]=255;m[0x1024]=0x80;m[0x4fe]=0x12;m[0x4ff]=0;v.start(0x4ca9,{cc:0,sp:0x4fd,x:0x1234,y:0x400});let entered=false,declined=false,restored=false,cy=0;
 for(let i=0;i<1000;i++){let p=v.state().pc;if(p===0x1200)break;if(irq&&p===0x4d06)declined=!v.enterInterrupt(0xffde);if(irq&&p===0x4d0b&&!entered){let old=st(v),start=v.clock();entered=v.enterInterrupt(0xffde);if(!entered)throw Error('TOF rejected');for(let j=0;j<100;j++){if(v.state().pc===0x4d0b){restored=st(v)===old;break;}v.tick();}cy=v.clock()-start;}v.tick();}return {v,m,entered,declined,restored,cy};};
 let n=run(false),q=run(true);ck(q.entered&&q.declined&&q.restored,{ptr,type:'IRQ'});ck(st(n.v)===st(q.v),{ptr,type:'state'});ck([0xd+ptr,0xba,0xb8,0xaf].every(p=>q.m[p]===n.m[p]),{ptr,type:'ram'});ck(q.m[0x478]===(5+(tc<0x3f00?1:0))&&q.m[0x1025]===0x7f,{tc,type:'TOF'});ck(q.v.clock()-n.v.clock()===q.cy,{ptr,type:'cycles'});irqCycles.push(q.cy);irqCases++;
}
console.log(JSON.stringify({cases,redirected,compositeCases,irqCases,checks,irqCycles:[Math.min(...irqCycles),Math.max(...irqCycles)],changed:test.filter((v,i)=>v!==c3[i]).length,checksum:sum(test),status:'in-memory only; no engine or bench release'},null,2));
