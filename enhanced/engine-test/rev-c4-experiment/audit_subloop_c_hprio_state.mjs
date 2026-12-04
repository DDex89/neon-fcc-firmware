// Correlate C's fault timer argument to its saved-I return; reuse existing foreground stack graph.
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

function analyze(m,d,mode){
 const q=qualify(m,d);const pa=pointerAudit(m,d);const unknown=new Set();const mc=modeChecks(m,d);const fx=finalExtra(m,d);const idle=mode==='key-on-idle-drb';const idleBranches=idleProfile(m);const running=mode==='key-on'||idle;const refined=mode==='rom-local'||running;const ex=extra(m,d);const mx=mainExtra(m,d);const tb=table3d(m,d);if(refined){let l=mx.loops.get(0xb3ea);l.terms=l.terms.map(v=>({...v,max:v.max-(l.rep-(v.p===0xb417?8:7))*l.repeatMax}));l.rep=8;}const nx=nested(m);for(let [p,ts] of nx.map)mx.tables.set(p,ts);const sb=(lo,hi,masked=[],cli=[])=>({min:lo,max:hi,issues:[],masked,cli,cop:[],nodes:0});
 const look=n=>sb(q.lookup.count1.min,Math.max(q.lookup.prefix+(n-1)*q.lookup.loop+7+q.lookup.endpoint,n>1?q.lookup.prefix+(n-2)*q.lookup.loop+14+q.lookup.interp:0));
 const bounded=new Map([[0x5bdd,sb(q.fault.min,q.fault.max)],[0xb437,sb(q.bilinear.min,q.bilinear.max)],[0xe229,sb(124,124,[0xe229],[0xe23a])],[0xe23c,sb(109,109,[0xe23c],[0xe256])],[0xe258,sb(65,198,[0xe258],[0xe27a])],[0xe27c,sb(117,117,[0xe27c],[0xe29a])]]);
 if(ex.config2!==128)throw Error('CONFIG2');bounded.set(0x5fd7,sb(ex.fullShift.min,ex.fullShift.max,[0xfee0],[0xfeef]));bounded.set(0x24e4,sb(ex.off.min,ex.off.max));if(refined)bounded.set(0x2480,sb(ex.temp.min,ex.temp.max));
 function callBound(p,target){if(refined&&target===0xb3ca&&!tb.sites.includes(p))throw Error('unknown B3CA caller '+p.toString(16));if(target===0xfa9d){if(refined){let hit=pa.records.get(p);if(hit)return look(Math.max(...hit.counts));let s=mc.fw.find(x=>x.site===p);if(s)return look(Math.max(...s.counts));}if(refined&&m[p-3]===0xce){let x=m[p-2]*256+m[p-1];if(x>=0xb800&&x<0xe229&&m[x])return look(m[x]);}unknown.add(hex(p));return look(65536);}return routine(target);}

 const hex=p=>p.toString(16).padStart(4,"0"),word=p=>m[p]*256+m[p+1],inCode=p=>p>=0x1200&&p<0xb600||p>=0xda0c&&p<0xe000||p>=0xe229&&p<0xffd6;
 const memo=new Map(),active=new Set();const corr=correlated(m,d,routine);const aisDetail=[];let faultDetail=null;
 function routine(start){
  if(refined&&start===0x5c2f){let z=corr.scan();faultDetail=z;return {...z,issues:[],nodes:0};}if(bounded.has(start))return bounded.get(start);
  if(start===0xfa9d)return look(65536);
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
   if(p===0xe29c){let z=pc(0xe2b7);masked.add(0xe29c);cli.add(0xe2b6);let r=z?[104+z[0],104+z[1]]:null;pcMemo.set(p,r);return r;}
   if(p===0x6508||p===0x6530){let z=pc(p+3);let r=z?[90+z[0],90+z[1]]:null;pcMemo.set(p,r);return r;}
   if(p===0x5fd7){let z=bounded.get(p);for(let x of z.masked)masked.add(x);for(let x of z.cli)cli.add(x);return [z.min,z.max];}
   if(p===0x5eb5||p===0xb528){let z=pc(p+3),n=p===0x5eb5?4:7;let r=z?[5*n+z[0],5*n+z[1]]:null;pcMemo.set(p,r);return r;}
   if(refined&&p===0xb3ea&&start!==0xb3ca)throw Error('unknown B3EA entry');if(mx.loops.has(p)){let l=mx.loops.get(p);let zs=l.terms.map(x=>({x,z:pc(x.p)}));let r=zs.every(v=>v.z)?[Math.min(...zs.map(v=>v.x.min+v.z[0])),Math.max(...zs.map(v=>v.x.max+v.z[1]))]:null;pcMemo.set(p,r);return r;}
   if(p===0xfa9d||p===0xdda2||p===0xdda7){let z=look(refined&&p===0xdda2?Math.max(...mc.tail.map(x=>x.count)):refined&&p===0xdda7?Math.max(...pa.tail.counts):65536);if(p!==0xdda2&&!(refined&&p===0xdda7))unknown.add(hex(p));let t=p===0xfa9d?0:3;return [z.min+t,z.max+t];}
   if(running&&p===0x5260)return [16,mc.sci.max];
   if(running&&p===0xf093){let z=pc(0xf099);return z?[13+z[0],78+z[1]]:null;}
   if(running&&p===0xf118){let z=pc(0xf120);return z?[3+z[0],15*15+3+z[1]]:null;}
   if(running&&p===0xf12f){let z=pc(0xf137);return z?[3+z[0],15*15+3+z[1]]:null;}
   if(running&&p===0xf427){let z=pc(0xf4e9);return z?[3+fx.resetTail+z[0],3+fx.resetTail+z[1]]:null;}
   if(running&&p===0x5c3a){let sub=routine(0x5b0a);if(sub.max===null){for(let x of sub.issues)issues.add(x);return null;}for(let x of sub.masked)masked.add(x);for(let x of sub.cli)cli.add(x);masked.add(0x5c4a);masked.add(0x5c71);cli.add(0x5c4f);cli.add(0x5c76);return [10,8*(fx.faultSkeleton+sub.max)+10];}
   let a;try{a=d(p)}catch(e){issues.add("decode:"+hex(p));return null;}
   visiting.add(p);let r=null;
   if(a.o===0x0f&&!a.pg)masked.add(p);if(a.o===0x0e&&!a.pg)cli.add(p);
   if(p===0x92e3||p===0xfbe9||p===0xfbc0)cop.add(p);
   if(a.type==="rts")r=[a.t,a.t];
   else if(a.type==="call"&&refined&&[0x41f6,0x4241].includes(a.dest)){
    let s=corr.aisSites.get(p),sub=corr.ais(p);aisDetail.push({...s,ranges:sub.ranges,paths:sub.paths});for(let x of sub.masked)masked.add(x);for(let x of sub.cli)cli.add(x);for(let x of sub.cop)cop.add(x);
    let b=d(a.next),v=[];for(let [c,t] of Object.entries(sub.ranges)){let z=pc(s.paired?(+c?b.dest:b.next):a.next);if(z)v.push([a.t+(s.paired?b.t:0)+t[0]+z[0],a.t+(s.paired?b.t:0)+t[1]+z[1]]);}
    if(v.length===Object.keys(sub.ranges).length)r=[Math.min(...v.map(x=>x[0])),Math.max(...v.map(x=>x[1]))];
   }else if(a.type==="call"){
    let sub=callBound(p,a.dest);for(let x of sub.issues)issues.add(x);for(let x of sub.masked)masked.add(x);for(let x of sub.cli)cli.add(x);for(let x of sub.cop)cop.add(x);
    let z=pc(a.next);if(z&&sub.min!==null)r=[a.t+sub.min+z[0],a.t+sub.max+z[1]];
   }else if(a.type==="cond"){let targets=idle&&idleBranches.has(p)?[idleBranches.get(p)?a.dest:a.next]:p===0x93de?[a.dest]:running&&p===0xfb15?[a.next]:running&&p===0xf066?[a.next]:[a.next,a.dest];let v=targets.map(pc);if(v.every(Boolean))r=[a.t+Math.min(...v.map(x=>x[0])),a.t+Math.max(...v.map(x=>x[1]))];}
   else if(a.type==="bra"||a.type==="jmp"){let z=pc(a.dest);if(z)r=[a.t+z[0],a.t+z[1]];}
   else if(a.type==="next"){if(!a.pg&&[0x06,0x35,0x8e].includes(a.o))issues.add("state:"+hex(p));let z=pc(a.next);if(z)r=[a.t+z[0],a.t+z[1]];}
   else if(a.type==="icall"&&([0x45f9,0x4615,0xb47a,0xb490,0xb4a1].includes(p)||mx.tables.has(p))){
    let targets=mx.tables.get(p)??(p===0x45f9?ex.tx:p===0x4615?ex.rx:[0xb4a8,0xb4ac]);
    let v=targets.map(routine);for(let sub of v){for(let x of sub.issues)issues.add(x);for(let x of sub.masked)masked.add(x);for(let x of sub.cli)cli.add(x);for(let x of sub.cop)cop.add(x);}
    let z=pc(a.next);if(z&&v.every(s=>s.min!==null))r=[a.t+Math.min(...v.map(s=>s.min))+z[0],a.t+Math.max(...v.map(s=>s.max))+z[1]];
   }else if(a.type==="ijmp"&&(fx.tables.has(p)||running&&p===0xf0ae)){let targets=fx.tables.get(p)??fx.targets;let v=targets.map(pc);if(v.every(Boolean))r=[a.t+Math.min(...v.map(s=>s[0])),a.t+Math.max(...v.map(s=>s[1]))];}else if(a.type==="ijmp"&&nx.map.has(p)){let v=nx.map.get(p).map(routine);for(let sub of v){for(let x of sub.issues)issues.add(x);for(let x of sub.masked)masked.add(x);for(let x of sub.cli)cli.add(x);for(let x of sub.cop)cop.add(x);}if(v.every(s=>s.min!==null))r=[a.t+Math.min(...v.map(s=>s.min)),a.t+Math.max(...v.map(s=>s.max))];}else issues.add(a.type+":"+hex(p));
   visiting.delete(p);pcMemo.set(p,r);return r;
  }
  let r=pc(start);active.delete(start);let ans={min:r&&!issues.size?r[0]:null,max:r&&!issues.size?r[1]:null,issues:[...issues].sort(),masked:[...masked],cli:[...cli],cop:[...cop],nodes:pcMemo.size};memo.set(start,ans);return ans;
 }
 let roots=[0x92d9,...Array.from({length:8},(_,i)=>word(0x92c9+2*i))],rows=[];
 for(let [i,start] of roots.entries()){
  let end=roots[i+1]??0x9449,local=0,calls=[];
  for(let p=start;p<end;){let a=d(p);local+=a.t;if(a.type==="call"){let z=callBound(p,a.dest);calls.push({pc:hex(p),dest:hex(a.dest),min:z.min,max:z.max,issues:z.issues,sei:z.masked.length,cli:z.cli.length,cop:z.cop.map(hex)});}p=a.next;}
  let z=routine(start);rows.push({name:i===0?"main":String.fromCharCode(64+i),start:hex(start),local,calls,closed:calls.filter(x=>x.max!==null).length,total:calls.length,summary:{...z,masked:z.masked.map(hex),cli:z.cli.map(hex),cop:z.cop.map(hex)}});
 }
 return {rows,aisDetail,faultDetail,table3d:tb,unknown:[...unknown],pointerAudit:{records:[...pa.records.values()],tail:pa.tail,fixtures:pa.fixtures,nonMonotonic:pa.nonMonotonic,open:pa.open}};
}
function pointerAudit(m,d){
 const word=p=>m[p]*256+m[p+1],hex=p=>p.toString(16).padStart(4,"0"),sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+hex(p));};
 let records=new Map(),open=[];
 function add(site,targets,basis){if(m[site]!==0xbd||word(site+1)!==0xfa9d)throw Error("site "+hex(site));targets=[...new Set(targets)];if(targets.some(x=>x<0xb800||x>=0xe229||!m[x]||m[x]>10))throw Error("bad table "+hex(site)+" "+targets.map(hex));records.set(site,{site,targets,counts:targets.map(x=>m[x]),basis});}
 function trace(start,site,initial=null){
  let visited=new Set(),found=new Set();
  function go(p,x){if(p===site){if(x===null)throw Error("unknown "+hex(site));found.add(x);return;}if(p<start||p>site)return;let k=p+":"+x;if(visited.has(k))return;visited.add(k);let a=d(p);
   if(!a.pg&&a.o===0xce)x=word(p+1);
   else if(a.type==="next"){
    let o=a.o;
    if(a.pg||![0x04,0x05,0x0e,0x11,0x17,0x36,0x37,0x32,0x33,0x43,0x4d,0x53,0x5f,0x86,0x8a,0x8b,0x96,0x97,0x93,0xc3,0xc6,0xd6,0xd7,0xdc,0xf6,0xf1,0xb1,0x15,0x14,0x01].includes(o))throw Error("X effect "+hex(p)+" "+hex(o));
   }else if(!["cond","bra","jmp"].includes(a.type))throw Error("unqualified "+hex(p));
   if(a.type==="cond"){go(a.next,x);go(a.dest,x);}else if(a.type==="bra"||a.type==="jmp")go(a.dest,x);else go(a.next,x);
  }
  go(start,initial);if(!found.size)throw Error("no path "+hex(site));return [...found];
 }
 for(let [start,site] of [[0x7041,0x7046],[0x6fb8,0x6fcf],[0xf81e,0xf82a],[0xf643,0xf6ad],[0xf6b7,0xf6bc],[0xf6c1,0xf6c9],[0xf76c,0xf779],[0x3442,0x3447],[0x344e,0x3465],[0x41aa,0x41af],[0x41dc,0x41e1],[0xa817,0xa823],[0xa84d,0xa859],[0x730a,0x730f],[0x7581,0x7586],[0x759b,0x75a0],[0x75be,0x75c3]])try{add(site,trace(start,site),"local CFG "+hex(start))}catch(e){open.push({site:hex(site),reason:String(e)})}
 for(let [site,call,helper,bytes] of [[0x7764,0x775f,0xffc7,"30 a6 06 ce c2 9c 39"],[0x7771,0x776c,0xfe16,"30 a6 05 ce c2 ab 39"],[0x7788,0x7783,0xffce,"30 a6 06 ce c2 dd 39"],[0x7795,0x7790,0xfe1d,"30 a6 05 ce c2 e8 39"],[0x7803,0x77fe,0xfe24,"30 a6 05 ce c5 10 39"]])try{sig(call,"bd "+hex(helper).match(/../g).join(" ")+" 01 01");sig(helper,bytes);add(site,[word(helper+4)],"C4 stack helper "+hex(helper));}catch(e){open.push({site:hex(site),reason:String(e)})}
 try{sig(0xf759,"ce c9 f8 df f6 ce ca 03 8d 48");sig(0xf797,"ce c9 e2 df f6 ce c9 ed 8d 0a");sig(0xf7b9,"bd f6 2e 17 8b 80 bd fa 9d de f6 97 f6 dc f4 bd f6 2e 17 8b 80 bd fa 9d");sig(0xf62e,"05 25 06 4d 27 09 c6 7f 39 81 ff 27 01 5f 0d 56 39");add(0xf7bf,[0xca03,0xc9ed],"two caller X loads; F62E preserves X");add(0xf7ce,[0xc9f8,0xc9e2],"two caller STX Temp2; assumes scratch preserved");}catch(e){open.push({site:"f7bf/f7ce",reason:String(e)})}
 try{sig(0xa703,"ce ca ea 13 ee 20 03 ce cb 08 8d 2d");sig(0xa711,"ce ca fd 13 ee 20 03 ce cb 1b 8d 1f");add(0xa745,[0xcaea,0xcb08,0xcafd,0xcb1b],"two BSR A73C inputs");}catch(e){open.push({site:"a745",reason:String(e)})}
 sig(0x7822,"ce be ba bd b5 70");sig(0xb570,"36 37 bd ff 2e 1a 83 00 e0 23 5a 1a 83 00 ff 22 54 33 32 bd fa 9d");sig(0xb5d5,"33 32 7e dc 8d");sig(0xff2e,"3c 30 e6 0b 20 04 3c 30 e6 0a b6 04 66 84 21 81 01 26 03 4f 38 39");
 add(0xb583,[0xbeba],"7825 caller; FF2E balanced X save and restore");add(0xdc8d,[0xbeba],"B5D7 tail from same caller");
 sig(0x8956,"ce bb be bd dd 76");sig(0xa956,"ce bb d4 bd dd 76");sig(0xad01,"ce bb c9 bd dd 76");sig(0xdd76,"36 37 13 58 e0 02 20 27 fc 04 64 4d 27 21");sig(0xdda5,"33 32 7e fa 9d");
 const tail={site:0xdda7,targets:[0xbbbe,0xbbc9,0xbbd4],counts:[m[0xbbbe],m[0xbbc9],m[0xbbd4]],basis:"three direct DD76 caller X loads; early tail leaves X unchanged"};
 if(tail.counts.some(n=>!n||n>10))throw Error("DDA7 counts");
 let fixtures=0,nonMonotonic=[];for(let r of [...records.values(),tail])for(let x of r.targets){let n=m[x],axis=Array.from({length:n},(_,i)=>m[x+1+4*i]);if(axis.some((v,i)=>i&&v<=axis[i-1]))nonMonotonic.push({table:hex(x),axis});for(let a=0;a<256;a++){let y=n,idx=0;if(a>axis[0])while(--y&&a>=axis[idx+1])idx++;if(idx>=n||y<0)throw Error("lookup index");fixtures++;}}
 return {records,tail,fixtures,nonMonotonic,open};
}
function idleProfile(m){
 const sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+p.toString(16));};
 sig(0x676b,"b6 d0 3e 27 7b 12 d5 80 78 13 d5 40 74");sig(0x6bc3,"12 d5 40 04 39");sig(0x4fdb,"bd 67 6b bd 6b c3 d6 d5 c5 c0 26 79");sig(0x5008,"85 20 26 13 12 d5 0f 04");sig(0x5014,"13 d5 30 48");sig(0x5061,"96 d5 85 30 26 f9 d6 d2 c0 10 25 f3");sig(0x552d,"96 d1 27 09");
 return new Map([[0x676e,m[0xd03e]===0],[0x6770,false],[0x6774,true],[0x6bc3,false],[0x4fe5,false],[0x500a,false],[0x5014,true],[0x5065,false],[0x506b,true],[0x552f,true]]);
}
function finalExtra(m,d){
 const sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+p.toString(16));},word=p=>m[p]*256+m[p+1];
 sig(0xf093,"08 08 a1 00 22 fa");sig(0xf118,"2b 06 7c 00 f4 05 20 f8");sig(0xf12f,"27 06 04 7a 00 f4 20 f8");sig(0xf427,"7e f1 ba");sig(0xf407,"96 4e 27 0f");sig(0xf41d,"b1 ca 6e 24 f6 4f 97 4e c6 11");
 let base=0xf014,thresholds=[],targets=[],cases=0;if(!(m[0xcaa3]&1))throw Error("CRUZ7");
 for(let i=1;i<=6;i++){thresholds.push(m[base+2*i]);targets.push(word(base+2*i+12));}
 if(thresholds.at(-1)!==255||thresholds.some((a,i)=>i&&a<thresholds[i-1]))throw Error("cruise table");
 for(let a=0;a<256;a++){let i=thresholds.findIndex(b=>a<=b);if(i<0||i>5)throw Error("cruise");cases++;}
 let maxShift=0;for(let v=0;v<65536;v++){let n=0,a=v||1;while(a<32768){a=a*2&65535;n++;if(n>15)throw Error("shift");}maxShift=Math.max(maxShift,n);}
 let tables=new Map();for(let [site,b,n] of [[0x5943,0x5841,8],[0x597c,0x5861,8],[0x59b5,0x5881,8],[0x5a84,0x5811,8]]){sig(site,"6e 00");tables.set(site,[...new Set(Array.from({length:n},(_,i)=>word(b+2*i)))]);}
 let shiftScan=0;for(let mask=0;mask<256;mask++){let a=0,c=1,n=0,handled=0;while(true){let v=a*2+c;c=v>255?1:0;a=v&255;if(c)break;if(mask&a)handled++;n++;if(n>8)throw Error("fault scan");c=0;}if(n!==8||handled!==mask.toString(2).replace(/0/g,"").length)throw Error("fault bits");shiftScan++;}
 let linear=(a,b)=>{let t=0;for(let p=a;p<b;){let q=d(p);t+=q.t;p=q.next;if(p>b)throw Error("linear");}return t;}; 
 let faultSkeleton=linear(0x5c3a,0x5c7e);if(m[0x5ca3]!==0x39)throw Error("fault exit");
 let resetTail=linear(0xf1ba,0xf1db)+linear(0xf407,0xf40b)+d(0xf41a).t;
 return {thresholds,targets:[...new Set(targets)],cases,maxShift,tables,shiftScan,faultSkeleton,resetTail};
}
function modeChecks(m,d){
 const sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+p.toString(16));};
 sig(0xdda2,"7e fa 9d 33 32 7e fa 9d");sig(0xdd95,"ce dd d6 20 08 ce dd c0 20 03 ce dd cb");sig(0xfb10,"f6 04 00 c5 40 26 05 0e 4f 97 b5 39");sig(0x5260,"f6 10 2e 2a fb b7 10 2f 39");
 const fw=[];for(let [start,stop] of [[0xe3c3,0xe435],[0xe477,0xe4f7]]){
  let sites=new Map(),seen=new Set();function visit(p,x){if(p<start||p>=stop)throw Error("F outside "+p.toString(16));let key=p+":"+x;if(seen.has(key))return;seen.add(key);let a=d(p);if(!a.pg&&a.o===0xce)x=m[p+1]*256+m[p+2];if(a.type==="call"){if(a.dest!==0xfa9d||x===null)throw Error("F call");if(!sites.has(p))sites.set(p,new Set());sites.get(p).add(x);visit(a.next,null);}else if(a.type==="cond"){visit(a.next,x);visit(a.dest,x);}else if(a.type==="bra"||a.type==="jmp")visit(a.dest,x);else if(a.type==="next")visit(a.next,x);else if(a.type!=="rts")throw Error("F type");}
  visit(start,null);for(let [site,ts] of sites)fw.push({site,targets:[...ts],counts:[...ts].map(p=>m[p])});}
 let tables=[0xe1ff,0xe21a].map(p=>({p,count:m[p],points:Array.from({length:m[p]},(_,i)=>m[p+1+4*i])}));for(let t of tables){if(!t.count||t.points.some((x,i)=>i&&x<=t.points[i-1]))throw Error("table order");}
 let tail=[0xddc0,0xddcb,0xddd6].map(p=>({p,count:m[p]}));
 return {fw,tables,tail,keyOnCycles:[...Array.from({length:0})],sci:{assumedReadyWithin:2560,polls:Math.ceil(2560/7)+2,max:7*(Math.ceil(2560/7)+2)+9}};
}
function nested(m){const word=p=>m[p]*256+m[p+1],map=new Map(),sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+p.toString(16))};
for(let [site,bases] of [[0x25c2,[0x25c5]],[0x2768,[0x276b]],[0x2840,[0x2843]],[0x2b91,[0x2b94]],[0x2c78,[0x2c7b,0x2c9b]],[0x2d2e,[0x2d31]],[0x2db3,[0x2db6]]]){sig(site,site===0x2768||site===0x2840?"6e 00":"ad 00");map.set(site,[...new Set(bases.flatMap(b=>Array.from({length:16},(_,i)=>word(b+2*i))))]);}
const records=[...Array.from({length:8},(_,i)=>0x37de+10*i),...Array.from({length:12},(_,i)=>0x3da9+10*i)];let targets=[...new Set(records.map(p=>word(p+4)))];for(let site of [0x4215,0x4260]){sig(site,"18 ad 00");map.set(site,targets);}return {map,records:records.map(p=>[p,word(p+4)])};}
function mainExtra(m,d){
 const word=p=>m[p]*256+m[p+1],sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+p.toString(16));};
 sig(0x3303,"ce b6 00");sig(0x3314,"8c b6 0e 24 55 08 08 20 e9");sig(0x4c7c,"5c 08 c1 02 25 f6");sig(0x4c8f,"cb 03 08 c1 06 25 f5");sig(0x4d8e,"ce c4 df");sig(0x4dc4,"8c c4 e3 23 e7");sig(0x752b,"ce 82 30");sig(0x7532,"08 8c 82 3b 23 f6");sig(0xb3ea,"a1 01 27 29 18 e1 01 25 05 4c 18 08 20 f2");sig(0x5eb3,"c6 04 5a 26 fd");sig(0xb526,"86 07 4a 26 fd");
 const specs=[[0x3306,7,[0x331d,0x336e]],[0x4c78,1,[0x4c84,0x4c89]],[0x4c8b,1,[0x4c98,0x4c9e]],[0x4dbe,5,[0x4dc9]],[0x752e,11,[0x7539]],[0xb3ea,255,[0xb417,0xb3f8]]];
 const loops=new Map();for(let [start,rep,exits] of specs){let terms={},repeat=[],paths=0;function walk(p,t,seen){if(p===start&&seen.size){repeat.push(t);return;}if(exits.includes(p)){(terms[p]??=[]).push(t);paths++;return;}if(seen.has(p)||seen.size>40)throw Error("loop body "+p.toString(16));seen=new Set(seen).add(p);let a=d(p);t+=a.t;if(a.type==="cond"){walk(a.dest,t,seen);walk(a.next,t,seen);}else if(a.type==="next")walk(a.next,t,seen);else if(a.type==="bra"||a.type==="jmp")walk(a.dest,t,seen);else throw Error("body "+p.toString(16));}walk(start,0,new Set());if(!repeat.length||!paths)throw Error("loop shape");loops.set(start,{rep,repeatMax:Math.max(...repeat),terms:Object.entries(terms).map(([p,v])=>({p:+p,min:Math.min(...v),max:Math.max(...v)+rep*Math.max(...repeat)}))});}
 const tables=new Map();for(let [site,base,n,anchor,bytes] of [[0x253a,0x2420,16,0x2531,"c4 0f 58 ce 24 20 3a ee 00 ad 00"],[0x2a22,0x2a25,32,0x2a19,"c4 1f ce 2a 25 58 3a ee 00 ad 00"],[0x3570,0x3573,16,0x3567,"c4 0f 58 ce 35 73 3a ee 00 ad 00"]]){sig(anchor,bytes);let ts=Array.from({length:n},(_,i)=>word(base+2*i));for(let a=0;a<256;a++)if(ts[(a&(n-1))]!==word(base+2*(a&(n-1))))throw Error("table");tables.set(site,[...new Set(ts)]);}
 return {loops,tables};
}
function extra(m,d){
 const word=p=>m[p]*256+m[p+1],sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+p.toString(16))};
 sig(0x5fd7,"c6 01 4a 27 03 58 20 fa 7e fe d8");sig(0x6506,"86 12 4a 26 fd");sig(0x652e,"86 12 4a 26 fd");sig(0x2487,"ce 24 3c 3a 96 90 08 08 08 08 1a ee 00 18 a1 00 25 f4");sig(0x24e4,"b6 b8 12 85 40 27 22");sig(0x45e9,"ce 44 bf f6 01 7c 05 cb 02 3a 04 f7 01 7c ee 00 ad 00");sig(0x4609,"f6 01 56 58 c4 1f ce 44 9f 3a ee 00 ad 00");
 const scan=(start,stop,force={})=>{let lo=Infinity,hi=0,paths=0;function rec(p,t,seen){if(p===stop){lo=Math.min(lo,t);hi=Math.max(hi,t);paths++;return;}let a=d(p),n=(seen[p]||0)+1;if(n>260)throw Error("loop");seen={...seen,[p]:n};t+=a.t;if(a.type==="rts"){if(stop!==null)throw Error("early return");lo=Math.min(lo,t);hi=Math.max(hi,t);paths++;return;}let q=a.type==="cond"?(force[p]?force[p](seen):[a.dest,a.next]):a.type==="next"?[a.next]:["jmp","bra"].includes(a.type)?[a.dest]:null;if(!q)throw Error("unexpected "+p.toString(16));for(let x of q)rec(x,t,seen);}rec(start,0,{});return {min:lo,max:hi,paths};};
 let shift=[];for(let a=0;a<256;a++){let n=a||256,b=1;for(let i=1;i<n;i++)b=b*2&255;shift.push({a,n,b});}
 let caller=new Set();for(let a=0;a<256;a++)for(let old=0;old<256;old++){let v=a&15;if(old!==0){if((old&15)!==v)continue;v=old;}if(v+16>255)caller.add((v+16)&255);}
 let tail=scan(0xfed8,null),fullShift={min:2+5+3+tail.min,max:2+255*10+5+3+tail.max};
 let threshold={cases:0,fallthrough:0,zeroSentinelMax:0,byGroup:[],examples:[]};
 for(let g=0;g<4;g++){let table=Array.from({length:4},(_,j)=>{let p=0x2440+g*16+j*4;return {addr:word(p),value:m[word(p)],flags:m[p+3]};});if(table[3].addr!==0&&(table[3].addr!==0x244e+16*g||table[3].value!==0))throw Error("sentinel");let fail=0;for(let a=0;a<256;a++)for(let ram0=0;ram0<256;ram0++){let j=table.findIndex((v,i)=>a>=(i===3&&v.addr===0?ram0:v.value));threshold.cases++;if(j<0){threshold.fallthrough++;fail++;if(threshold.examples.length<4)threshold.examples.push({g,a,ram0});}else if(ram0===0)threshold.zeroSentinelMax=Math.max(threshold.zeroSentinelMax,j+1);}threshold.byGroup.push({table,fail});}
 let temp=scan(0x2480,null,{0x2497:s=>s[0x2497]<4?[0x248d,0x2499]:[0x2499]});
 let off=scan(0x24e4,null,{0x24e9:s=>[0x250d]});
 let masks=scan(0x64ee,0x6538,{0x6509:s=>s[0x6509]<18?[0x6508]:[0x650b],0x6531:s=>s[0x6531]<18?[0x6530]:[0x6533]});
 let tx=Array.from({length:128},(_,i)=>word(0x44bf+2*i)),rx=Array.from({length:16},(_,i)=>word(0x449f+2*i));let slotCases=0;
 for(let a=0;a<256;a++)for(let b=0;b<256;b++){let v=((a*256+b)*2)&65535,offset=((v&255)+2)&255,v2=(v&0xff00)|offset,newSlot=(v2>>1)&255;if(offset!==2*((b+1)&127)||newSlot!==((b&128)|((b+1)&127)))throw Error("slot");slotCases++;}
 return {tail,fullShift,caller:[...caller].sort((a,b)=>a-b),shiftCases:256,callerCases:65536,threshold,temp,off,masks,tx:[...new Set(tx)],rx:[...new Set(rx)],slotCases,config2:m[0xb812]};
}
function qualify(m,d){
 const sig=(a,s)=>{if(!s.split(" ").every((x,i)=>m[a+i]===parseInt(x,16)))throw Error("signature "+a.toString(16))};
 sig(0x5bdd,"ce 00 1b a1 00 26 05 5f e7 00 20 08 08 8c 00 22 23 f1 c6 ff d7 f4 ce 00 22 18 ce 00 23");
 sig(0xfa9d,"18 ce 00 00 e6 00 18 3a 08 c6 04 a1 00 22 04 5f 20 1c 3a 18 09 27 f8 a1 04 24 f7");
 sig(0xb437,"18 ce b4 ac 1f 02 ff 04 18 ce b4 a8");
 sig(0xe230,"4c 81 0e 25 fb");sig(0xe24b,"4c 81 0a 25 fb");sig(0xe26c,"1f 30 80 fc");sig(0xe28f,"4c 81 0a 25 fb");sig(0xe2ab,"4c 81 0a 25 fb");
 const hx=p=>p.toString(16);const results={};
 function walk(start,stop,rules={},indirect=false){
  let min=Infinity,max=0,paths=0,maskedMin=Infinity,maskedMax=0,lastRead=0,firstWrite=0;
  function rec(p,t,seen,stack,sei,marks){
   if(p===stop||(stop===null&&m[p]===0x39&&!stack.length)){if(stop===null)t+=d(p).t;paths++;min=Math.min(min,t);max=Math.max(max,t);if(marks.mask!==undefined){maskedMin=Math.min(maskedMin,marks.mask);maskedMax=Math.max(maskedMax,marks.mask);}return;}
   let a=d(p),count=(seen[p]||0)+1;seen={...seen,[p]:count};if(count>300)throw Error("loop "+hx(p));
   t+=a.t;
   if(a.o===0x0f&&!a.pg)sei=t;
   if(a.o===0x0e&&!a.pg&&sei!==null)marks={...marks,mask:t-sei};
   if([0xe22c,0xe247,0xe26a,0xe28b,0xe2a7].includes(p))marks={...marks,write:t};
   if([0xe235,0xe250,0xe270,0xe294,0xe2b0].includes(p)){lastRead=Math.max(lastRead,t-marks.write);firstWrite=marks.write;}
   const step=(q,st=stack)=>rec(q,t,seen,st,sei,marks);
   if(a.type==="cond"){let choices=rules[p]?rules[p](seen):[a.dest,a.next];for(let q of choices)step(q);}
   else if(a.type==="next")step(a.next);
   else if(a.type==="bra"||a.type==="jmp")step(a.dest);
   else if(a.type==="call")step(a.dest,[...stack,a.next]);
   else if(a.type==="icall"&&indirect&&[0xb47a,0xb490,0xb4a1].includes(p)){for(let q of [0xb4a8,0xb4ac])step(q,[...stack,a.next]);}
   else if(a.type==="rts"&&stack.length)step(stack.at(-1),stack.slice(0,-1));
   else throw Error("unresolved "+hx(p));
  }
  rec(start,0,{},[],null,{});return {min,max,paths,...(maskedMax?{maskedMin,maskedMax,readEndAfterWrite:lastRead,writeAt:firstWrite}:{})};
 }
 // X ascends 1B..22, then descends 22..1B. Force loop exits and X-dependent Y copy branch.
 results.fault=walk(0x5bdd,null,{
  0x5bed:s=>s[0x5be0]<8?[0x5be0]:[0x5bef],
  0x5bfd:s=>s[0x5bfa]<=3?[0x5bff]:[0x5c0d],
  0x5c29:s=>s[0x5bfa]<8?[0x5bfa]:[0x5c2b],
  0x5c18:s=>s[0x5bfa]>=3?[0x5c2b]:[0x5c1a]
 });
 const linear=(a,b)=>{let t=0;for(let p=a;p<b;){let x=d(p);t+=x.t;p=x.next;}return t;};
 // Count=0 underflows Y to FFFF; valid nonzero count avoids huge scan.
 const prefix=linear(0xfa9d,0xfaac),finish=linear(0xfacb,0xfacf),endpoint=linear(0xfaac,0xfaaf)+finish,loop=linear(0xfab0,0xfab8)+d(0xfaaf).t,interp=linear(0xfab8,0xfacb)+finish;
 const bounds=n=>({min:prefix+endpoint,max:Math.max(prefix+(n-1)*loop+linear(0xfab0,0xfab4)+endpoint,n>1?prefix+(n-2)*loop+linear(0xfab0,0xfab8)+interp:0)});
 results.lookup={prefix,endpoint,loop,interp,count1:bounds(1),count10:bounds(10),count255:bounds(255),count0:bounds(65536)};
 results.bilinear=walk(0xb437,null,{},true);
 for(let [a,branch,n,stop] of [[0xe229,0xe233,14,null],[0xe23c,0xe24e,10,null],[0xe258,0xe26c,20,null],[0xe27c,0xe292,10,null],[0xe29c,0xe2ae,10,0xe2b7]]){
  let x=d(branch);results[hx(a)]=walk(a,stop,{[branch]:s=>s[branch]<n?[x.dest]:[x.next]});
 }
 let sites=[];for(let p=0x1200;p<0xffd3;p++)if(m[p]===0xce&&m[p+3]===0xbd&&m[p+4]===0xfa&&m[p+5]===0x9d){let x=m[p+1]*256+m[p+2];sites.push({p:hx(p),table:hx(x),count:m[x],rom:x>=0x1200&&!(x>=0xb600&&x<0xb800)});}
 results.sites={n:sites.length,rom:sites.filter(x=>x.rom).length,maxRomCount:Math.max(...sites.filter(x=>x.rom).map(x=>x.count)),nonRom:sites.filter(x=>!x.rom),zeroRom:sites.filter(x=>x.rom&&!x.count)};
 return results;
}

function table3d(m,d){
 const sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+p.toString(16));};
 sig(0xa766,"d6 90 ce b9 4d bd b3 ca");sig(0x7704,"ce c1 c3 12 65 80 03 ce c2 20 d6 90 bd b3 ca");sig(0x7727,"ce c1 66 bd b3 ca");
 sig(0xb3e3,"86 01 18 e1 00 23 2d a1 01 27 29 18 e1 01 25 05 4c 18 08 20 f2");
 sig(0xb4a8,"2d 0a 20 02 25 06 3d 89 00 40 20 04 40 3d 89 00 ab 00 39");
 const signed=v=>v>=128?v-256:v;
 function interp(base,next,frac,sign){
  const diff=(base-next)&255,N=!!(diff&128),V=!!((base^next)&(base^diff)&128),C=base<next;
  const inc=sign?N!==V:C,mag=inc?(-diff)&255:diff;
  return (base+(inc?1:-1)*((mag*frac+128)>>8))&255;
 }
 function oracle(base,next,f,sign){let v=(sign?signed(next)-signed(base):next-base);return (base+Math.sign(v)*Math.floor((Math.abs(v)*f+128)/256))&255;}
 let all=0,disagreements=0,edge=0,readPast=0,maxRep=0,results=[];
 for(let addr of [0xb94d,0xc1c3,0xc220,0xc166]){
  let rows=m[addr],cols=m[addr+1],sign=!!m[addr+2],axis=Array.from(m.slice(addr+3,addr+3+cols)),base=addr+3+cols,end=base+rows*cols;
  if(rows!==9||cols!==9||axis.some((v,i)=>i&&v<=axis[i-1]))throw Error("table geometry");
  let maxRepeat=0,counts={prefix:0,interior:0,endpoint:0},outside=0,zero=0,mismatches=0,edgeSensitivity=0;
  for(let b=0;b<256;b++){
   let i=0,f=0,rep=0;if(b<=axis[0])counts.prefix++;else{while(i<cols-1&&b>=axis[i+1]){i++;rep++;}if(i===cols-1)counts.endpoint++;else{counts.interior++;f=Math.floor((b-axis[i])*256/(axis[i+1]-axis[i]));}}
   maxRepeat=Math.max(maxRepeat,rep);let expected=axis.findIndex(v=>v>b)-1;if(b<=axis[0])expected=0;else if(b>=axis.at(-1))expected=cols-1;if(i!==expected)throw Error("column");
   for(let a=0;a<256;a++){
    let t=a*(rows-1),r=t>>8,g=t&255,x=base+r*cols+i;let v=[m[x],m[x+1],m[x+cols],m[x+cols+1]];
    let o=interp(interp(v[0],v[1],f,sign),interp(v[2],v[3],f,sign),g,sign);
    let c=Math.min(i+1,cols-1),w=[m[x],m[base+r*cols+c],m[x+cols],m[base+(r+1)*cols+c]];
    let ref=oracle(oracle(w[0],w[1],f,sign),oracle(w[2],w[3],f,sign),g,sign);
    if(o!==ref)mismatches++;
    if(i===cols-1)zero++;
    if(x+cols+1>=end){outside++;if(f!==0)throw Error("outside with nonzero fraction");for(let z of [0,255])if(interp(interp(v[0],v[1],f,sign),interp(v[2],z,f,sign),g,sign)!==o)edgeSensitivity++;}
   }
  }
  all+=65536;disagreements+=mismatches;edge+=zero;readPast+=outside;maxRep=Math.max(maxRep,maxRepeat);results.push({addr,rows,cols,sign,axis,end,maxRepeat,counts,outside,zero,mismatches,edgeSensitivity});
 }
 if(disagreements||results.some(x=>x.edgeSensitivity))throw Error("interpolation");
 return {results,all,disagreements,edge,readPast,maxRep,sites:[0xa76b,0x7710,0x772a]};
}
function correlated(m,d,routine){
 const hex=p=>p.toString(16).padStart(4,"0"),word=p=>m[p]*256+m[p+1],sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+hex(p));};
 sig(0x41f6,"a1 00 26 45");sig(0x4241,"a1 00 26 43");sig(0x423c,"0d 20 01 0c 39");sig(0x4285,"0d 20 01 0c 39");sig(0x5c3a,"49 25 66 cb 03 95 5b 27 f7");sig(0x5c5e,"bd 5b 0a 13 f8 80 12 24 10");sig(0x5b7b,"0c 7e 5b dc");sig(0x5bdb,"0d 39");
 const aisSites=new Map(),aisCache=new Map(),faultCache=new Map();
 const records=new Set([...Array.from({length:8},(_,i)=>0x37de+10*i),...Array.from({length:12},(_,i)=>0x3da9+10*i)]);
 for(let p=0x1200;p<0xfffd;p++)if(m[p]===0xbd&&[0x41f6,0x4241].includes(word(p+1))){if(m[p-3]!==0xce||!records.has(word(p-2)))throw Error("unknown AIS caller "+hex(p));aisSites.set(p,{site:p,target:word(p+1),record:word(p-2),getter:word(word(p-2)+4),paired:m[p+3]===0x25});}
 function local(start,stop,choices,callTarget,carrySites){
  let ranges={},masked=new Set(),cli=new Set(),cop=new Set(),paths=0;
  function walk(p,lo,hi,c,seen){if(p<start||p>stop||seen.has(p))throw Error("local CFG "+hex(p));let a=d(p);seen=new Set(seen).add(p);lo+=a.t;hi+=a.t;
   if(carrySites.has(p))c=carrySites.get(p);
   if(!a.pg&&a.o===0x0f)masked.add(p);if(!a.pg&&a.o===0x0e)cli.add(p);
   if(a.type==="rts"){if(c===null)throw Error("carry");let r=ranges[c]??[Infinity,-Infinity];ranges[c]=[Math.min(r[0],lo),Math.max(r[1],hi)];paths++;return;}
   if(a.type==="call"||a.type==="icall"){let sub=routine(callTarget(p,a));if(sub.max===null)throw Error("sub "+hex(p)+JSON.stringify(sub.issues));for(let x of sub.masked)masked.add(x);for(let x of sub.cli)cli.add(x);for(let x of sub.cop)cop.add(x);walk(a.next,lo+sub.min,hi+sub.max,c,seen);}
   else if(a.type==="cond"){for(let q of choices(p,a))walk(q,lo,hi,c,seen);}
   else if(a.type==="next")walk(a.next,lo,hi,c,seen);else if(a.type==="bra"||a.type==="jmp")walk(a.dest,lo,hi,c,seen);else throw Error("type "+hex(p));
  }
  walk(start,0,0,null,new Set());return {ranges,paths,masked:[...masked],cli:[...cli],cop:[...cop]};
 }
 function ais(site){let v=aisSites.get(site);if(!v)throw Error("unknown AIS site");let key=v.target+":"+v.record;if(aisCache.has(key))return aisCache.get(key);let first=v.target===0x41f6,branch=first?0x4204:0x424f,indirect=first?0x4215:0x4260;
  let z=local(v.target,first?0x4240:0x4289,(p,a)=>p===branch?[m[v.record+2]===0?a.dest:a.next]:[a.next,a.dest],(p,a)=>p===indirect?v.getter:a.dest,new Map(first?[[0x423c,1],[0x423f,0]]:[[0x4285,1],[0x4288,0]]));aisCache.set(key,z);return z;}
 function fault(desc){
  if(faultCache.has(desc))return faultCache.get(desc);let flags=m[desc+3],count=m[desc+1];
  if(!count)throw Error("count zero needs caller B context");
  let fixed=new Map([[0x5b0d,false],[0x5b15,!(flags&0x80)],[0x5b1a,!!(flags&8)],[0x5b21,count===1],[0x5b26,!!(flags&16)],[0x5b2b,!(flags&64)],[0x5b39,!(flags&32)],[0x5b97,!(flags&64)],[0x5bab,!(flags&32)],[0x5bb3,!!(flags&8)],[0x5bb8,!(flags&64)]]);
  let z=local(0x5b0a,0x5bdc,(p,a)=>fixed.has(p)?[fixed.get(p)?a.dest:a.next]:[a.next,a.dest],(p,a)=>a.dest,new Map([[0x5b7b,0],[0x5bdb,1]]));faultCache.set(desc,z);return z;
 }
 function scan(){let rows=[],masked=new Set([0x5c4a]),cli=new Set([0x5c4f]),cop=new Set();let min=11,max=28;
  for(let i=0;i<8;i++){let p=0x57f9+3*i,desc=word(p),flags=m[desc+3],z=fault(desc),terms=[13];let prefix=61+((flags&16)?6:0);
   for(let [c,r] of Object.entries(z.ranges)){let suffix=6+11+((flags&16)?3+(+c===1?25:0):0);terms.push(prefix+r[1]+suffix);}
   for(let x of z.masked)masked.add(x);for(let x of z.cli)cli.add(x);for(let x of z.cop)cop.add(x);if((flags&16)&&z.ranges[1]){masked.add(0x5c71);cli.add(0x5c76);}
   let hi=Math.max(...terms);max+=hi;rows.push({bit:i,desc:hex(desc),flags,threshold:m[desc+1],ranges:z.ranges,maxBit:hi,mask:m[p+2]});}
  return {min,max,rows,masked:[...masked],cli:[...cli],cop:[...cop]};}
 return {aisSites,ais,scan};
}
function copBudget(m,d,out){
 let calls=new Map(out.rows[0].calls.map(c=>[parseInt(c.pc,16),c]));
 function interval(a,b){let lo=0,hi=0;for(let p=a;p<b;){let q=d(p);if(q.next>b||!["next","call","rts"].includes(q.type))throw Error("unexpected main control flow");lo+=q.t;hi+=q.t;if(q.type==="call"){let c=calls.get(p);if(c?.max==null)throw Error("open");lo+=c.min;hi+=c.max;}p=q.next;}return [lo,hi];}
 const prefix=interval(0x92d9,0x92e6),between=interval(0x92e6,0x9348).map(x=>x+6+94),suffix=interval(0x934b,0x93a1).map(x=>x+11);
 const total=interval(0x92d9,0x93a1);if(total[0]!==out.rows[0].summary.min||total[1]!==out.rows[0].summary.max)throw Error("root crosscheck");
 let next=out.rows.slice(1).map((r,i)=>({name:r.name,secondMainKickToSubKick:suffix.map(x=>x+57+21*i+100),subKickToReturn:[r.summary.min-100,r.summary.max-100]}));
 return {prefix,between,suffix,total,next,nominalCopCycles:131072,nominalMainPassCycles:21504,scope:"CPU execution only; no interrupt latency, pacing or correlated state; includes structural overapprox and prior assumptions"};
}

function mainStack(m,d){
 const h=p=>p.toString(16).padStart(4,"0"),word=p=>m[p]*256+m[p+1],inCode=p=>p>=0x1200&&p<0xb600||p>=0xda0c&&p<0xe000||p>=0xe229&&p<0xffd6;
 const mx=mainExtra(m,d),nx=nested(m),fx=finalExtra(m,d),ex=extra(m,d),idle=idleProfile(m);
 let ts=new Map([...mx.tables,...nx.map,...fx.tables,[0xf0ae,fx.targets],[0x45f9,ex.tx],[0x4615,ex.rx],...[0xb47a,0xb490,0xb4a1].map(p=>[p,[0xb4a8,0xb4ac]])]);
 const forced=new Map([...idle,[0x93de,true],[0xfb15,false],[0xf066,false],[0x24e9,true]]);
 function trace(root,entryI){
 const ends=new Set(),hprio=new Set(),timerCallers=new Set();let unmaskedPeak=0;
  let work=[[root,2,[{pc:0,n:2}],entryI,-1]],seen=new Set(),issues=new Set(),peak=2,peakPC=root,peakChain=[],returns=0;
  while(work.length){let [p,n,s,i,saved]=work.pop(),key=p+":"+n+":"+i+":"+saved+":"+s.map(f=>f.pc+"/"+f.n).join(",");if(seen.has(key))continue;seen.add(key);if(seen.size>250000){issues.add("state-limit");break;}if(n>60||n<2||!inCode(p)){issues.add("depth/outside:"+h(p)+":"+n);continue;}let a;try{a=d(p)}catch(e){issues.add("decode:"+h(p));continue;}let o=a.o,pg=a.pg,delta=0;
   if(!pg&&[0x36,0x37,0x34].includes(o))delta=1;else if(!pg&&[0x32,0x33,0x31].includes(o))delta=-1;else if(o===0x3c)delta=2;else if(o===0x38)delta=-2;else if(o===0x35||(!pg&&o>=0x80&&o<0xc0&&(o&15)===14)){issues.add("SP-write:"+h(p));continue;}
   if(p===0x5fc3&&root===0x93c1){let ret=s.at(-1)?.pc;if(![0xe3bd,0xe469].includes(ret))throw Error('unexpected C timer caller '+h(ret));timerCallers.add(h(ret-3));}if(p===0x6745)hprio.add(i);if(p===0xfede)saved=i;if(!pg&&o===0x06){issues.add('TAP:'+h(p));continue;}if(!pg&&o===0x0e)i=0;if(!pg&&o===0x0f)i=1;n+=delta;if(i===0)unmaskedPeak=Math.max(unmaskedPeak,n);if(n>peak){peak=n;peakPC=p;peakChain=s.map(f=>h(f.pc));}
   const push=(q,n,s)=>{if(i===0)unmaskedPeak=Math.max(unmaskedPeak,n);work.push([q,n,s,i,saved]);};
   if(a.type==="call"||a.type==="icall"){let t=a.type==="call"?[a.dest]:ts.get(p);if(!t){issues.add("target:"+h(p));continue;}if(n+2>peak){peak=n+2;peakPC=p;peakChain=s.map(f=>h(f.pc));}for(let q of t)push(q,n+2,[...s,{pc:a.next,n:n+2}]);}
   else if(a.type==="rts"){let f=s.at(-1);if(!f||f.n!==n){issues.add("RTS:"+h(p)+":"+n+":"+String(f?.n));continue;}if(f.pc===0){if(n!==2||s.length!==1)issues.add("outer-return");else{returns++;ends.add(i);}}else push(f.pc,n-2,s.slice(0,-1));}
   else if(a.type==="cond"){if(p===0xfee8){if(saved<0){issues.add('saved I unknown');continue;}push(saved?a.dest:a.next,n,s);}else if(p===0xfeed&&root===0x93c1){if(![0xe3bd,0xe469].includes(s.at(-1)?.pc))throw Error('unqualified C mask');push(a.next,n,s);}else if(forced.has(p))push(forced.get(p)?a.dest:a.next,n,s);else{push(a.next,n,s);push(a.dest,n,s);}}
   else if(a.type==="next")push(a.next,n,s);else if(a.type==="jmp"||a.type==="bra")push(a.dest,n,s);else if(a.type==="ijmp"){let t=ts.get(p);if(!t)issues.add("target:"+h(p));else for(let q of t)push(q,n,s);}else issues.add("type:"+h(p));
  }return {root:h(root),entryI,timerCallers:[...timerCallers],exitI:[...ends],hprio:[...hprio],unmaskedPeak,states:seen.size,peak,peakPC:h(peakPC),peakChain,returns,issues:[...issues].slice(0,30),issueCount:issues.size};
 }
 return [0x92d9,...Array.from({length:8},(_,i)=>word(0x92c9+i*2))].flatMap(root=>[0,1].map(i=>trace(root,i)));
}


function cTimerProof(m){
 const h=p=>p.toString(16).padStart(4,"0"),sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+h(p));};
 sig(0x5fc3,"84 0f d6 5c 27 07 c4 0f 11 26 08 96 5c 8b 10 25 03 97 5c 39 c6 01 4a 27 03 58 20 fa 7e fe d8");
 sig(0xfed8,"7f 00 5c 17 53 36 07 36 0f d4 58 d7 58 32 85 10 26 07 32 81 80 27 01 0e 39 32 81 80 39");
 sig(0xe3b4,"13 58 02 0a 86 02 bd 5f c3");sig(0xe460,"13 58 01 12 86 01 bd 5f c3");
 sig(0xe256,"0e 39");sig(0x93d9,"b6 b8 12 85 20 27 03 bd 47 2f 39");if(m[0xb812]&32)throw Error("config");
 let total=0,clear=0,mask80=[],cCases=0,cClear=[],cMismatch=0;
 for(let a=0;a<16;a++)for(let t=0;t<256;t++)for(let i=0;i<2;i++){
  let mask=0,clearNow=false,newT=t,exitI=i,loops=0;
  // Translate 5FC3..5FDF literally; carry after 8-bit addition.
  let A=a,B=t;
  if(B!==0){B&=15;if(A!==B){total++;if(a===1||a===2)cCases++;continue;}A=t;}
  let s=A+16;A=s&255;
  if(s>255){B=1;do{A=(A-1)&255;loops++;if(A===0)break;B=(B<<1)&255;}while(loops<=256);if(loops>256)throw Error("loop");mask=B;clearNow=true;newT=0;exitI=i||mask===128?1:0;clear++;if(mask===128)mask80.push({a,t,i});}else newT=A;
  let oracle=(t>=240&&(t&15)===a),refMask=oracle?(a===0?0:(1<<(a-1))&255):0;
  if(clearNow!==oracle||mask!==refMask||exitI!==(i||refMask===128?1:0))throw Error("oracle");
  total++;if(a===1||a===2){cCases++;if(clearNow)cClear.push({a,t,i,mask,exitI});if(exitI!==i)cMismatch++;}
 }
 if(cMismatch)throw Error("C I-state");
 return {total,clear,mask80,cCases,cClear,cMismatch,config:m[0xb812]};
}
for(const path of process.argv.slice(2)){let b=readFileSync(path);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify({timer:cTimerProof(m),rows:mainStack(m,audit(m))},null,2));}
