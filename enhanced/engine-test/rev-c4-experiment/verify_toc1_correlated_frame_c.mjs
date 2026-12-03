// Selected Frame C profiles: initial F2<7, heater/DRB inactive, no existing AIS request. Abstract CFG, not whole-ISR execution.
import {readFileSync} from 'node:fs';
function audit(m){
const word=p=>m[p]*256+m[p+1],sx=x=>x<128?x:x-256,hex=x=>x.toString(16).padStart(4,"0");
let dtcCost=0;function decode(pc){if(pc===0x1f62)return {pc,o:0x7e,pg:0,t:dtcCost,next:0x1f17,type:'jmp',dest:0x1f17};let p=pc,pg=0,o=m[p++];if([0x18,0x1a,0xcd].includes(o)){pg=o;o=m[p++]}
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

const sig=(p,s)=>{if(!s.split(" ").every((v,i)=>m[p+i]===parseInt(v,16)))throw Error("sig "+hex(p))};
sig(0x1ac4,"6e 00 1b 32");sig(0x144b,"13 d5 80 0a");sig(0x1234,"1e 00 04 76");sig(0x1420,"13 67 20 03");
const wait=[0x162d,0x16c7,0x16ed,0x1710,0x1733,0x1798,0x17be,0x17e1,0x1804,0x1827,0x188f,0x18b5,0x18d8,0x18fb];
const caps=new Map([[0x1e41,3],[0x1f29,9],[0x546b,19],[0x5476,8],[0x13c2,17],[0x140d,3],...wait.map(p=>[p,9])]);
function walk(profile,iso=0,service=false,ready=false,phase=0,pendingIC1=false){dtcCost=iso===16?1625:1844;
 const nodes=[],ids=new Map(),pending=[];
 function add(pc,ret,frame){let k=[pc,frame,...ret].join(",");if(ids.has(k))return ids.get(k);if(nodes.length>15000||ret.length>16)throw Error("budget");let id=nodes.length;ids.set(k,id);nodes.push({pc,ret,frame,edges:[]});pending.push(id);return id}
 add(0x1219,[],"none");
 while(pending.length){let i=pending.pop(),n=nodes[i],{pc,ret}=n;let d=decode(pc);n.d=d;let targets=[];
 if(d.type==="rti"){if(ret.length)throw Error("RTI stack");}
 else if(d.type==="rts"){if(!ret.length)throw Error("RTS stack");targets=[[ret.at(-1),ret.slice(0,-1)]]}
 else if(d.type==="call")targets=[[d.dest,[...ret,d.next]]];
 else if(d.type==="ijmp"&&pc===0x1ac4)targets=[[word(0x1ac6+2*iso),ret]];
 else if(d.type==="ijmp"&&[0x1f46,0x1f60].includes(pc)){let p=pc===0x1f46?0x1aea:0x1b16,n=pc===0x1f46?22:14;targets=Array.from({length:n},(_,i)=>({i,v:word(p+2*i)})).filter(x=>x.v&&!(pc===0x1f46&&x.i===18)).map(x=>[x.v,ret]);}else if(d.type==="ijmp"||d.type==="icall")throw Error("indirect "+hex(pc));
 else if(d.type==="cond"){
 let taken=null; const forced=new Map([[0x1da6,true],[0x1db0,false],[0x1e1d,true],[0x1e27,false],[0x1e30,false],[0x1e39,false],[0x1e45,false],[0x1e4c,true],[0x1e7e,true],[0x1ead,false],[0x1eb5,false],[0x1eba,false],[0x1eff,false],[0x1f03,false],[0x1f07,true],[0x1f21,false],[0x1dc6,false],[0x1dd9,true],[0x1de9,false]]); if(forced.has(pc))taken=forced.get(pc);
 const correlated=new Map([[0x1234,false],[0x123b,false],[0x1246,false],[0x1248,profile==='pending-C'],[0x124c,true],[0x128d,phase===3],[0x1296,true],[0x12b1,false],[0x12c8,false],[0x12cf,true],[0x1317,!(phase&1)],[0x13cc,true],[0x144b,true],[0x1563,profile==='new-C'||phase!==3],[0x156a,false],[0x1571,false],[0x15e4,true],[0x15f3,true],[0x1603,false],[0x1608,!pendingIC1],[0x1610,false],[0x1616,false],[0x1946,false],[0x194d,false]]);
 if(correlated.has(pc))taken=correlated.get(pc);
 
 if(!service&&[0x1234,0x123b,0x12c8,0x156a,0x1571,0x1946,0x194d].includes(pc))taken=false;
 if(!service&&(pc===0x12cf||pc===0x144b))taken=true;
 if(ready&&wait.includes(pc+6)){sig(pc,"18 1f 00 08 06");taken=true;}
 if(pc===0x1420&&profile==="no-map-test")taken=true;
 targets=taken===null?[[d.next,ret],[d.dest,ret]]:[[taken?d.dest:d.next,ret]];
 }
 else if(d.type==="jmp"||d.type==="bra")targets=[[d.dest,ret]];
 else targets=[[d.next,ret]];
 for(let [pc2,r] of targets){let frame=({0x1622:"short",0x16b7:"C",0x1788:"CCD",0x187f:"register"})[pc2]??n.frame;n.edges.push(add(pc2,r,frame))}
 }
 let index=Array(nodes.length).fill(-1),low=[],stack=[],on=new Set(),scc=[],idx=0;function visit(v){index[v]=low[v]=idx++;stack.push(v);on.add(v);for(let w of nodes[v].edges){if(index[w]===-1){visit(w);low[v]=Math.min(low[v],low[w])}else if(on.has(w))low[v]=Math.min(low[v],index[w])}if(low[v]===index[v]){let c=[],w;do{w=stack.pop();on.delete(w);c.push(w)}while(w!==v);scc.push(c)}}for(let i=0;i<nodes.length;i++)if(index[i]===-1)visit(i);
 let comp=[];scc.forEach((c,i)=>c.forEach(v=>comp[v]=i));let loops=scc.map((c,i)=>{let es=[];for(let v of c)for(let w of nodes[v].edges)if(comp[w]===i&&nodes[w].pc<=nodes[v].pc&&nodes[w].ret.join(",")===nodes[v].ret.join(",")){let p=nodes[v].pc;if(!caps.has(p))throw Error("loop "+hex(p));es.push({v,w,p,cap:caps.get(p)})}return es});
 const resets=new Set([5669,5823,5858,6032,6067,6279,6314]);for(let p of resets)sig(p,"86 0a");let memo=new Map(),active=new Set();function solve(v,counts,budget){let p=nodes[v].pc;if(resets.has(p))budget=9;let key=v+"/"+counts.join(",")+"/"+budget;if(memo.has(key))return memo.get(key);if(active.has(key))throw Error("cycle");active.add(key);let n=nodes[v],out={};if(!n.edges.length)out[n.frame]={min:n.d.t,max:n.d.t,path:[v]};for(let w of n.edges){let k=counts,remaining=budget;
 if(wait.includes(p)){
  const backward=nodes[w].pc<n.pc;
  if(backward&&remaining===0)continue;
  if(!backward&&remaining!==0)continue;
  if(backward)remaining--;
 }
 if([0x13c2,0x140d,0x546b,0x5476,0x1e41,0x1f29].includes(p)){
  const backward=nodes[w].pc<n.pc,j=loops[comp[v]].findIndex(e=>e.v===v);
  if(j<0)throw Error("fixed loop");
  if(backward!==(counts[j]<loops[comp[v]][j].cap))continue;
 }if(comp[w]!==comp[v])k=loops[comp[w]].map(()=>0);else{let j=loops[comp[v]].findIndex(e=>e.v===v&&e.w===w);if(j>=0){if(counts[j]>=loops[comp[v]][j].cap)continue;k=counts.slice();k[j]++}}for(let [f,r] of Object.entries(solve(w,k,remaining))){let q=out[f]??={min:Infinity,max:0};q.min=Math.min(q.min,r.min+n.d.t);if(r.max+n.d.t>q.max){q.max=r.max+n.d.t;q.path=[v,...r.path]}}}active.delete(key);memo.set(key,out);return out}
 let result=solve(0,loops[comp[0]].map(()=>0),0);return {profile,iso,service,ready,phase,pendingIC1,states:nodes.length,expanded:memo.size,loops:loops.flat().map(e=>[hex(e.p),e.cap]),timings:Object.fromEntries(Object.entries(result).map(([k,r])=>[k,{min:r.min+12,max:r.max+12,trace:r.path.map(i=>hex(nodes[i].pc)),dtcAt:12+r.path.slice(0,r.path.findIndex(i=>nodes[i].pc===0x1f62)).reduce((s,i)=>s+nodes[i].d.t,0),frameAt:12+r.path.slice(0,r.path.findIndex(i=>nodes[i].pc===0x16b7)).reduce((s,i)=>s+nodes[i].d.t,0),visitsIC1Gate:r.path.some(i=>nodes[i].pc===0x1608)}]))};
}
if(m[0xb812]!==0x80)throw Error("CONFIG2");return ["new-C","pending-C"].flatMap(profile=>[16,17].flatMap(iso=>[false,true].flatMap(ready=>[0,1,2,3].map(phase=>walk(profile,iso,true,ready,phase,true)))));
}






for(let p of process.argv.slice(2)){let b=readFileSync(p);if(b.length!==60928)throw Error('ROM size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify({path:p,results:audit(m)},null,2));}
