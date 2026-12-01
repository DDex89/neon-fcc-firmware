// Phase-3 injector mask and loop termination invariants, exact C3 spans.
// node verify_tic1_mask_loops.mjs <C3-or-compatible-C4.bin>
import {readFileSync} from 'node:fs';
function audit(m){
const check=(v,msg)=>{if(!v)throw Error(msg)},sig=(a,s)=>{let b=s.split(" ").map(x=>parseInt(x,16));check(b.every((v,i)=>m[a+i]===v),"signature "+a.toString(16))};
sig(0x8b79,"2b 33 c6 08 d7 fb ce 82 2d f6 04 49 3a c6 10 a1 00 0d 2d 01 0c 3a 76 00 fb 24 f4 d6 fb 56 57 57 57 da cd 17 53 27 79 94 ce 97 ce d7 fd da cd d7 cd");
sig(0x8229,"04 08 01 02");
sig(0x8d04,"fe fd fb f7 fe fd ce 8d 04 5a 26 0b 81 04 25 07 c6 02 81 06 27 01 5c 3a d6 fd 39");
sig(0x8c05,"5c 44 24 fc 27 0e bd 8d 0a e4 00 d7 fd 96 dc 20 e0");
sig(0x8c28,"5c 44 24 fc 27 59");
sig(0x8d73,"ce c5 5f 3a a6 00 26 88 38 7e 8c 87");
let builder=0,nonzero=0,maxRotate=0;
for(let c=0;c<16;c++)for(let cd=0;cd<256;cd++){let a=8,C=0,k=0;do{let v=a;a=(a>>>1)|(((c>>k)&1)<<7);C=v&1;k++;check(k<=4,"rotate termination")}while(!C);
let b=(a>>>1)|(C<<7);for(let j=0;j<3;j++)b=(b>>>1)|(b&128);
b=(~(b|cd))&255;check(b<=15,"four-bit mask");if(b)nonzero++;maxRotate=Math.max(maxRotate,k);builder++}
function scan(v){let a=v,b=0,c=0;for(let j=0;j<8;j++){b=(b+1)&255;c=a&1;a>>>=1;if(c)return {index:b,rest:a,iterations:j+1}}return null}
function clearIndex(index,a){let b=index-1;if(!b&&a>=4){b=2;if(a!==6)b++}return b}
let scans=0,updates=0,maxScan=0,outer=0,maxOuter=0,zero=scan(0)===null;
for(let mask=1;mask<16;mask++){let z=scan(mask);check(z.index>=1&&z.index<=4,"scan");maxScan=Math.max(maxScan,z.iterations);scans++;if(z.rest){let b=clearIndex(z.index,z.rest);check(b>=0&&b<=3,"clear index");let next=mask&m[0x8d04+b];check(next>0&&next<=15,"nonzero preservation");updates++}
for(let dc=0;dc<256;dc++){let v=mask,a=dc,iterations=0;while(a&15){iterations++;check(iterations<=15,"outer bound");a=(a-1)&255;let q=scan(v);check(q,"nonzero");if(!q.rest)break;v&=m[0x8d04+clearIndex(q.index,q.rest)];check(v>0&&v<=15,"outer mask")}maxOuter=Math.max(maxOuter,iterations);outer++}}
return {builder,nonzero,maxRotate,scans,updates,maxScan,outer,maxOuter,zeroScanNeverSetsCarry:zero,tableCounts:[0xc549,0xc554,0xcdde].map(a=>({address:a.toString(16),count:m[a]})),scope:"Selected phase-3 mask/scan semantic abstraction, verified signatures. Assumes no asynchronous mutation and correct entrance; no whole ISR WCET."}
}
const b=readFileSync(process.argv[2]);if(b.length!==60928)throw Error('ROM size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(audit(m),null,2));
