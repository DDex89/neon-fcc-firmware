// Conditional cycle envelope for the four TIC1 phase paths.
// NXP M68HC11E Rev 5.1, Table 4-2. Exact images only.
// node verify_tic1_bounded_timing.mjs C4.bin C4-AIS.bin
// Includes RTI, excludes hardware vector entry, arbitration and waits.
// Manual loop caps are premises, not a generic WCET proof.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
function timing(m){
const word=p=>m[p]*256+m[p+1],sx=x=>x<128?x:x-256,hex=x=>x.toString(16).padStart(4,"0"),check=(v,s)=>{if(!v)throw Error(s)};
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

const phase=Array.from({length:4},(_,i)=>word(0x78e4+2*i));check(phase.join(",")===[0x7ac8,0x7dd3,0x8275,0x83e4].join(","),"phase");
const lookup={abf0:[0xba0c,0xba32],ac10:[0xb9f9,0xba1f],"85d5":[0xcbbc],"8751":[0xcbfb],"8950":[0xbbaa],"895c":[0xbbbe,0xddc0,0xddcb,0xddd6],"8a9d":[0xceeb],"8bce":[0xbd9b],"5ca0":[0xcd4a]};
const tables=Object.fromEntries(Object.entries(lookup).map(([k,a])=>[k,a.map(x=>[hex(x),m[x]])]));for(let a of Object.values(lookup))for(let x of a)check(m[x]>0&&m[x]<=5,"table count "+hex(x));
check(m[0xc549]===4&&m[0xc554]===5&&m[0xcdde]===4,"common counts");
function graph(dispatch){
 let nodes=[],ids=new Map(),pending=[];
 function add(pc,ret){let key=[pc,...ret].join(",");if(ids.has(key))return ids.get(key);check(nodes.length<25000&&ret.length<24,"budget");let id=nodes.length;ids.set(key,id);nodes.push({pc,ret,edges:[],t:0});pending.push(id);return id}
 add(0x798e,[]);
 while(pending.length){let id=pending.pop(),n=nodes[id],{pc,ret}=n,d=decode(pc);n.t=d.t;n.d=d;let next=[];
 if(pc===0x8d7b){check(d.o===0x38&&ret.length,"unwind");next=[[d.next,ret.slice(0,-1)]]}
 else if(d.type==="rts"){check(ret.length,"RTS");next=[[ret.at(-1),ret.slice(0,-1)]]}
 else if(d.type==="rti"){check(!ret.length,"RTI");}
 else if(d.type==="call"){next=[[d.dest,[...ret,d.next]]]}
 else if(d.type==="icall"||d.type==="ijmp"){let targets=[];if(pc===0x7ac4)targets=[dispatch];else if([0xb47a,0xb490,0xb4a1].includes(pc))targets=[0xb4a8,0xb4ac];check(targets.length,"indirect");next=targets.map(x=>[x,d.type==="icall"?[...ret,d.next]:ret])}
 else if(d.type==="cond"){next=[[d.next,ret],[d.dest,ret]]}
 else if(d.type==="jmp"||d.type==="bra")next=[[d.dest,ret]];
 else next=[[d.next,ret]];
 for(let [target,rs] of next){check(target>=0x1200&&target<0xffd6,"target");n.edges.push(add(target,rs))}
 }
 let idx=0,stack=[],inStack=new Set(),index=Array(nodes.length).fill(-1),low=[],scc=[];
 function tarjan(v){index[v]=low[v]=idx++;stack.push(v);inStack.add(v);for(let w of nodes[v].edges){if(index[w]===-1){tarjan(w);low[v]=Math.min(low[v],low[w])}else if(inStack.has(w))low[v]=Math.min(low[v],index[w])}if(low[v]===index[v]){let c=[],w;do{w=stack.pop();inStack.delete(w);c.push(w)}while(w!==v);scc.push(c)}}
 for(let i=0;i<nodes.length;i++)if(index[i]<0)tarjan(i);
 const component=[];scc.forEach((c,i)=>c.forEach(v=>component[v]=i));
 const caps={"5fdd":7,"7f51":3,"7fa4":3,"7fbb":4,"7fdb":3,"fbe0":13,"8b92":3,"8c07":12,"8c14":3,"8c2a":3,"8d3a":3,"8d51":4,"8d6d":3};
 const components=scc.map((c,i)=>{let back=[];for(let v of c)for(let w of nodes[v].edges)if(component[w]===i&&nodes[w].pc<=nodes[v].pc&&nodes[w].ret.join(",")===nodes[v].ret.join(",")){let k=hex(nodes[v].pc),cap;if(k==="fab6"){let a=lookup[hex(nodes[v].ret.at(-1))];check(a,"lookup source");cap=Math.max(...a.map(x=>m[x]))-1}else{check(k in caps,"unbounded "+k);cap=caps[k]}back.push({v,w,k,cap})}return{c,back,map:new Map(back.map((x,j)=>[x.v+","+x.w,j]))}});
 const memo=new Map(),active=new Set();let blocked=0;
 function longest(v,counts){let key=v+"/"+counts.join(",");if(memo.has(key))return memo.get(key);check(!active.has(key),"uncut cycle "+hex(nodes[v].pc));active.add(key);let n=nodes[v],c=components[component[v]],best=n.edges.length?-Infinity:0;for(let w of n.edges){let next=counts;if(component[w]!==component[v])next=components[component[w]].back.map(()=>0);else{let j=c.map.get(v+","+w);if(j!==undefined){if(counts[j]>=c.back[j].cap){blocked++;continue}next=counts.slice();next[j]++}}best=Math.max(best,longest(w,next))}active.delete(key);let z=n.t+best;memo.set(key,z);return z}
 const max=longest(0,components[component[0]].back.map(()=>0));check(Number.isFinite(max),"no complete path");
 function delta(n){let {o,pg,type}=n.d;if(type==="call"||type==="icall")return 2;if(type==="rts")return -2;if(type==="rti")return -9;if(!pg&&[0x36,0x37,0x34].includes(o))return 1;if(!pg&&[0x32,0x33,0x31].includes(o))return -1;if(o===0x3c)return 2;if(o===0x38)return -2;if(o===0x35||o===0x8e||o===0x9e||o===0xae||o===0xbe)throw Error("SP assignment "+hex(n.pc));return 0}
 let depths=new Map([[0,9]]),todo=[0],peak=9,conflicts=[],exits=[];while(todo.length){let v=todo.pop(),n=nodes[v],s=depths.get(v)+delta(n);peak=Math.max(peak,s);if(!n.edges.length)exits.push(s);for(let w of n.edges){if(depths.has(w)){if(depths.get(w)!==s)conflicts.push({pc:hex(nodes[w].pc),was:depths.get(w),now:s})}else{depths.set(w,s);todo.push(w)}}}
 return{phase:hex(dispatch),states:nodes.length,maxCycles:max,expandedStates:memo.size,blocked,peakStack:peak,stackConflicts:conflicts.slice(0,10),stackConflictCount:conflicts.length,exitDepths:[...new Set(exits)],loopCaps:components.filter(x=>x.back.length).map(x=>x.back.map(e=>[e.k,e.cap,hex(nodes[e.v].ret.at(-1))]))};
}
return {tables,phases:phase.map(graph)}
}
const hashes=["2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda","d0e74e01c9580d6d383cc0f85a95d0727ba7bdbc7f1df9d18522618806bca722"];
for(let i=0;i<2;i++){let b=readFileSync(process.argv[i+2]);if(b.length!==60928||createHash('sha256').update(b).digest('hex')!==hashes[i])throw Error('identity');let m=new Uint8Array(65536);m.set(b,0x1200);let r=timing(m);if(r.phases.map(p=>p.maxCycles).join(",")!=="2813,1479,1484,8080"||r.phases.some(p=>p.stackConflictCount||p.exitDepths.join(",")!=="0"))throw Error("timing regression");console.log(JSON.stringify(r,null,2))}
