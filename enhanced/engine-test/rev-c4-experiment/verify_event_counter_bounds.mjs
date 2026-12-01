// FCC B8/BC event-counter conditional reachability, not whole-ECU timing.
// node verify_event_counter_bounds.mjs <exact-C3-or-compatible-C4.bin>
import {readFileSync} from 'node:fs';
function audit(m){
 const check=(x,msg)=>{if(!x)throw Error(msg)},h=(a,z)=>[...m.slice(a,z)].map(v=>v.toString(16).padStart(2,"0")).join(" ");
 check(h(0x88b8,0x88be)==="7c 00 b8 7c 00 bc","increment sites");
 check(h(0x4d03,0x4d0b)==="96 b8 10 25 27 97 b8 0e","B8 subtraction");
 check(h(0x4d83,0x4d8b)==="96 b8 11 25 02 d7 b8 39","B8 clamp");
 check(h(0xc4ea,0xc4ec)==="09 08","caps");
 check(h(0xdf70,0xdf79)==="66 04 7f 00 ba 7f 00 b8 39","guard reset");
 check(h(0x4c09,0x4c24)==="0f 96 bc 18 ce 01 15 18 1f 00 04 05 b0 cb 58 20 01 10 24 02 0e 39 97 bc 0e a6 00","BC subtraction");
 check(h(0xc4a3,0xc4cf)==="2f 49 71 a8 03 fd 04 fc 04 fc 04 fc 04 fc 04 fc 04 fc 04 fc 04 fc 03 fd 08 06 08 05 08 07 08 06 08 07 08 06 08 07 06 08 07 08 06 06","secondary ramp table");
 const cap=[m[0xc4ea],m[0xc4eb]],ramp=Array.from(m.slice(0xc4a3+24,0xc4cf)),special=[m[0xccbe],m[0xccbf],m[0xcb8c],m[0xcb8d],m[0xcce6],m[0xcce7],m[0xcb58]];
 // Epoch is the read/decision of one maintenance operation. n IRQs
 // between this read and the next; j of them may precede a non-atomic
 // clamp store. IRQ during atomic subtract is deferred and counted after.
 function b8Edges(x,k){let out=[];for(let n=0;n<=k;n++)for(let c of cap){out.push({next:(x>=c?x-c:x)+n,action:"subtract",n,c});for(let j=0;j<=n;j++){let wrap=x+j>=256;let pre=(x+j)&255,v=x>=c?c:pre;out.push({next:v+n-j,internalWrap:wrap,action:"clamp",n,j,c})}out.push({next:n,action:"reset",n,c})}return out}
 function bcEdges(x,k,steps){let out=[];for(let n=0;n<=k;n++){for(let c of steps)out.push({next:(x>=c?x-c:x)+n,action:"subtract",n,c});out.push({next:n,action:"reset",n})}return out}
 function closure(k,edges){let seen=new Set([0]),q=[0],depth=new Map([[0,0]]),wrap=null,ff=null,transitions=0;for(let i=0;i<q.length;i++){let x=q[i];for(let e of edges(x,k)){transitions++;if(!wrap&&(e.next>=256||e.internalWrap))wrap={from:x,edge:e,epochs:depth.get(x)+1};let y=e.next&255;if(!seen.has(y)){seen.add(y);q.push(y);depth.set(y,depth.get(x)+1);if(y===255)ff={epochs:depth.get(y),from:x,edge:e}}}}return {k,states:seen.size,max:Math.max(...seen),transitions,ff,wrap}}
 let b8=[0,1,2,3,4,5,6,7,8,9,10,16].map(k=>closure(k,b8Edges));
 check(b8.filter(v=>v.k<=8).every(v=>!v.wrap&&v.max<=17),"bounded B8");check(b8.find(v=>v.k===9).wrap,"overload reachability");
 let bcNormal=[1,2,3,4,5,6].map(k=>closure(k,(x,k)=>bcEdges(x,k,[...new Set(ramp)]))),bcSpecial=[1,2,3].map(k=>closure(k,(x,k)=>bcEdges(x,k,[...new Set([...ramp,...special])])));
 check(Math.min(...ramp)===5&&Math.min(...special)===1,"steps");
 check(bcNormal.filter(v=>v.k<=5).every(v=>!v.wrap),"BC normal bound");check(bcSpecial.find(v=>v.k===2).wrap,"BC conditional special wrap");
 return {caps:cap,normalBCSteps:[...new Set(ramp)].sort((a,b)=>a-b),specialBCSteps:[...new Set(special)].sort((a,b)=>a-b),b8,bcNormal,bcSpecial,scope:"Finite-state closure with bounded inter-maintenance event count; no claim that main latency, branch eligibility, physical IRQ cadence, diagnostic exclusions or indirect writers satisfy premises on hardware."}
}
const b=readFileSync(process.argv[2]);if(b.length!==60928)throw Error('ROM size');const m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(audit(m),null,2));
