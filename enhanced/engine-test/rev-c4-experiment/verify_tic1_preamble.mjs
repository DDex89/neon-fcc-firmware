// TIC1 bounded preamble. NXP M68HC11E Rev5.1 Table 4-2.
// node verify_tic1_preamble.mjs <C3-or-compatible-C4.bin>
import {readFileSync} from 'node:fs';
function audit(m){
 const check=(v,msg)=>{if(!v)throw Error(msg)},hex=x=>x.toString(16).padStart(4,"0"),sx=x=>x<128?x:x-256,w=p=>m[p]*256+m[p+1];
 const seen=new Set(),memo=new Map(),active=new Set();
 function decode(pc){let p=pc,pg=0,o=m[p++];if([0x18,0x1a,0xcd].includes(o)){pg=o;o=m[p++]}
 let len=0,t=0,type="next";const fixed={0x16:2,0x17:2,0x46:2,0x48:2,0x49:2,0x4c:2,0x4f:2,0x56:2,0x58:2,0x59:2,0x5f:2};
 if(!pg&&o>=0x20&&o<=0x2f){len=1;t=3;type=o===0x20?"jump":"cond"}
 else if(!pg&&[0x12,0x13,0x14,0x15].includes(o)){len=o<0x14?3:2;t=6;if(o<0x14)type="cond"}
 else if((!pg||pg===0x18)&&[0x1c,0x1d,0x1e,0x1f].includes(o)){len=o>=0x1e?3:2;t=7+Number(!!pg);if(o>=0x1e)type="cond"}
 else if(!pg&&o===0x7e){len=2;t=3;type="abs"}
 else if(!pg&&fixed[o])t=fixed[o];
 else if(pg===0x18&&[0x8f,0x3a].includes(o))t=4;
 else if(!pg&&[0x74,0x7a,0x7c,0x7d,0x7f].includes(o)){len=2;t=6}
 else if(o>=0x80){let mode=(o>>4)&3,lo=o&15,g=o>=0xc0;len=mode===3?2:1;
 if((!pg||pg===0x18||pg===0x1a||pg===0xcd)&&(!g&&[3,12].includes(lo)||g&&lo===3)){if(!mode)len=2;t=[4,5,6,6][mode]+Number(!!pg)}
 else if((!pg||pg===0x18||pg===0x1a||pg===0xcd)&&((g&&[12,13,14,15].includes(lo))||(!g&&[14,15].includes(lo)))){if(!mode)len=2;t=[3,4,5,5][mode]+Number(!!pg)}
 else if((!pg||pg===0x18)&&[0,1,2,4,5,6,7,8,9,10,11].includes(lo))t=[2,3,4,4][mode]+Number(!!pg)}
 check(t,"unknown dispatcher "+hex(pc)+" "+hex(o));let next=p+len,dest=type==="cond"||type==="jump"?next+sx(m[next-1]):type==="abs"?w(p):null;return {t,next,dest,type}}
 function walk(pc){if(pc===0x7ac4)return {call:{min:0,max:0,paths:1}};if(pc===0x7ac7)return {skip:{min:12,max:12,paths:1}};check(pc>=0x798e&&pc<0x7ac4,"range "+hex(pc));if(memo.has(pc))return memo.get(pc);check(!active.has(pc),"cycle");active.add(pc);seen.add(pc);let d=decode(pc),ns=d.type==="cond"?[d.next,d.dest]:d.type==="jump"||d.type==="abs"?[d.dest]:[d.next],out={};for(let q of ns)for(let [k,v] of Object.entries(walk(q))){let e=out[k]??{min:Infinity,max:0,paths:0};e.min=Math.min(e.min,v.min+d.t);e.max=Math.max(e.max,v.max+d.t);e.paths+=v.paths;out[k]=e}active.delete(pc);memo.set(pc,out);return out}
 const dispatch=walk(0x798e);check(m[0x7ac4]===0x18&&m[0x7ac5]===0xad&&m[0x7ac6]===0&&m[0x7ac7]===0x3b,"dispatch tail");
 return{dispatcher:dispatch,uniqueInstructions:seen.size,callOverhead:7,returnRTI:12,scope:"Both forward branch outcomes; dispatcher body only, no vector entry or handler body."}
}
const b=readFileSync(process.argv[2]);if(b.length!==60928)throw Error('ROM size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(audit(m),null,2));
