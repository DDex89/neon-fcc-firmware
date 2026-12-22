// Research-only FeedbackGuard relocation: no ROM output, no changed flag-write order.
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








function compactGuard(raw){
 let b=raw.slice();const o=p=>p-0x1200;const put=(p,old,nn)=>{let a=old.split(" ").map(x=>parseInt(x,16)),z=nn.split(" ").map(x=>parseInt(x,16));if(a.length!==z.length||b.slice(o(p),o(p)+a.length).join()!==a.join())throw Error("signature "+p.toString(16));b.splice(o(p),a.length,...z)};
 put(0xdf05,"30","2c");put(0xdf0a,"35","2a");put(0xdf27,"0e","0a");put(0xdf2c,"13","08");put(0xdf2e,"15","0a");
 put(0xdf32,"01 01 01 01 7e b5 f2 01 01 01 01 01 01 01 33 32 0d 39 33 32 0c 39","7e b5 f2 33 32 0d 39 33 32 0c 39 ff ff ff ff ff ff ff ff ff ff ff");
 put(0xb5ef,"7e df 40","7e df 35");put(0xb5fa,"7e df 44","7e df 39");
 const s=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-s(b))&255;if(s(b)!==0x33)throw Error("checksum");return b;
}
function run(machine,base,image,{flags,map,baro=200,fault,stop,cc,a,b,x,entry=0xdf00,wot=0}){
 const c=machine({...base,chunks:[{start:0x1200,bytes:image}]}),q=c.m;q[0x466]=flags;q[0x464]=map>>8;q[0x465]=map&255;q[0x33]=baro;q[0x58]=fault;q[0x71]=stop;q[0x65]=0x10|wot;q[0x66]=0;q[0x8b]=180;q[0xaf]=33;q[0xba]=42;q[0xb8]=77;q[0xbc]=88;q[0x43b]=0x55;q[0x4fe]=0x12;q[0x4ff]=0;q[0x20]=0xa7;
 c.start(entry,{a,b,x,y:0x400,sp:0x4fd,cc});let min=1279,err=null,seen=[],writes=[];let endpoints=[0x1200,0x48ea,0x4972,0x4cac,0x4d30,0x77c8,0x77e0,0x77ec];
 for(let i=0;i<250;i++){let s=c.state();min=Math.min(min,s.sp);if(endpoints.includes(s.pc))break;seen.push(s.pc);let old=q[0x466];try{c.tick()}catch(e){err=String(e);break}if(q[0x466]!==old)writes.push({at:c.clock(),value:q[0x466]});}
 let s=c.state();return {abi:[s.pc,s.a,s.b,s.x,s.y,s.cc,s.sp],ram:Array.from(q.slice(0,0x500)),cycles:c.clock(),min,err,seen,writes}
}
function matrix(machine,base,image,trial){let s={pairs:0,checks:0,issues:0,allow:0,inhibit:0,wrappers:0,wrapperChecks:0,cyclesDelta:[],maxGuardE:0,min:1279},issues=[];function pair(o,wrapper=false){let r=run(machine,base,image,o),t=run(machine,base,trial,o),dt=t.cycles-r.cycles;s[wrapper?"wrappers":"pairs"]++;s[wrapper?"wrapperChecks":"checks"]+=5;if(!s.cyclesDelta.includes(dt))s.cyclesDelta.push(dt);s.min=Math.min(s.min,r.min,t.min);if(!wrapper){s[(r.abi[5]&1)?"inhibit":"allow"]++;s.maxGuardE=Math.max(s.maxGuardE,r.cycles)}if(r.err||t.err||r.abi.join()!==t.abi.join()||r.ram.join()!==t.ram.join()||r.min!==t.min||dt!==0||JSON.stringify(r.writes)!==JSON.stringify(t.writes)||(!wrapper&&r.abi[0]!==0x1200)){s.issues++;if(issues.length<4)issues.push({o,r:{...r,ram:undefined},t:{...t,ram:undefined}})}}
 for(let flags=0;flags<256;flags++)for(let map of [0,180,195,196,197,200,201,325])for(let fault of [0,0x20,0x80,0xa0])for(let stop of [0,0x80]){let cc=(flags+map+fault+stop)&63;pair({flags,map,fault,stop,cc,a:(flags^map)&255,b:(flags+fault)&255,x:0x1234})}
 for(let entry of [0xdf48,0xdf64,0xdf79,0xdf8f,0xdfa1])for(let flags of [0,1,0x21,0x41,0x81,0xa1,0xe1,255])for(let map of [180,196,197,200,201,325])for(let fault of [0,0x20,0x80,0xa0])for(let stop of [0,128])for(let wot of [0,1])pair({entry,flags,map,fault,stop,wot,cc:0,a:55,b:66,x:0x20},true)
 return {stats:s,issues}
}
const image=patch(bytes),result=matrix(machine,base,image,compactGuard(image));console.log(JSON.stringify(result,null,2));if(result.stats.issues||result.stats.pairs!==16384||result.stats.wrappers!==3840)process.exitCode=2;
