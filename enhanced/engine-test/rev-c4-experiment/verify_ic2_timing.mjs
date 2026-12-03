// IC2 selected CFG timing, CONFIG2=80; fixed edge-test outcomes, remaining paths overapproximated.
import {readFileSync} from 'node:fs';
function audit(m){
const word=p=>m[p]*256+m[p+1],sx=x=>x<128?x:x-256,hex=x=>x.toString(16).padStart(4,"0");
let dtcCost=0;function decode(pc){let p=pc,pg=0,o=m[p++];if([0x18,0x1a,0xcd].includes(o)){pg=o;o=m[p++]}
let len=0,t=0,type="next";const fixed={1:2,2:41,3:41,4:3,5:3,6:2,7:2,8:3,9:3,10:2,11:2,12:2,13:2,14:2,15:2,16:2,17:2,22:2,23:2,25:2,27:2,48:3,49:3,50:4,51:4,52:3,53:3,54:3,55:3,56:5,57:5,58:3,59:12,60:4,61:10,143:3};
if(!pg&&o>=0x20&&o<=0x2f){len=1;t=3;type=o===0x20?"bra":o===0x21?"next":"cond"}
else if(!pg&&[0x12,0x13,0x14,0x15].includes(o)){len=o<0x14?3:2;t=6;if(o<0x14)type="cond"}
else if((!pg||pg===0x18)&&[0x1c,0x1d,0x1e,0x1f].includes(o)){len=o>=0x1e?3:2;t=7+Number(!!pg);if(o>=0x1e)type="cond"}
else if(!pg&&[0x7e,0xbd,0x8d,0x9d].includes(o)){len=[0x8d,0x9d].includes(o)?1:2;t=o===0x7e?3:o===0x9d?5:6;type=o===0x7e?"jmp":"call"}
else if((!pg||pg===0x18)&&[0xad,0x6e].includes(o)){len=1;t=(o===0xad?6:3)+Number(!!pg);type=o===0xad?"icall":"ijmp"}
else if(!pg&&fixed[o]){t=fixed[o];if(o===0x39)type="rts";if(o===0x3b)type="rti"}
else if(pg===0x18&&[8,9,48,53,56,58,60,143].includes(o))t=fixed[o]+1;
else if(!pg&&(o>>4===4||o>>4===5)&&[0,3,4,6,7,8,9,10,12,13,15].includes(o&15))t=2;
else if((!pg||pg===0x18)&&(o>>4===6||o>>4===7)&&[0,3,4,6,7,8,9,10,12,13,15].includes(o&15)){len=o>>4===7?2:1;t=6+Number(!!pg)}
else if(o>=0x80){let mode=(o>>4)&3,lo=o&15,g=o>=0xc0;len=mode===3?2:1;
if((!pg||pg===0x18||pg===0x1a||pg===0xcd)&&(!g&&[3,12].includes(lo)||g&&lo===3)){if(!mode)len=2;t=[4,5,6,6][mode]+Number(!!pg)}
else if((!pg||pg===0x18||pg===0x1a||pg===0xcd)&&((g&&[12,13,14,15].includes(lo))||(!g&&[14,15].includes(lo)))){if(!mode)len=2;t=[3,4,5,5][mode]+Number(!!pg)}
else if((!pg||pg===0x18)&&[0,1,2,4,5,6,7,8,9,10,11].includes(lo))t=[2,3,4,4][mode]+Number(!!pg);
}
if(!t)throw Error("opcode "+hex(pc)+" "+hex(pg)+":"+hex(o));let next=p+len,dest=type==="cond"||type==="bra"||o===0x8d?next+sx(m[next-1]):type==="jmp"||type==="call"?o===0x9d?m[p]:word(p):null;return {pc,o,pg,t,next,type,dest}}

return decode;}
function walk(m,d){
 const check=(v,s)=>{if(!v)throw Error(s)};
 check(m[0xb812]===128,"CONFIG2");
 const profiles=[];
 for(let outcome of [0,1,2,3]){let counts=0,min=Infinity,max=0,minClear=Infinity,maxClear=0,peak=0,longest=null;
 let forced=new Map([[0xb001,outcome===0],[0xb006,outcome===1],[0xb00b,outcome===2],[0xb015,true],[0xb09e,true],[0xb122,true]]);
 function rec(pc,ret,t,path,clear=0){
  check(path.length<300,"acyclic budget");
  let a=d(pc);t+=a.t;path=[...path,pc];peak=Math.max(peak,2*ret.length);
  if(pc===0xb111)clear=t;
  if(a.type==="rti"){check(ret.length===0&&clear>0,"exit");counts++;min=Math.min(min,t);minClear=Math.min(minClear,clear);maxClear=Math.max(maxClear,clear);if(t>max){max=t;longest=path;}return}
  if(a.type==="call")rec(a.dest,[...ret,a.next],t,path,clear);
  else if(a.type==="rts"){check(ret.length,"return");rec(ret.at(-1),ret.slice(0,-1),t,path,clear)}
  else if(a.type==="jmp"||a.type==="bra")rec(a.dest,ret,t,path,clear);
  else if(a.type==="cond"){for(let target of forced.has(pc)?[forced.get(pc)?a.dest:a.next]:[a.dest,a.next])rec(target,ret,t,path,clear);}
  else if(a.type==="next")rec(a.next,ret,t,path,clear);
  else throw Error("indirect");
 }
 rec(0xaffa,[],12,[]);
 profiles.push({outcome,paths:counts,min,max,minClear,maxClear,peak,longest:longest.map(x=>x.toString(16))});
 }
 return profiles;
}
for(const path of process.argv.slice(2)){let b=readFileSync(path);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(walk(m,audit(m)),null,2));}
