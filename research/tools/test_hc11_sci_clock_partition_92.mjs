// Synthetic clean 8N1 data only: invariance under host clock partitioning.
import assert from 'node:assert/strict';
import {sciComposed} from './fcc_sci_composed_model.mjs';
const C=0x102d,S=0x102e,D=0x102f;
const pattern=[0,255,85,170,1,128,127,254];
let checks=0,cases=0,frames=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
function snapshot(d){return {state:d.state(),completed:d.completed,discarded:d.discarded,resets:d.resets};}
function advance(d,end,kind){
 const start=d.state().now,span=end-start;
 const cuts=kind===0?[]:kind===1?[0,1,span-1]:kind===2?[Math.floor(span/3),Math.floor(span/2),Math.floor(2*span/3)]:[0,Math.floor(span/4),Math.floor(span/2),Math.floor(3*span/4),span];
 for(const k of [...new Set(cuts)].filter(k=>k>=0&&k<=span).sort((a,b)=>a-b))d.advance(start+k);
 d.advance(end);
}
for(let p=0;p<4;p++)for(let r=0;r<8;r++)for(const origin of [0,2**31,2**40])for(const gapFrames of [0,1,2]){
 const baud=16*p+r,f=160*[1,3,4,13][p]*2**r;
 const devices=Array.from({length:4},()=>sciComposed({baud,clock:origin}));
 const all=(fn)=>devices.forEach((d,i)=>fn(d,i));
 const compare=()=>{for(let i=1;i<devices.length;i++)eq(snapshot(devices[i]),snapshot(devices[0]),'partition-independent state');};
 all(d=>d.write(C,12));all((d,i)=>advance(d,origin+f,i));compare();
 let t=origin+f;
 for(let j=0;j<pattern.length;j++){
  const tx=pattern[j],rx=pattern[pattern.length-1-j];
  all(d=>{eq(d.read(S),192,'ready at clean frame');d.write(D,tx);d.receiveAt(t,rx);});compare();
  all((d,i)=>advance(d,t+f,i));compare();
  all(d=>{eq(d.read(S),224,'clean completed RX/TX');eq(d.read(D),rx,'received value');eq(d.read(S),192,'RX consumed');});compare();
  eq(devices[0].completed.at(-1),{kind:'data',value:tx,start:t,end:t+f},'absolute frame schedule');
  t+=f;
  if(gapFrames){t+=gapFrames*f;all((d,i)=>advance(d,t,i));compare();all(d=>{eq(d.read(S),208,'idle notification');d.read(D);eq(d.read(S),192,'idle consumed');});compare();}
  frames++;
 }
 all(d=>{eq(d.completed.length,pattern.length+1,'history length');eq(d.discarded.length,0,'no lost bytes');eq(d.state().now,t,'final clock');});compare();cases++;
}
console.log(JSON.stringify({checks,cases,frames,partitions:4}));
