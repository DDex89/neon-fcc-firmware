// Selected TIC1 context-sensitive syntactic CFG; not CPU execution or WCET.
// node verify_tic1_cfg.mjs <exact C4.bin> <exact C4+AIS.bin>
// Both conditional outcomes, explicit four-entry dispatch and two table
// interpolator call targets; model known nonlocal PULX at $8D7B.
// No general data/stack alias proof, no loop feasibility or IRQ nesting proof.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
function analyze(m){
const word=p=>m[p]*256+m[p+1],sx=x=>x<128?x:x-256,hex=x=>x.toString(16).padStart(4,"0");
function decode(pc){let p=pc,pg=0,o=m[p++];if([0x18,0x1a,0xcd].includes(o)){pg=o;o=m[p++]}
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
const phase=Array.from({length:4},(_,i)=>word(0x78e4+2*i));if(phase.join(",")!==[0x7ac8,0x7dd3,0x8275,0x83e4].join(","))throw Error("phase table");
function graph(entry,dispatch=null){
 let nodes=[],ids=new Map(),pending=[],unknown=new Set(),calls=new Set(),cli=new Set(),returns=new Set(),inst=new Set(),indirect=new Set(),maxDepth=0,unwind=0;
 function add(pc,ret){let key=[pc,...ret].join(",");if(ids.has(key))return ids.get(key);if(nodes.length>25000||ret.length>24)throw Error("graph budget");let id=nodes.length;ids.set(key,id);nodes.push({pc,ret,edges:[],t:0});pending.push(id);maxDepth=Math.max(maxDepth,ret.length);return id}
 add(entry,[]);
 while(pending.length){let id=pending.pop(),n=nodes[id],{pc,ret}=n;inst.add(pc);let d;try{d=decode(pc)}catch(e){unknown.add(String(e));continue}n.t=d.t;if(d.o===14&&!d.pg)cli.add(hex(pc));let next=[];
 if(pc===0x8d7b){if(d.o!==0x38||!ret.length)throw Error("nonlocal return");unwind++;next=[[d.next,ret.slice(0,-1)]]}
 else if(d.type==="rts"){if(ret.length)next=[[ret.at(-1),ret.slice(0,-1)]];else returns.add(hex(pc))}
 else if(d.type==="rti"){returns.add(hex(pc));if(ret.length)unknown.add("RTI with outstanding calls "+hex(pc))}
 else if(d.type==="call"){calls.add(hex(d.dest));next=[[d.dest,[...ret,d.next]]]}
 else if(d.type==="icall"||d.type==="ijmp"){let targets=[];if(pc===0x7ac4&&dispatch!==null)targets=[dispatch];else if([0xb47a,0xb490,0xb4a1].includes(pc))targets=[0xb4a8,0xb4ac];if(!targets.length){unknown.add("indirect "+hex(pc));continue}indirect.add(hex(pc));next=targets.map(x=>[x,d.type==="icall"?[...ret,d.next]:ret])}
 else if(d.type==="cond"){next=[[d.next,ret],[d.dest,ret]]}
 else if(d.type==="jmp"||d.type==="bra")next=[[d.dest,ret]];
 else next=[[d.next,ret]];
 for(let [target,rs] of next){if(target<0x1200||target>=0xffd6){unknown.add("target "+hex(pc)+" -> "+hex(target));continue}n.edges.push(add(target,rs))}
 }
 let idx=0,stack=[],inStack=new Set(),index=Array(nodes.length).fill(-1),low=[],scc=[];
 function tarjan(v){index[v]=low[v]=idx++;stack.push(v);inStack.add(v);for(let w of nodes[v].edges){if(index[w]===-1){tarjan(w);low[v]=Math.min(low[v],low[w])}else if(inStack.has(w))low[v]=Math.min(low[v],index[w])}if(low[v]===index[v]){let c=[],w;do{w=stack.pop();inStack.delete(w);c.push(w)}while(w!==v);scc.push(c)}}
 for(let i=0;i<nodes.length;i++)if(index[i]<0)tarjan(i);
 let cyclic=scc.filter(c=>c.length>1||nodes[c[0]].edges.includes(c[0]));let loopSites=new Map();for(let c of cyclic){let set=new Set(c);for(let i of c)for(let j of nodes[i].edges)if(set.has(j)&&nodes[j].pc<=nodes[i].pc&&nodes[j].ret.join(",")===nodes[i].ret.join(",")){let k=hex(nodes[i].pc)+">"+hex(nodes[j].pc);loopSites.set(k,(loopSites.get(k)||0)+1)}}
 return {entry:hex(entry),states:nodes.length,instructions:inst.size,returns:[...returns].sort(),unknown:[...unknown].sort(),indirect:[...indirect].sort(),cli:[...cli],maxCallDepth:maxDepth,nonlocalUnwinds:unwind,cyclicComponents:cyclic.length,loopSites:Object.fromEntries([...loopSites].sort()),calls:[...calls].sort()};
}
return {phase:phase.map(p=>graph(p)),vector:phase.map(p=>graph(0x798e,p))};
}
const hashes=["2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda","d0e74e01c9580d6d383cc0f85a95d0727ba7bdbc7f1df9d18522618806bca722"];
for(let i=0;i<2;i++){let b=readFileSync(process.argv[i+2]);if(b.length!==60928||createHash('sha256').update(b).digest('hex')!==hashes[i])throw Error('identity');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(analyze(m),null,2))}
