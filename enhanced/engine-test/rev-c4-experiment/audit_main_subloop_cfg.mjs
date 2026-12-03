// Selected acyclic direct-call CFG bounds; unresolved paths intentionally have no bound.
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

function analyze(m,d){
 const hex=p=>p.toString(16).padStart(4,"0"),word=p=>m[p]*256+m[p+1],inCode=p=>p>=0x1200&&p<0xb600||p>=0xda0c&&p<0xe000||p>=0xe229&&p<0xffd6;
 const memo=new Map(),active=new Set();
 function routine(start){
  if(start===0xfbd5)return {min:105,max:105,issues:[],masked:[],cli:[],cop:[0xfbe9],nodes:12};
  if(active.has(start))return {min:null,max:null,issues:["recursion:"+hex(start)],masked:[],cli:[],cop:[],nodes:0};
  if(memo.has(start))return memo.get(start);
  active.add(start);
  let pcMemo=new Map(),visiting=new Set(),issues=new Set(),masked=new Set(),cli=new Set(),cop=new Set();
  function pc(p){
   if(visiting.has(p)){issues.add("loop:"+hex(p));return null;}
   if(pcMemo.has(p))return pcMemo.get(p);
   if(!inCode(p)){issues.add("outside:"+hex(p));return null;}
   if(pcMemo.size+visiting.size>5000){issues.add("limit:"+hex(p));return null;}
   let a;try{a=d(p)}catch(e){issues.add("decode:"+hex(p));return null;}
   visiting.add(p);let r=null;
   if(a.o===0x0f&&!a.pg)masked.add(p);if(a.o===0x0e&&!a.pg)cli.add(p);
   if(p===0x92e3||p===0xfbe9||p===0xfbc0)cop.add(p);
   if(a.type==="rts")r=[a.t,a.t];
   else if(a.type==="call"){
    let sub=routine(a.dest);for(let x of sub.issues)issues.add(x);for(let x of sub.masked)masked.add(x);for(let x of sub.cli)cli.add(x);for(let x of sub.cop)cop.add(x);
    let z=pc(a.next);if(z&&sub.min!==null)r=[a.t+sub.min+z[0],a.t+sub.max+z[1]];
   }else if(a.type==="cond"){let targets=p===0x93de?[a.dest]:[a.next,a.dest];let v=targets.map(pc);if(v.every(Boolean))r=[a.t+Math.min(...v.map(x=>x[0])),a.t+Math.max(...v.map(x=>x[1]))];}
   else if(a.type==="bra"||a.type==="jmp"){let z=pc(a.dest);if(z)r=[a.t+z[0],a.t+z[1]];}
   else if(a.type==="next"){if(!a.pg&&[0x06,0x35,0x8e].includes(a.o))issues.add("state:"+hex(p));let z=pc(a.next);if(z)r=[a.t+z[0],a.t+z[1]];}
   else issues.add(a.type+":"+hex(p));
   visiting.delete(p);pcMemo.set(p,r);return r;
  }
  let r=pc(start);active.delete(start);let ans={min:r&&!issues.size?r[0]:null,max:r&&!issues.size?r[1]:null,issues:[...issues].sort(),masked:[...masked],cli:[...cli],cop:[...cop],nodes:pcMemo.size};memo.set(start,ans);return ans;
 }
 let roots=[0x92d9,...Array.from({length:8},(_,i)=>word(0x92c9+2*i))],rows=[];
 for(let [i,start] of roots.entries()){
  let end=roots[i+1]??0x9449,local=0,calls=[];
  for(let p=start;p<end;){let a=d(p);local+=a.t;if(a.type==="call"){let z=routine(a.dest);calls.push({pc:hex(p),dest:hex(a.dest),min:z.min,max:z.max,issues:z.issues,sei:z.masked.length,cli:z.cli.length,cop:z.cop.map(hex)});}p=a.next;}
  let z=routine(start);rows.push({name:i===0?"main":String.fromCharCode(64+i),start:hex(start),local,calls,closed:calls.filter(x=>x.max!==null).length,total:calls.length,summary:{...z,masked:z.masked.map(hex),cli:z.cli.map(hex),cop:z.cop.map(hex)}});
 }
 return rows;
}
for(const path of process.argv.slice(2)){let b=readFileSync(path);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(analyze(m,audit(m)),null,2));}
