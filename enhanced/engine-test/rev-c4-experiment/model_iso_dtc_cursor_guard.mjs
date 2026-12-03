// Source-level DTC pagination model. Not a binary interpreter.
import {readFileSync} from 'node:fs';
function verify(cal){
 const check=(v,m)=>{if(!v)throw Error(m)};
 const lines=cal.split("ToggleBits:")[1].split("dcb.b")[0];
 const masks=[...lines.matchAll(/\$([0-9A-F]{2})/gi)].map(x=>parseInt(x[1],16)).slice(0,40);
 check(masks.length===40,"mask length");
 const active=[];for(let g=0;g<10;g++)for(let j=0;j<16;j++){let o=g*2+(j<8?1:0);if((masks[o]&masks[o+20])&(1<<(j&7)))active.push(16*g+j)}
 check(active.length===46,"mask domain");
 const mk=indices=>{let b=new Uint8Array(20);for(let j of indices)b[(j>>4)*2+((j&15)<8?1:0)]|=1<<(j&7);return b};
 const empty=mk([]),dense=mk(active),noise=new Uint8Array(20).fill(255);
 // Source-level group/bit traversal, not opcode emulator.
 function page(bits,count,cursor,rem,guard){
  let continued=rem!==0,quota=Math.min(3,continued?rem:count),left=(continued?rem:count)-quota, group=continued?cursor>>4:0, bit=continued?(cursor&15)+1:0,readOutside=0,found=[],exhausted=false,reads=0;
  if(guard&&((continued&&group>=10)||!quota))return {found,left:0,cursor,reads,readOutside,exhausted:true};
  if(group>=10){readOutside++;return {found,left,cursor,reads,readOutside,exhausted:true};}
  for(;group<10;group++,bit=0){
   // Continuation reads current group even when the prior bit is 15.
   reads++;
   for(;bit<16;bit++){
    let off=group*2+(bit<8?1:0),mask=1<<(bit&7);
    if(bits[off]&masks[off]&masks[20+off]&mask){
     found.push(group*16+bit);
     if(found.length===quota)return {found,left,cursor:group*16+bit,reads,readOutside,exhausted};
    }
   }
  }
  exhausted=true;return {found,left:guard?0:left,cursor:160+(quota-found.length),reads,readOutside,exhausted};
 }
 let cases=0,badOld=0,badNew=0,oldPending=0,newPending=0,oracleFail=0,maxGroups=0;
 for(let cur=0;cur<256;cur++)for(let rem=1;rem<256;rem++)for(let bits of [empty,dense,noise]){
  let o=page(bits,0,cur,rem,false),n=page(bits,0,cur,rem,true);
  cases++;badOld+=!!o.readOutside;badNew+=!!n.readOutside;oldPending+=o.exhausted&&o.left>0;newPending+=n.exhausted&&n.left>0;
  let exp=cur>=160?[]:active.filter(j=>j>cur&&(bits[(j>>4)*2+((j&15)<8?1:0)]&(1<<(j&7)))).slice(0,Math.min(rem,3));
  if(n.found.join()!=exp.join())oracleFail++;
  maxGroups=Math.max(maxGroups,n.reads);
 }
 let stable=0,pages=0,stableFail=0,maxPages=0;
 function stableRun(indices){let b=mk(indices),count=indices.length,cur=0,rem=0,all=[],p=0;do{let n=page(b,count,cur,rem,true);all.push(...n.found);cur=n.cursor;rem=n.left;p++;if(p>16)throw Error("page bound");}while(rem);stable++;pages+=p;maxPages=Math.max(maxPages,p);if(all.join()!=indices.join())stableFail++}
 for(let i=0;i<active.length;i++){stableRun([active[i]]);for(let j=i+1;j<active.length;j++){stableRun([active[i],active[j]]);for(let k=j+1;k<active.length;k++)stableRun([active[i],active[j],active[k]])}}
 stableRun(active);
 let seed=1234567;for(let i=0;i<4096;i++){let a=active.filter(()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>31});stableRun(a)}
 let staleCases=0,staleFail=0,oldThirdOutside=0;
 for(let count=7;count<=46;count++){let a=page(mk(active.slice(0,count)),count,0,0,true),b=page(empty,0,a.cursor,a.left,true);let old=page(empty,0,a.cursor,a.left,false);let third=page(empty,0,old.cursor,old.left,false);staleCases++;if(b.left||b.readOutside)staleFail++;if(third.readOutside)oldThirdOutside++}
 check(!oracleFail&&!stableFail&&!staleFail&&!badNew&&!newPending,"regression");
 return {active:active.length,cases,badOld,badNew,oldPending,newPending,oracleFail,maxGroups,stable,pages,stableFail,maxPages,staleCases,staleFail,oldThirdOutside,zeroCountGuard:page(dense,0,0,0,true)};
}
console.log(JSON.stringify(verify(readFileSync(process.argv[2] || 'src/cal/5007033.asm','utf8')),null,2));
