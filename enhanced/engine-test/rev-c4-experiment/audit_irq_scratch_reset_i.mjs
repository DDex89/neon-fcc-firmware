// Selected interrupt direct-write inventory and reset I-state graph. Not whole-program alias analysis.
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
 function visit(root){let work=[root],seen=new Set(),open=[],direct=[],indexed=[],masks=[],cop=[],rti=[];while(work.length){let p=work.pop();if(seen.has(p))continue;seen.add(p);if(!inCode(p)||p===0x9280||p===0x92bd){open.push([h(p),"outside-or-reset"]);continue;}let a;try{a=d(p)}catch(e){open.push([h(p),String(e)]);continue;}let o=a.o,b=p+1+!!a.pg,mode=(o>>4)&3,lo=o&15,adr=null,width=1,write=false;
 if(!a.pg&&[0x14,0x15].includes(o)){adr=m[b];write=true;}
 if((o>=0x60&&o<0x80)&&[0,3,4,6,7,8,9,10,12,15].includes(lo)){write=true;if(o>=0x70)adr=word(b);}
 if([0x1c,0x1d].includes(o))write=true;
 if(o>=0x80&&(lo===7||lo===15||o>=0xc0&&lo===13&&mode!==0)){write=mode!==0;width=lo===7?1:2;if(mode===1)adr=m[b];if(mode===3)adr=word(b);}
 if(write){let row={pc:h(p),bytes:[...m.slice(p,a.next)].map(v=>v.toString(16).padStart(2,"0")).join(" "),address:adr===null?null:h(adr),width};if(adr===null)indexed.push(row);else if([0x5b,0xf4,0xf5,0xf6,0xf7,0xf8].some(x=>x>=adr&&x<adr+width))direct.push(row);if(adr===0x103a)cop.push(row);}
 if(!a.pg&&[0x06,0x0e,0x0f].includes(o))masks.push([h(p),h(o)]);
 if(a.type==="call")work.push(a.dest,a.next);
 else if(a.type==="cond")work.push(a.dest,a.next);
 else if(a.type==="bra"||a.type==="jmp")work.push(a.dest);
 else if(p===0x7ac4)work.push(...phase,a.next);
 else if(a.type==="icall"||a.type==="ijmp"){open.push([h(p),a.type]);if(a.type==="icall")work.push(a.next);}
 else if(a.type==="rti")rti.push(h(p));
 else if(a.type==="next")work.push(a.next);
 }return {root:h(root),nodes:seen.size,direct,indexedCount:indexed.length,masks,cop,rti,open};}
 // Call-return-sensitive I-state trace, conditional paths treated as independent;
 // reset stops at setup pacing. Any unsupported transfer is reported, not assumed.
 function resetI(){let work=[[0x8deb,1,[]]],seen=new Set(),open=new Set(),end=new Set(),changes=new Set();while(work.length){let [p,i,stack]=work.pop(),k=p+":"+i+":"+stack.join(",");if(seen.has(k))continue;seen.add(k);if(seen.size>60000||stack.length>14){open.add("limit:"+h(p));continue;}if(p===0x92bd){end.add(i);continue;}if(!inCode(p)){open.add("outside:"+h(p));continue;}let a;try{a=d(p)}catch(e){open.add("decode:"+h(p));continue;}if(!a.pg&&[0x0e,0x0f,0x06].includes(a.o)){changes.add(h(p)+":"+h(a.o));if(a.o===6){open.add("TAP:"+h(p));continue;}i=+(a.o===15);}
 if(a.type==="call")work.push([a.dest,i,[...stack,a.next]]);
 else if(a.type==="cond")work.push([a.dest,i,stack],[a.next,i,stack]);
 else if(a.type==="bra"||a.type==="jmp")work.push([a.dest,i,stack]);
 else if(a.type==="rts"){if(stack.length)work.push([stack.at(-1),i,stack.slice(0,-1)]);else open.add("return:"+h(p));}
 else if(a.type==="next")work.push([a.next,i,stack]);else open.add(a.type+":"+h(p));
 }return {states:seen.size,end:[...end],changes:[...changes],open:[...open]};}
 return {phase:phase.map(h),irq:[0xffda,0xffdc,0xffde,0xffe0,0xffe2,0xffe4,0xffe8,0xffea,0xffec,0xffee].map(v=>({vector:h(v),...visit(word(v))})),phaseSeparate:phase.map(visit),reset:resetI()};
}
for(const path of process.argv.slice(2)){let b=readFileSync(path);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(inventory(m,audit(m)),null,2));}
