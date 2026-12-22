// Selected O2/AM control-flow regression only. No output BIN.
// E14E is a TEST-ONLY scratch ROM location inside an unqualified diagnostic
// table. It is NOT an approved patch placement. Do not use this image in ECU.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
const [alphaFile,c3File]=process.argv.slice(2);
if(!alphaFile||!c3File)throw Error('Usage: node tools/probe_fcc_o2_live_targets.mjs ALPHA.bin C3.bin');
function input(file,sha){let b=fs.readFileSync(file);if(b.length!==60928||crypto.createHash('sha256').update(b).digest('hex')!==sha)throw Error('Unexpected input '+file);return Array.from(b);}
const alpha=input(alphaFile,'248750deaa471a466f95bb2b6dc68ac8573b293ca7693311614812809f9094f9');
const raw=input(c3File,'3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b');
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const o=x=>x-0x1200,test=raw.slice();
function put(p,old,next){if(old.length!==next.length||old.some((v,i)=>test[o(p)+i]!==v))throw Error('Old signature '+p.toString(16));test.splice(o(p),old.length,...next);}
put(0x4d06,[0x25,0x27,0x97,0xb8,0x0e],[0x7e,0xe1,0x4e,1,1]);
put(0xe14e,Array(12).fill(255),[0x25,6,0x97,0xb8,0x0e,0x7e,0x4d,0x0b,0x0e,0x7e,0x4d,0x30]);
put(0x4c44,[0x23],[0xd9]);put(0x4c65,[2],[0xb8]);
const sum=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;
test[o(0xff50)]=(test[o(0xff50)]+test[o(0xb805)]-sum(test))&255;
if(sum(test)!==0x33)throw Error('checksum');
let cpu=x=>machine({...base,chunks:[{start:0x1200,bytes:x}]}),c=cpu(test),stock=cpu(alpha);
let checks=0,counts={},branchCount={lean:0,secondary:0};
function ck(v,msg){checks++;if(!v)throw Error(JSON.stringify(msg));}
function seed(c){let m=c.m;m.fill(0,0,0x400);m[0x49e]=0;m[0x465]=180;m[0x464]=0;m[0x466]=1;m[0x33]=200;m[0x4b2]=0;m[0x4b3]=0;return m;}
function state(c){let {a,b,x,y,sp,pc,cc}=c.state();return [a,b,x,y,sp,pc,cc];}
function run(c,p,a=0){c.runSlice(p,0x1200,{a,b:0x55,x:0x1234,y:0x4321,cc:0},true);}
let n=0;
for(let ptr=0;ptr<14;ptr++)for(let op of [0,128])for(let t=0;t<=(op?9:8)+1;t++)for(let old of [0,0x7f,0x80,0xff,42])for(let af of [0,0x80,0x7f,0xff]){
 for(let u of [stock,c]){let m=seed(u);m[0xb9]=ptr;m[0x0d+ptr]=old;m[0x65]=op;m[0x9a]=1;m[0x9b]=0x13;m[0xb8]=t;m[0xaf]=af;run(u,0x4ca9);}
 let m=c.m,z=stock.m;ck([0xd+ptr,0xba,0xb8,0xaf].every(p=>m[p]===z[p]),{ptr,op,t,old,af,type:'ram'});
 ck(c.state().sp===stock.state().sp&&!(c.state().cc&16)&&c.state().pc===0x1200,{ptr,op,t,old,af,type:'abi'});n++;
}
counts.adaptive=n;n=0;
for(let mode of ['lean','secondary'])for(let prior=0;prior<256;prior++)for(let delta=0;delta<256;delta++){
 let s=x=>x<128?x:x-256,sat=Math.min(127,Math.max(-128,s(prior)+s(delta)));
 let reject=mode==='lean'?sat<0:sat>=0&&sat>raw[o(0xcce8)];if(!reject)continue;
 for(let u of [stock,c]){let m=seed(u);m[0xaf]=prior;m[0x73]=mode==='lean'?4:0;m[0x112]=mode==='secondary'?4:0;run(u,0x4c24,delta);}
 ck(c.m[0xaf]===prior&&stock.m[0xaf]===prior,{mode,prior,delta,type:'af'});
 ck(state(c).join()===state(stock).join(),{mode,prior,delta,type:'abi',actual:state(c),reference:state(stock)});n++;branchCount[mode]++;
}
counts.rejectedFeedback=n;
console.log(JSON.stringify({counts,branchCount,checks,changed:test.filter((v,i)=>v!==raw[i]).length,checksum:sum(test),placement:'TEST ONLY; E14E diagnostic table not qualified'},null,2));
