// IRQ mask guard constrained stack graph: entry I=1 and no other CLI/TAP in selected graph.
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


function inventory(m,d){
 const h=p=>p.toString(16).padStart(4,"0"),word=p=>m[p]*256+m[p+1],inCode=p=>p>=0x1200&&p<0xb600||p>=0xda0c&&p<0xe000||p>=0xe229&&p<0xffd6;
 const sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+h(p));};
 sig(0x7ab8,"c4 03 58 18 ce 78 e4 18 3a 18 ee 00 18 ad 00 3b");sig(0x6740,"cc b9 2b a7 39 e7 3c");sig(0x92d9,"bd 67 2b 0e");sig(0x1aba,"ce 1a c6 f6 04 86 58 3a ee 00 6e 00");
 const phase=Array.from({length:4},(_,i)=>word(0x78e4+2*i));
 const dp=dispatchProof(m,d),iso=dp.states.map(x=>parseInt(x.target,16)),pid1=dp.valid1.map(x=>parseInt(x[1],16)),pid2=dp.valid2.map(x=>parseInt(x[1],16));
 function visit(root){let work=[root],seen=new Set(),open=[],direct=[],indexed=[],masks=[],cop=[],rti=[];while(work.length){let p=work.pop();if(seen.has(p))continue;seen.add(p);if(!inCode(p)||p===0x9280||p===0x92bd){open.push([h(p),"outside-or-reset"]);continue;}let a;try{a=d(p)}catch(e){open.push([h(p),String(e)]);continue;}let o=a.o,b=p+1+!!a.pg,mode=(o>>4)&3,lo=o&15,adr=null,width=1,write=false;
 if(!a.pg&&[0x14,0x15].includes(o)){adr=m[b];write=true;}
 if((o>=0x60&&o<0x80)&&[0,3,4,6,7,8,9,10,12,15].includes(lo)){write=true;if(o>=0x70)adr=word(b);}
 if([0x1c,0x1d].includes(o))write=true;
 if(o>=0x80&&(lo===7||lo===15||o>=0xc0&&lo===13&&mode!==0)){write=mode!==0;width=lo===7?1:2;if(mode===1)adr=m[b];if(mode===3)adr=word(b);}
 if(write){let row={pc:h(p),bytes:[...m.slice(p,a.next)].map(v=>v.toString(16).padStart(2,"0")).join(" "),address:adr===null?null:h(adr),width};if(adr===null)indexed.push(row);else if([0x5b,0xf4,0xf5,0xf6,0xf7,0xf8,0x486].some(x=>x>=adr&&x<adr+width))direct.push(row);if(adr===0x103a)cop.push(row);}
 if(!a.pg&&[0x06,0x0e,0x0f].includes(o))masks.push([h(p),h(o)]);
 if(a.type==="call")work.push(a.dest,a.next);
 else if(a.type==="cond")work.push(a.dest,a.next);
 else if(a.type==="bra"||a.type==="jmp")work.push(a.dest);
 else if(p===0x7ac4)work.push(...phase,a.next);
 else if(p===0x1ac4)work.push(...iso);
 else if(p===0x1f46)work.push(...pid1);
 else if(p===0x1f60)work.push(...pid2);
 else if([0xb47a,0xb490,0xb4a1].includes(p))work.push(0xb4a8,0xb4ac,a.next);
 else if(a.type==="icall"||a.type==="ijmp"){open.push([h(p),a.type]);if(a.type==="icall")work.push(a.next);}
 else if(a.type==="rti")rti.push(h(p));
 else if(a.type==="next")work.push(a.next);
 }return {root:h(root),nodes:seen.size,direct,indexedCount:indexed.length,indexed,masks,cop,rti,open};}
 // Call-return-sensitive I-state trace, conditional paths treated as independent;
 // reset stops at setup pacing. Any unsupported transfer is reported, not assumed.
 function resetI(){let work=[[0x8deb,1,[]]],seen=new Set(),open=new Set(),end=new Set(),changes=new Set();while(work.length){let [p,i,stack]=work.pop(),k=p+":"+i+":"+stack.join(",");if(seen.has(k))continue;seen.add(k);if(seen.size>60000||stack.length>14){open.add("limit:"+h(p));continue;}if(p===0x92bd){end.add(i);continue;}if(!inCode(p)){open.add("outside:"+h(p));continue;}let a;try{a=d(p)}catch(e){open.add("decode:"+h(p));continue;}if(!a.pg&&[0x0e,0x0f,0x06].includes(a.o)){changes.add(h(p)+":"+h(a.o));if(a.o===6){open.add("TAP:"+h(p));continue;}i=+(a.o===15);}
 if(a.type==="call")work.push([a.dest,i,[...stack,a.next]]);
 else if(a.type==="cond")work.push([a.dest,i,stack],[a.next,i,stack]);
 else if(a.type==="bra"||a.type==="jmp")work.push([a.dest,i,stack]);
 else if(a.type==="rts"){if(stack.length)work.push([stack.at(-1),i,stack.slice(0,-1)]);else open.add("return:"+h(p));}
 else if(a.type==="next")work.push([a.next,i,stack]);else open.add(a.type+":"+h(p));
 }return {states:seen.size,end:[...end],changes:[...changes],open:[...open]};}
 return {phase:phase.map(h),dispatch:dp,irq:[0xffda,0xffdc,0xffde,0xffe0,0xffe2,0xffe4,0xffe8,0xffea,0xffec,0xffee].map(v=>({vector:h(v),...visit(word(v))})),phaseSeparate:phase.map(visit),validate:visit(0x1e18),buildResponse:visit(0x1eeb),reset:resetI()};
}

function dispatchProof(m,d){
 const h=p=>p.toString(16).padStart(4,"0"),word=p=>m[p]*256+m[p+1],sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+h(p));};
 sig(0x1aba,"ce 1a c6 f6 04 86 58 3a ee 00 6e 00");
 sig(0x1f34,"8a 40 b7 04 91 ce 1a ea f6 04 92 f7 04 92 58 3a ee 00 6e 00");
 sig(0x1f48,"8a 40 b7 04 91 ce 1b 16 f6 04 92 f7 04 92 b6 04 93 b7 04 93 58 3a ee 00 6e 00");
 const iso=Array.from({length:18},(_,i)=>word(0x1ac6+2*i)),pid1=Array.from({length:22},(_,i)=>word(0x1aea+2*i)),pid2=Array.from({length:14},(_,i)=>word(0x1b16+2*i));
 let valid1=pid1.map((p,i)=>({p,i})).filter(x=>x.p&&!(x.i===18&&!(m[0xb812]&32))),valid2=pid2.map((p,i)=>({p,i})).filter(x=>x.p);
 let states=[],visitedTotal=0;
 // ISO outer state machine, calls to Validate/BuildResponse summarized only
 // for state offset: inspect their resolved graph for direct writes separately.
 for(let i=0;i<18;i++){let work=[[iso[i],i]],seen=new Set(),ends=new Set(),writes=new Set(),calls=new Set();while(work.length){let [p,s]=work.pop(),k=p+":"+s;if(seen.has(k))continue;seen.add(k);if(p<0x1b32||p>=0x1e0e)throw Error("state escape "+h(p));let a=d(p);
 if([0x7c,0x7a,0x7f].includes(a.o)&&word(p+1)===0x0486){writes.add(h(p));s=a.o===0x7f?0:a.o===0x7c?(s+1)&255:(s-1)&255;}
 if(a.type==="rts"){ends.add(s);continue;}if(a.type==="call"){if(![0x1e18,0x1eeb].includes(a.dest))throw Error("state call "+h(p));calls.add(h(a.dest));work.push([a.next,s]);}else if(a.type==="cond")work.push([a.next,s],[a.dest,s]);else if(a.type==="bra"||a.type==="jmp")work.push([a.dest,s]);else if(a.type==="next")work.push([a.next,s]);else throw Error("state "+h(p));}
 if([...ends].some(v=>v>17))throw Error("state range "+i);visitedTotal+=seen.size;states.push({i,target:h(iso[i]),next:[...ends].sort((a,b)=>a-b),writes:[...writes],calls:[...calls]});}
 let reach=new Set([0]);for(let i=0;i<18;i++)for(let s of reach)for(let v of states[s].next)reach.add(v);
 let outOfRange=[];for(let s=0;s<256;s++){let offset=(2*s)&255;if(s>=18)outOfRange.push({s,offset,p:h(word(0x1ac6+offset))});}
 return {states,visitedTotal,reachable:[...reach].sort((a,b)=>a-b),valid1:valid1.map(x=>[x.i,h(x.p)]),valid2:valid2.map(x=>[x.i,h(x.p)]),invalidStateCount:outOfRange.length,aliasState:outOfRange.filter(x=>x.offset<36).length,nonTableState:outOfRange.filter(x=>x.offset>=36).length};
}


function largeAlias(m,d,inv){
 const h=p=>p.toString(16).padStart(4,"0"),word=p=>m[p]*256+m[p+1],protectedBytes=[0x5b,0xf4,0xf5,0xf6,0xf7,0xf8,0x486];
 const targets=new Map([[0x7ac4,inv.phase.map(x=>parseInt(x,16))],[0x1ac4,inv.dispatch.states.map(x=>parseInt(x.target,16))],[0x1f46,inv.dispatch.valid1.map(x=>parseInt(x[1],16))],[0x1f60,inv.dispatch.valid2.map(x=>parseInt(x[1],16))],...[0xb47a,0xb490,0xb4a1].map(p=>[p,[0xb4a8,0xb4ac]])]);
 const ss=summaries(d,targets);const add=(r,l,u=l)=>r&&r[0]+l>=0&&r[1]+u<=65535?[r[0]+l,r[1]+u]:null;
 const join=(a,b)=>a&&b?[Math.min(a[0],b[0]),Math.max(a[1],b[1])]:null;
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 let results=[];
 for(let z of inv.irq.filter(x=>["1219","798e"].includes(x.root))){
 const indexed=new Map(z.indexed.map(v=>[parseInt(v.pc,16),v])),state=new Map(),counts=new Map(),work=[[parseInt(z.root,16),null,null]],open=new Set();let iterations=0;
 while(work.length){let [p,x,y]=work.pop(),prior=state.get(p);
 if(prior){x=join(x,prior[0]);y=join(y,prior[1]);if(eq(x,prior[0])&&eq(y,prior[1]))continue;let count=(counts.get(p)??0)+1;counts.set(p,count);if(count>4){if(!eq(x,prior[0]))x=null;if(!eq(y,prior[1]))y=null;}}
 state.set(p,[x,y]);iterations++;if(iterations>100000)throw Error("state limit");
 let a=d(p),o=a.o,pg=a.pg,lo=o&15,b=p+1+!!pg;
 if(!pg&&o===0xce)x=[word(b),word(b)];
 else if(pg===0x18&&o===0xce)y=[word(b),word(b)];
 else if(o>=0xc0&&lo===14){if(pg===0x18||pg===0x1a)y=null;else x=null;}
 else if([8,9,0x3a].includes(o)&&(!pg||pg===0x18)){let r=pg?y:x;r=o===8?add(r,1):o===9?add(r,-1):add(r,0,255);if(pg)y=r;else x=r;}
 else if([0x30,0x38,0x8f].includes(o)&&(!pg||pg===0x18)){if(pg)y=null;else x=null;}
 else if(!pg&&[2,3].includes(o))x=null;
 if(a.type==="cond")work.push([a.dest,x,y],[a.next,x,y]);else if(a.type==="next")work.push([a.next,x,y]);else if(a.type==="jmp"||a.type==="bra")work.push([a.dest,x,y]);else if(a.type==="call"){let e=ss.effects(a.dest);work.push([a.dest,x,y],[a.next,e&1?null:x,e&2?null:y]);}else if(a.type==="icall"||a.type==="ijmp"){let ts=targets.get(p);if(!ts){open.add(h(p));continue;}for(let t of ts)work.push([t,x,y]);if(a.type==="icall"){let e=ts.reduce((r,t)=>r|ss.effects(t),0);work.push([a.next,e&1?null:x,e&2?null:y]);}}else if(a.type!=="rti"&&a.type!=="rts")open.add(h(p));
 }
 let rows=[];for(let [p,v] of indexed){if(!state.has(p))throw Error("site coverage "+h(p));let a=d(p),[x,y]=state.get(p),r=a.pg===0x18||a.pg===0xcd?y:x,ad=add(r,m[p+1+!!a.pg],m[p+1+!!a.pg]+v.width-1),hit=!!ad&&protectedBytes.some(k=>k>=ad[0]&&k<=ad[1]);rows.push({pc:h(p),bytes:v.bytes,range:ad?.map(h)??null,hit,closed:!!ad&&!hit});}
 results.push({root:z.root,nodes:state.size,iterations,total:rows.length,closed:rows.filter(w=>w.closed).length,possibleOverlap:rows.filter(w=>w.hit).length,open:[...open],rows});
 }return results;
}

function summaries(d,targets){
 const memo=new Map();
 // Syntactic may-write summaries: no stack restoration assumed.
 function changed(a){let o=a.o,pg=a.pg,lo=o&15;
  if(o>=0xc0&&lo===14)return pg===0x18||pg===0x1a?2:1;
  if([8,9,0x3a,0x30,0x38,0x8f].includes(o)&&(!pg||pg===0x18))return pg?2:1;
  if(!pg&&[2,3].includes(o))return 1;
  return 0;
 }
 function effects(root){if(memo.has(root))return memo.get(root);let work=[root],seen=new Set(),mask=0;
  while(work.length&&mask!==3){let p=work.pop();if(seen.has(p))continue;seen.add(p);let a;try{a=d(p)}catch(e){mask=3;break;}mask|=changed(a);
   if(a.type==="cond")work.push(a.next,a.dest);else if(a.type==="next")work.push(a.next);else if(a.type==="call")work.push(a.next,a.dest);else if(a.type==="bra"||a.type==="jmp")work.push(a.dest);else if(a.type==="icall"||a.type==="ijmp"){let ts=targets.get(p);if(!ts){mask=3;break;}work.push(...ts);if(a.type==="icall")work.push(a.next);}else if(a.type!=="rts"){mask=3;break;}if(seen.size>10000){mask=3;break;}
  }memo.set(root,mask);return mask;
 }
 return {effects,memo};
}

function cylinder(m,d,inv){
 const h=p=>p.toString(16).padStart(4,"0"),word=p=>m[p]*256+m[p+1],sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+h(p));};
 sig(0x7f35,"86 01 97 fb b6 04 47 f6 04 49 ce 82 2d 3a c6 10 a1 00 27 0d 0c 79 00 fb 3a 8c 82 6d 25 f2 7e 80 58 d6 fb");
 sig(0x8020,"d6 fb c4 fe c1 08 26 02 c0 02 f7 04 4e ce 78 dc 3a ee 00");sig(0x8041,"ed 00");
 const ts=new Map([[0x7ac4,inv.phase.map(x=>parseInt(x,16))],...[0xb47a,0xb490,0xb4a1].map(p=>[p,[0xb4a8,0xb4ac]])]);
 function walk(start,stops){let work=[start],seen=new Set(),edges=[],open=[];while(work.length){let p=work.pop();if(seen.has(p)||stops.has(p))continue;seen.add(p);let a=d(p),next=[];if(a.type==="call"||a.type==="cond")next=[a.dest,a.next];else if(a.type==="next")next=[a.next];else if(a.type==="jmp"||a.type==="bra")next=[a.dest];else if(a.type==="icall"||a.type==="ijmp"){next=ts.get(p);if(!next){open.push(h(p));continue;}if(a.type==="icall")next=[...next,a.next];}else if(!["rts","rti"].includes(a.type))throw Error("type");for(let q of next){edges.push([p,q]);work.push(q);}}return {seen,edges,open};}
 let full=walk(0x798e,new Set()),cut=walk(0x798e,new Set([0x7f35])),suffix=walk(0x7f56,new Set([0x8020,0x8058,0x8ca6,0x7f53]));
 if(!full.seen.has(0x8041)||cut.seen.has(0x8020)||cut.open.length||full.open.length)throw Error("dominance");
 let unexpected=[];for(let p of suffix.seen){let a=d(p);if(a.type==="call"||a.type==="icall"||a.type==="ijmp"||p<0x7f56||p>=0x8020)unexpected.push(h(p));let o=a.o,mode=(o>>4)&3,lo=o&15,adr=null,b=p+1+!!a.pg,width=1;
 if(!a.pg&&[0x14,0x15].includes(o))adr=m[b];else if(o>=0x70&&o<0x80&&[0,3,4,6,7,8,9,10,12,15].includes(lo))adr=word(b);else if(o>=0x80&&[7,15].includes(lo)||o>=0xc0&&lo===13){width=lo===7?1:2;if(mode===1)adr=m[b];if(mode===3)adr=word(b);if(mode===2)unexpected.push(h(p));}
 if(adr!==null&&adr<=0xfb&&adr+width>0xfb)unexpected.push(h(p));}
 if(unexpected.length||suffix.open.length)throw Error("suffix "+unexpected);
 let counts={},max=0,matches=0,none=0,outsideReads=0,invalid=0,fixtures=0;
 for(let c=0;c<256;c++)for(let a=0;a<256;a++){let x=0x822d+c,b=1,k=0;for(;;){k++;if(x>=0x826d)outsideReads++;if(a===m[x]){matches++;let off=b&254;if(off===8)off-=2;if(![0,2,4,6].includes(off))invalid++;let w=word(0x78dc+off);if(![0x430,0x428,0x424,0x42c].includes(w))throw Error("pointer");counts[b]=(counts[b]??0)+1;break;}b=(b<<1)&255;x+=16;if(x>=0x826d){none++;break;}}max=Math.max(max,k);fixtures++;}
 if(invalid||max>4)throw Error("index");
 return {nodes:full.seen.size,cutNodes:cut.seen.size,suffixNodes:suffix.seen.size,fixtures,matches,none,max,counts,outsideReads,invalid,scope:"TIC1 selected graph dominance, no writes to FB after match before 8020, all counter/pattern byte inputs. Out-of-table comparison possible for counter>=64 but not invalid 8041 pointer; separate crank sequence correctness. Assumes no nested IRQ/async RAM writes."};
}

function irqStack(m,d,inv){
 const h=p=>p.toString(16).padStart(4,"0");
 const ts=new Map([[0x7ac4,inv.phase.map(x=>parseInt(x,16))],[0x1ac4,inv.dispatch.states.map(x=>parseInt(x.target,16))],[0x1f46,inv.dispatch.valid1.map(x=>parseInt(x[1],16))],[0x1f60,inv.dispatch.valid2.map(x=>parseInt(x[1],16))],...[0xb47a,0xb490,0xb4a1].map(p=>[p,[0xb4a8,0xb4ac]])]);
 function trace(root){
 if([...m.slice(0xfedd,0xfeea)].map(x=>x.toString(16).padStart(2,'0')).join(' ')!=='36 07 36 0f d4 58 d7 58 32 85 10 26 07')throw Error('I guard');
 const discard=new Set();if(m[0x8d7b]!==0x38||m[0x8d7c]!==0x7e||m[0x8d7d]!==0x8c||m[0x8d7e]!==0x87)throw Error("nonlocal signature");
 let work=[[root,9,[]]],seen=new Set(),issues=new Set(),peak=9,peakPC=root,peakChain=[],returns=0,cli=new Set(),limit=200000;
 while(work.length){let [p,n,s]=work.pop(),key=p+":"+n+":"+s.map(f=>f.pc+"/"+f.n).join(",");if(seen.has(key))continue;seen.add(key);if(seen.size>limit){issues.add("state-limit");break;}if(n>60||n<9){issues.add("depth:"+h(p)+":"+n);continue;}
 let a=d(p),o=a.o,pg=a.pg,delta=0;
 if(!pg&&[0x36,0x37,0x34].includes(o))delta=1;
 else if(!pg&&[0x32,0x33,0x31].includes(o))delta=-1;
 else if(o===0x3c)delta=2;else if(o===0x38)delta=-2;
 else if(o===0x35||(!pg&&o>=0x80&&o<0xc0&&(o&15)===14)){issues.add("SP-write:"+h(p));continue;}
 if(!pg&&[0x0e,0x06].includes(o)){cli.add(h(p));issues.add('unexpected mask change:'+h(p));}
 if(p===0x8d7b){let f=s.at(-1);if(!f||f.n!==n||m[f.pc-3]!==0xbd||m[f.pc-2]!==0x8d||m[f.pc-1]!==0x1f){issues.add("discard:"+h(p));continue;}discard.add(h(f.pc));s=s.slice(0,-1);}
 n+=delta;if(n>peak){peak=n;peakPC=p;peakChain=s.map(f=>h(f.pc));}
 const push=(q,n,s)=>work.push([q,n,s]);
 if(a.type==="call"||a.type==="icall"){
 let targets=a.type==="call"?[a.dest]:ts.get(p);if(!targets){issues.add("target:"+h(p));continue;}if(n+2>peak){peak=n+2;peakPC=p;peakChain=s.map(f=>h(f.pc));}
 for(let q of targets)push(q,n+2,[...s,{pc:a.next,n:n+2}]);
 }else if(a.type==="rts"){let f=s.at(-1);if(!f||f.n!==n){issues.add("RTS:"+h(p)+":"+n+":"+String(f?.n));continue;}push(f.pc,n-2,s.slice(0,-1));}
 else if(a.type==="rti"){if(n!==9||s.length)issues.add("RTI:"+h(p)+":"+n);else returns++;}
 else if(a.type==="cond"){if(p===0xfee8)push(a.dest,n,s);else{push(a.next,n,s);push(a.dest,n,s);}}
 else if(a.type==="next")push(a.next,n,s);else if(a.type==="jmp"||a.type==="bra")push(a.dest,n,s);else if(a.type==="ijmp"){let t=ts.get(p);if(!t)issues.add("target:"+h(p));else for(let q of t)push(q,n,s);}else issues.add("type:"+h(p));
 }
 return {root:h(root),states:seen.size,peak,peakPC:h(peakPC),peakChain,returns,discard:[...discard],cli:[...cli],issues:[...issues].slice(0,40),issueCount:issues.size};
 }
 return inv.irq.map(z=>trace(parseInt(z.root,16)));
}


for(const path of process.argv.slice(2)){let b=readFileSync(path);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);let d=audit(m);console.log(JSON.stringify(irqStack(m,d,inventory(m,d)),null,2));}
