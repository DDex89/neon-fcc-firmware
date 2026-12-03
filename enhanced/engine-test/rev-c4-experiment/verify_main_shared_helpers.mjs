// Shared bounded helper timing; ADC CCF healthy-clock scenario only; no whole-program WCET.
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
for(const path of process.argv.slice(2)){let b=readFileSync(path);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(qualify(m,audit(m)),null,2));}
