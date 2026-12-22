// Conditional dispatch follow-up; no active diagnostics or firmware output.
// Conditional target-set delta; derived from audit_fcc_c4_compaction_ownership.mjs. Not a runtime proof.
// Selected ROM ownership and bounded dispatch table survey. No firmware output.
import fs from 'node:fs';
import crypto from 'node:crypto';
const bytes=Array.from(fs.readFileSync(process.argv[2]));if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite required');
const [manifest,pointers,seeds]=process.argv.slice(3,6).map(p=>JSON.parse(fs.readFileSync(p,'utf8')));
const o=p=>p-0x1200,hex=s=>s.split(/\s+/).map(x=>parseInt(x,16));
function put(b,p,old,next){old=hex(old);next=hex(next);if(old.length!==next.length||old.some((v,i)=>b[o(p)+i]!==v))throw Error('signature '+p.toString(16));b.splice(o(p),old.length,...next);}
const sum=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;
function patch(raw){let b=raw.slice();put(b,0x4d06,'25 27 97 b8 0e b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 09 a6 00 2a 0e','25 02 97 b8 0e 25 23 b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 07 2b 0e');put(b,0x4c44,'23','d9');put(b,0x4c65,'02','b8');b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-sum(b))&255;if(sum(b)!==0x33)throw Error('checksum');return b;}









function compact(image){
 const b=image.slice(),o=p=>p-0x1200;let old=b.slice(o(0xdfe9),o(0xe000));if(old.join()!==[1,1,1,1,1,0xbd,0xde,0xda,0x33,0x38,0x0e,0x4f,0x13,0x65,0x10,3,0x7e,0x76,0xa6,0x7e,0x76,0xd5,255].join())throw Error("signature");
 b.splice(o(0xdfe9),old.length,...old.slice(5,-1),...Array(6).fill(255));
 const s=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-s(b))&255;if(s(b)!==0x33)throw Error("checksum");return b;
}

function tailCompact(raw){const b=raw.slice(),o=p=>p-0x1200;let old="1c 00 40 31 31 0e 39 31 31 31 31 0e 39";if(b.slice(o(0xfe2b),o(0xfe38)).map(x=>x.toString(16).padStart(2,"0")).join(" ")!==old)throw Error("tail sig");if(b.slice(o(0xff72),o(0xff75)).join()!=="126,254,50")throw Error("discard sig");b.splice(o(0xfe2b),13,0x1c,0,0x40,0x20,2,0x31,0x31,0x31,0x31,0x0e,0x39,255,255);b[o(0xff74)]=0x30;let s=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-s(b))&255;if(s(b)!==0x33)throw Error("checksum");return b}

function compactGuard(raw){
 let b=raw.slice();const o=p=>p-0x1200;const put=(p,old,nn)=>{let a=old.split(" ").map(x=>parseInt(x,16)),z=nn.split(" ").map(x=>parseInt(x,16));if(a.length!==z.length||b.slice(o(p),o(p)+a.length).join()!==a.join())throw Error("signature "+p.toString(16));b.splice(o(p),a.length,...z)};
 put(0xdf05,"30","2c");put(0xdf0a,"35","2a");put(0xdf27,"0e","0a");put(0xdf2c,"13","08");put(0xdf2e,"15","0a");
 put(0xdf32,"01 01 01 01 7e b5 f2 01 01 01 01 01 01 01 33 32 0d 39 33 32 0c 39","7e b5 f2 33 32 0d 39 33 32 0c 39 ff ff ff ff ff ff ff ff ff ff ff");
 put(0xb5ef,"7e df 40","7e df 35");put(0xb5fa,"7e df 44","7e df 39");
 const s=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-s(b))&255;if(s(b)!==0x33)throw Error("checksum");return b;
}

function rowOverlay(raw,shared){
 const b=raw.slice(),o=p=>p-0x1200,prefix=[0x86,0x10,0x3d,0x37,0x16,0x3a,0x33,0xa6,0,0xa0,1],old=[...prefix,0x7e,0xb4,0xa8,...Array(18).fill(0),...prefix,0x7e,0xb4,0xac];if(b.slice(o(0xff00),o(0xff2e)).join()!==old.join())throw Error("row sig");if(b.slice(o(0xb553),o(0xb556)).join()!=="189,255,32"||b.slice(o(0xfe63),o(0xfe66)).join()!=="189,255,0")throw Error("caller sig");
 const next=shared?[0x8d,3,0x7e,0xb4,0xa8,...prefix,0x39,0x8d,0xf2,0x7e,0xb4,0xac]:[...prefix,0x7e,0xb4,0xa8,...prefix,0x7e,0xb4,0xac];
 b.splice(o(0xff00),46,...next,...Array(46-next.length).fill(255));b[o(0xb555)]=shared?0x11:0x0e;
 const s=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-s(b))&255;if(s(b)!==0x33)throw Error("checksum");return b
}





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




function ownership(original,neutral,audit,manifest,pointers,seeds,typed=false){
 const m=new Uint8Array(65536),base=new Uint8Array(65536);m.set(neutral,0x1200);base.set(original,0x1200);const d=audit(m),h=x=>x.toString(16).padStart(4,"0"),rw=(p,q=m)=>(q[p]<<8)|q[p+1],inCode=p=>p>=0x1200&&p<0xb600||p>=0xda0c&&p<0xe000||p>=0xe229&&p<0xffd6;
 const ranges=[[0xdf3d,0xdf48],[0xfe38,0xfe40],[0xff1c,0xff2e]],hit=p=>ranges.some(([a,b])=>p>=a&&p<b);
 const tables=[{pc:0x253a,start:0x2420,n:16},{pc:0x2a22,start:0x2a25,n:32},{pc:0x3570,start:0x3573,n:16},{pc:0x4615,start:0x449f,n:16},{pc:0x5078,start:0x4e7c,n:22},{pc:0x5144,start:0x4fc5,n:12},{pc:0x52a5,start:0x4fb9,n:6},{pc:0x929f,start:0x92c9,n:8}];
 const pp=[...new Set([...pointers.map(x=>parseInt(x,16)),...Array.from({length:128},(_,i)=>0x44bf+2*i)])],all=new Set(),open=new Set(),incoming=[],direct=[],immediate=[],resolved=new Map(),work=[0x8deb,0x9280,0xa74b,0xdf00,0xdeda,0xdfe0,0x52df,0x52e4,0x52e9,...Array.from({length:21},(_,i)=>rw(0xffd6+2*i)),...Object.keys(seeds).map(x=>parseInt(x,16)),...pp.map(p=>rw(p))].filter(inCode);
const isDataPointer=p=>p>=0xe939&&p<0xe9c5&&(p-0xe939)%14!==0;const aisData=p=>p>=0x3da9&&p<0x3e21&&(p-0x3da9)%10===6;const removed=[];if(typed){for(let i=work.length-1;i>=0;i--){let p=work[i];if(p===0x2e85||p===0x3e21||p>=0xe931&&p<0xe9c5){removed.push(h(p));work.splice(i,1)}}}const dataRoots=pp.filter(p=>isDataPointer(p)||aisData(p)).map(p=>[h(p),h(rw(p))]);
 let tableRows=tables.map(t=>{let words=Array.from({length:t.n},(_,i)=>rw(t.start+i*2));let unchanged=words.every((w,i)=>w===rw(t.start+i*2,base));let valid=words.every(inCode);if(unchanged&&valid)resolved.set(t.pc,words);return {pc:h(t.pc),start:h(t.start),n:t.n,unique:new Set(words).size,unchanged,valid,targetsInCandidate:words.filter(hit).map(h),words:words.map(h)}});
let extra=[];const add=(pc,positions,filter=(v,i)=>true)=>{let words=positions.map(p=>rw(p)).filter(filter),same=positions.every(p=>rw(p)===rw(p,base));if(!same||!words.every(inCode)||words.some(hit))throw Error("new table "+h(pc));resolved.set(pc,words);extra.push({pc:h(pc),n:words.length,unique:new Set(words).size,positions:positions.length,words:words.map(h)});};const seq=(p,n,stride=2)=>Array.from({length:n},(_,i)=>p+stride*i);
add(0x1ac4,seq(0x1ac6,18));add(0x1f46,seq(0x1aea,22),(v,i)=>v!==0&&i!==18);add(0x1f60,seq(0x1b16,14),v=>v!==0);
for(let [pc,bs] of [[0x25c2,[0x25c5]],[0x2768,[0x276b]],[0x2840,[0x2843]],[0x2b91,[0x2b94]],[0x2c78,[0x2c7b,0x2c9b]],[0x2d2e,[0x2d31]],[0x2db3,[0x2db6]]])add(pc,bs.flatMap(p=>seq(p,16)));
for(let pc of [0x4215,0x4260])add(pc,[...seq(0x37de+4,8,10),...seq(0x3da9+4,12,10)]);
for(let pc of [0xb47a,0xb490,0xb4a1]){resolved.set(pc,[0xb4a8,0xb4ac]);extra.push({pc:h(pc),n:2,words:["b4a8","b4ac"]})}
add(0xea36,seq(0xe939,10,14));add(0xea84,seq(0xea94,4));
add(0x2fae,seq(0x2f3a,15));add(0x45f9,seq(0x44bf,128));add(0x554d,seq(0x4ebb,64));for(let [pc,p] of [[0x5943,0x5841],[0x597c,0x5861],[0x59b5,0x5881],[0x5a84,0x5811]])add(pc,seq(p,8));if(!(m[0xcaa3]&1))throw Error("CRUZ7");add(0xf0ae,seq(0xf022,6));
 const initialRoots=new Set(work);
 while(work.length){let p=work.pop();if(all.has(p))continue;all.add(p);if(!inCode(p)){open.add(h(p)+":outside");continue}let z;try{z=d(p)}catch(e){open.add(h(p)+":decode");continue}if(z.dest!==null&&hit(z.dest))incoming.push([h(p),h(z.dest)]);let o=z.o,lo=o&15,b=p+1+!!z.pg,mode=(o>>4)&3;
 if(z.type==="next"){if(o>=0x80&&mode===3){let a=rw(b);if(hit(a)||hit(a+1)&&[3,12,13,14,15].includes(lo))direct.push([h(p),h(a)])}if(o>=0x70&&o<0x80&&hit(rw(b)))direct.push([h(p),h(rw(b))]);if([0x83,0x8c,0x8e,0xce,0xcc,0xc3].includes(o)&&hit(rw(b)))immediate.push([h(p),h(rw(b))])}
 if(z.type==="call"||z.type==="cond")work.push(z.dest,z.next);else if(z.type==="jmp"||z.type==="bra")work.push(z.dest);else if(p===0x7ac4)work.push(...Array.from({length:4},(_,i)=>rw(0x78e4+2*i)),z.next);else if(z.type==="icall"||z.type==="ijmp"){if(resolved.has(p))work.push(...resolved.get(p));else open.add(h(p)+":"+z.type);if(z.type==="icall")work.push(z.next)}else if(z.type==="next")work.push(z.next)}
 let span=ranges.map(([lo,hi])=>({range:h(lo)+"-"+h(hi-1),ff:m.slice(lo,hi).every(v=>v===255),decodedStarts:[...all].filter(p=>p>=lo&&p<hi).map(h),annotated:pp.filter(p=>rw(p)>=lo&&rw(p)<hi).map(h),raw:Array.from({length:60927},(_,i)=>i+0x1200).filter(p=>rw(p)>=lo&&rw(p)<hi).map(p=>[h(p),h(rw(p))]),manifest:manifest.entries.filter(e=>e.offset+0x1200<hi&&e.offset+0x1200+e.length>lo).map(e=>e.name)}));
 let alias=[];for(let fb=0;fb<256;fb++){let off=fb&254;if(off===8)off-=2;let dest=rw(0x78dc+off);if(dest<=0x46a&&dest+1>=0x46a)alias.push({fb,dest:h(dest)})}
 const idx=[],loads=[],decoded=[...all].filter(inCode).flatMap(p=>{try{return [d(p)]}catch{return []}});const risk=(a,w=1)=>Array.from({length:w},(_,i)=>(a+i)&65535).some(hit);const near=a=>Array.from({length:257},(_,i)=>(a+i)&65535).some(hit);const preds=new Map();for(const z of decoded){for(const q of [z.next,z.dest].filter(x=>x!==null)){if(!preds.has(q))preds.set(q,[]);preds.get(q).push(z)}}for(const z of decoded){const p=z.pc,op=z.o,pg=z.pg,b=p+1+!!pg,mode=(op>>4)&3,lo=op&15;if(op===0xce&&[0,0x18].includes(pg))loads.push({pc:h(p),reg:pg?"Y":"X",base:h(rw(b)),near:near(rw(b)),ccb5:Array.from({length:257},(_,i)=>(rw(b)+i)&65535).includes(0xccb5)});let width=1,kind=null;if(z.type==="next"&&op>=0x80&&mode===2){width=[3,12,13,14,15].includes(lo)&&(lo!==13||op>=0xc0)?2:1;kind=lo===7||lo===15||op>=0xc0&&lo===13?"write":"read"}else if(op>=0x60&&op<0x70&&[0,3,4,6,7,8,9,10,12,13,15].includes(lo)){kind=lo===13?"read":lo===15?"write":"rmw"}else if([0x1c,0x1d,0x1e,0x1f].includes(op)){kind=op<=0x1d?"rmw":"read"}if(!kind)continue;const reg=pg===0x18||pg===0xcd?"Y":"X",off=m[b];let prev=(preds.get(p)??[]).filter(q=>q.next===p&&q.type==="next"&&q.o===0xce&&(q.pg===0&&reg==="X"||q.pg===0x18&&reg==="Y"));let local=prev.map(q=>({pc:h(q.pc),base:h(rw(q.pc+1+!!q.pg)),ea:h((rw(q.pc+1+!!q.pg)+off)&65535),hit:risk((rw(q.pc+1+!!q.pg)+off)&65535,width)}));idx.push({pc:h(p),reg,kind,width,off,local})}const diag=Array.from({length:256},(_,i)=>({i,source:h(0xe026+2*i),target:h(rw(0xe026+2*i)),hit:hit(rw(0xe026+2*i)),same:rw(0xe026+2*i)===rw(0xe026+2*i,base)}));const exactCcb5=Array.from({length:60927},(_,i)=>i+0x1200).filter(p=>rw(p)===0xccb5).map(h);
const flowPred=new Map(),nodesByPC=new Map(decoded.map(z=>[z.pc,z]));const edge=(p,q)=>{if(!nodesByPC.has(q))return;if(!flowPred.has(q))flowPred.set(q,new Set());flowPred.get(q).add(p)};for(const z of decoded){const p=z.pc;if(z.type==="call"||z.type==="cond"){edge(p,z.dest);edge(p,z.next)}else if(z.type==="jmp"||z.type==="bra")edge(p,z.dest);else if(p===0x7ac4){for(let i=0;i<4;i++)edge(p,rw(0x78e4+2*i));edge(p,z.next)}else if(z.type==="icall"||z.type==="ijmp"){for(const q of resolved.get(p)??[])edge(p,q);if(z.type==="icall")edge(p,z.next)}else if(z.type==="next")edge(p,z.next)}
function effect(z,reg){const a=z.o,pg=z.pg,lo=a&15,g=a>=0xc0;if(z.type==="call"||z.type==="icall"||z.type==="ijmp"||z.pc===0x7ac4)return ["stop","transfer"];if(z.type==="cond"||z.type==="bra"||z.type==="jmp")return ["keep"];if(z.type!=="next")return ["stop","terminal"];if(a===0x8f)return ["stop","exchange"];if(a===0xcf)return ["stop","stop opcode"];if(a===0xce&&(pg===0||pg===0x18)){const target=pg?"Y":"X";return target===reg?["base",rw(z.pc+1+!!pg)]:["keep"]}if([8,9].includes(a)&&(pg===0||pg===0x18)){const target=pg?"Y":"X";return target===reg?["step",a===8?1:-1]:["keep"]}if(pg===0&&[1,4,5,6,7,10,11,12,13,14,15,16,17,22,23,25,27,49,50,51,52,54,55,61].includes(a))return ["keep"];if((pg===0||pg===0x18)&&[0x1c,0x1d,0x1e,0x1f,0x3c].includes(a))return ["keep"];if(!pg&&[0x14,0x15].includes(a))return ["keep"];if((pg===0||pg===0x18)&&a>=0x40&&a<0x80)return ["keep"];if(a>=0x80&&[0,0x18,0x1a,0xcd].includes(pg)){if(g&&lo===14)return ["stop","index load"];if(lo===15||!g&&lo===14)return ["keep"];if([0,1,2,3,4,5,6,7,8,9,10,11,12,13].includes(lo))return ["keep"]}return ["stop","other opcode"]}
const callTargets=[...new Set(decoded.filter(z=>z.type==="call").map(z=>z.dest))].sort((a,b)=>a-b);const contracts={X:new Map(),Y:new Map()};
for(const reg of ["X","Y"])for(const entry of callTargets){const visiting=new Set(),done=new Set();let returns=0;function walk(p){if(done.has(p))return true;if(visiting.has(p)||done.size+visiting.size>=128||!nodesByPC.has(p))return false;const z=nodesByPC.get(p),a=z.o,pg=z.pg;if(z.type==="rts"){done.add(p);returns++;return true;}if(z.type==="call"||z.type==="icall"||z.type==="ijmp"||z.pc===0x7ac4)return false;if(z.type==="next"){if([0x30,0x31,0x32,0x33,0x34,0x35,0x36,0x37,0x38,0x3c,0x3e,0x3f,0x8e,0x9e,0xae,0xbe].includes(a)||(!pg&&a>=0x80&&a<0xc0&&(a&15)===15))return false;if(effect(z,reg)[0]!=="keep")return false;}else if(!["cond","jmp","bra"].includes(z.type))return false;visiting.add(p);let qs=z.type==="cond"?[z.dest,z.next]:z.type==="jmp"||z.type==="bra"?[z.dest]:[z.next];let ok=qs.every(walk);visiting.delete(p);if(ok)done.add(p);return ok;}if(walk(entry)&&returns>0)contracts[reg].set(entry,{entry:h(entry),nodes:done.size,returns});}
const calleePass={X:0,Y:0},passed=new Set();
const abSites=decoded.filter(z=>z.o===0x3a&&(z.pg===0||z.pg===0x18)&&z.type==="next"),bDomains=new Map();
for(const z of abSites){let lo=255,hi=0,why=[];const ps=flowPred.get(z.pc);if(initialRoots.has(z.pc)||!ps?.size){lo=0;hi=255;why.push("root/default");}for(const p of ps??[]){const q=nodesByPC.get(p);let a=0,c=255,tag="default";if(q.pg===0&&q.type==="next"&&q.next===z.pc){const imm=m[q.pc+1];if(q.o===0xc6){a=c=imm;tag="LDAB";}else if(q.o===0x5f){a=c=0;tag="CLRB";}else if(q.o===0xc4){c=imm;tag="ANDB";}else if(q.o===0xca){a=imm;tag="ORAB";}else if(q.o===0x54){c=127;tag="LSRB";}else if(q.o===0x58){c=254;tag="ASLB";}}lo=Math.min(lo,a);hi=Math.max(hi,c);why.push(tag);}bDomains.set(z.pc,{pc:h(z.pc),reg:z.pg?"Y":"X",lo,hi,why:[...new Set(why)]});}
const abPassed=new Set();
const lookups=decoded.filter(z=>["call","jmp","bra","cond"].includes(z.type)&&z.dest>=0xfa9d&&z.dest<=0xface&&(z.pc<0xfa9d||z.pc>0xface));const originalIndexCount=idx.length;idx.push(...lookups.map(z=>({pc:h(z.pc),reg:"X",off:0,width:1,kind:"lookup-input",target:h(z.dest),local:[]})));
const provenance=idx.map(row=>{let p=parseInt(row.pc,16),pending=[[p,0,0,0]],visited=new Set(),bases=new Set(),origins=new Set(),reasons=new Set(),maxDepth=0;while(pending.length){let [q,delta,upper,depth]=pending.pop();maxDepth=Math.max(maxDepth,depth);if(depth>64||visited.size>=512||upper-delta>1024){reasons.add("budget");continue}let k=q+":"+delta+":"+upper;if(visited.has(k)){reasons.add("revisit");continue}visited.add(k);if(initialRoots.has(q))reasons.add("root");let ps=flowPred.get(q);if(!ps?.size){reasons.add("no predecessor");continue}for(let p0 of ps){const z=nodesByPC.get(p0);const pass=z.type==="call"&&z.next===q&&z.dest!==q&&contracts[row.reg].has(z.dest);if(pass){passed.add(row.pc+":"+h(p0));calleePass[row.reg]++;}const bd=bDomains.get(p0);if(bd&&z.next===q){abPassed.add(row.pc+":"+h(p0));pending.push([p0,delta+(bd.reg===row.reg?bd.lo:0),upper+(bd.reg===row.reg?bd.hi:0),depth+1]);continue;}const [k,v]=pass?["keep"]:effect(z,row.reg);if(k==="base"){for(let a=delta;a<=upper;a++)bases.add((v+a+row.off)&65535);origins.add(h(p0))}else if(k==="step")pending.push([p0,delta+v,upper+v,depth+1]);else if(k==="keep")pending.push([p0,delta,upper,depth+1]);else reasons.add(v)}}return {pc:row.pc,reg:row.reg,kind:row.kind,width:row.width,addresses:[...bases].sort((a,b)=>a-b).map(h),origins:[...origins].sort(),reasons:[...reasons].sort(),maxDepth,hit:[...bases].some(a=>risk(a,row.width)),closed:bases.size>0&&!reasons.size}});

const mergeChecks=[];for(const pc of [0x3e62,0x3465,0xf82a,0xf6ad,0xf779,0x6fcf]){const active=new Set(),done=new Set(),found=new Set(),reasons=new Set();let visits=0;function walk(q,depth){if(depth>64||++visits>512){reasons.add("budget");return;}if(active.has(q)){reasons.add("cycle");return;}if(done.has(q))return;if(initialRoots.has(q))reasons.add("root");const ps=flowPred.get(q);if(!ps?.size){reasons.add("no predecessor");return;}active.add(q);for(const p of ps){const z=nodesByPC.get(p);if(!z.pg&&z.o===0xce&&z.type==="next"&&z.next===q){found.add(rw(p+1));continue;}if(z.type==="call"||z.type==="icall"||z.type==="ijmp"){reasons.add("transfer");continue;}if(effect(z,"X")[0]!=="keep"){reasons.add("register change");continue;}walk(p,depth+1);}active.delete(q);done.add(q);}walk(pc,0);mergeChecks.push({pc:h(pc),bases:[...found].sort((a,b)=>a-b).map(h),reasons:[...reasons],visits,closed:found.size>0&&!reasons.size});}
 return {mergeChecks,lookupEdges:lookups,lookupRoots:[...initialRoots].filter(p=>p>=0xfa9d&&p<=0xface).map(h),originalIndexCount,bDomains:[...bDomains.values()],abPassed:[...abPassed],contracts:{X:[...contracts.X.values()],Y:[...contracts.Y.values()]},calleePass,passed:[...passed],provenance,idx,loads,diag,exactCcb5,removed,dataRoots,visited:[...all],extra,nodes:all.size,open:[...open].sort(),tableRows,incoming,direct,immediate,span,alias8041:alias};
}
const original=patch(bytes),neutral=rowOverlay(compactGuard(original),false),r=ownership(original,neutral,audit,manifest,pointers,seeds,true);const m=new Uint8Array(65536);m.set(neutral,0x1200);const h=p=>p.toString(16).padStart(4,"0"),word=p=>(m[p]<<8)|m[p+1],sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+h(p))};const rows=r.provenance.slice(r.originalIndexCount),finite=rows.filter(x=>x.closed),pending=rows.filter(x=>!x.closed),review=[];
const add=(pc,bases,basis)=>{let spans=bases.map(p=>({base:h(p),n:m[p],end:h(p+4*m[p]-2)}));if(spans.some(x=>!x.n||x.n>10||parseInt(x.base,16)<0xb800||parseInt(x.end,16)>=0xe229))throw Error("extent "+h(pc));review.push({pc:h(pc),bases:bases.map(h),spans,basis});};
for(let [site,call,helper,bytes] of [[0x7764,0x775f,0xffc7,"30 a6 06 ce c2 9c 39"],[0x7771,0x776c,0xfe16,"30 a6 05 ce c2 ab 39"],[0x7788,0x7783,0xffce,"30 a6 06 ce c2 dd 39"],[0x7795,0x7790,0xfe1d,"30 a6 05 ce c2 e8 39"],[0x7803,0x77fe,0xfe24,"30 a6 05 ce c5 10 39"]]){sig(call,"bd "+h(helper).match(/../g).join(" ")+" 01 01");sig(helper,bytes);add(site,[word(helper+4)],"prior C4 helper contract");}
sig(0xf759,"ce c9 f8 df f6 ce ca 03 8d 48");sig(0xf797,"ce c9 e2 df f6 ce c9 ed 8d 0a");sig(0xf7b9,"bd f6 2e 17 8b 80 bd fa 9d de f6 97 f6 dc f4 bd f6 2e 17 8b 80 bd fa 9d");sig(0xf62e,"05 25 06 4d 27 09 c6 7f 39 81 ff 27 01 5f 0d 56 39");add(0xf7bf,[0xca03,0xc9ed],"prior F62E preserves X");add(0xf7ce,[0xc9f8,0xc9e2],"prior Temp2 lifetime conditional");
sig(0xa703,"ce ca ea 13 ee 20 03 ce cb 08 8d 2d");sig(0xa711,"ce ca fd 13 ee 20 03 ce cb 1b 8d 1f");add(0xa745,[0xcaea,0xcb08,0xcafd,0xcb1b],"prior BSR input set");
sig(0x7822,"ce be ba bd b5 70");sig(0xb570,"36 37 bd ff 2e 1a 83 00 e0 23 5a 1a 83 00 ff 22 54 33 32 bd fa 9d");sig(0xb5d5,"33 32 7e dc 8d");sig(0xff2e,"3c 30 e6 0b 20 04 3c 30 e6 0a b6 04 66 84 21 81 01 26 03 4f 38 39");add(0xb583,[0xbeba],"prior balanced helper");add(0xdc8d,[0xbeba],"prior alternate tail");
sig(0x8956,"ce bb be bd dd 76");sig(0xa956,"ce bb d4 bd dd 76");sig(0xad01,"ce bb c9 bd dd 76");sig(0xdd76,"36 37 13 58 e0 02 20 27 fc 04 64 4d 27 21");sig(0xdda5,"33 32 7e fa 9d");add(0xdda7,[0xbbbe,0xbbc9,0xbbd4],"prior early tail input");
sig(0x76f5,"bd ff c0 01 01");if(m[0xffc0]!==0x30||m[0xffc1]!==0xa6||m[0xffc3]!==0xce||m[0xffc6]!==0x39)throw Error("coldload helper");sig(0x76fa,"12 65 80 03 ce cf 37");add(0x7701,[word(0xffc4),0xcf37],"coldload helper constant plus stock branch");
const d=audit(m);for(let [start,stop] of [[0xe3c3,0xe435],[0xe477,0xe4f7]]){const seen=new Set(),found=new Map();function walk(p,x){if(p<start||p>=stop)return;let k=p+":"+x;if(seen.has(k))return;seen.add(k);let z=d(p);if(!z.pg&&z.o===0xce)x=word(p+1);if(z.type==="call"){if(z.dest!==0xfa9d||x===null)throw Error("F call contract");if(!found.has(p))found.set(p,new Set());found.get(p).add(x);walk(z.next,null)}else if(z.type==="cond"){walk(z.dest,x);walk(z.next,x)}else if(z.type==="bra"||z.type==="jmp")walk(z.dest,x);else if(z.type==="next")walk(z.next,x)}walk(start,null);for(let [p,values] of found)if(p===0xe422||p===0xe4e4)add(p,[...values],"prior mode F local trace");}
for(const x of r.mergeChecks)if(x.closed)add(parseInt(x.pc,16),x.bases.map(y=>parseInt(y,16)),"all predecessor paths, branch merge not cycle");const remain=pending.filter(x=>!review.some(y=>y.pc===x.pc));const distinct=[...new Set([...finite.flatMap(x=>x.addresses),...review.flatMap(x=>x.bases)])];const tables=distinct.map(x=>{let p=parseInt(x,16),n=m[p],end=p+4*n-2,axis=Array.from({length:n},(_,i)=>m[p+1+4*i]);return{p:x,n,end:h(end),axis,strict:axis.every((v,i)=>!i||v>axis[i-1]),overlap:[[0xdf3d,0xdf47],[0xfe38,0xfe3f],[0xff1c,0xff2d]].some(([a,b])=>p<=b&&end>=a)}});const result={mergeChecks:r.mergeChecks,finite:finite.length,pending:pending.length,review,remain,tables,helperCold:[...m.slice(0xffc0,0xffc7)]};console.log(JSON.stringify(result,null,2));if(result.finite!==173||result.pending!==20||review.length!==20||remain.length!==0||tables.some(x=>x.overlap))process.exitCode=2;
