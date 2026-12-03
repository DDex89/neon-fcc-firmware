// Conditional selected-opcode DTC timing with byte-equivalence classes and group DP.
import {readFileSync} from 'node:fs';
function audit(m){
 const check=(v,s)=>{if(!v)throw Error(s)},w=p=>m[p]*256+m[p+1],sx=x=>x<128?x:x-256,hex=x=>x.toString(16).padStart(4,"0");
 const masks=[...m.slice(0xd9e3,0xda0b)];check(masks.length===40,"masks");
 let enabled=[];for(let g=0;g<10;g++)for(let j=0;j<16;j++){let off=2*g+(j<8?1:0),bit=1<<(j&7);if(masks[off]&masks[20+off]&bit)enabled.push({idx:g*16+j,off,bit,code:w(0xd4e3+(g*16+j)*8+6)})}
 check(enabled.length===46&&enabled.every(x=>x.code!==0),"mask domain");
 function page(ram,entry=0x1f62,g=0,segment=false){
 let p=entry,A=3,B=0,X=entry===0x1fea?0x135+2*g:0,Y=entry===0x1fea?0xd9e3+2*g:0,Z=false,C=false,stack=[],t=0,peak=0,scan=0,groups=0,emit=0,maxTable=0,readsOutside=0;
 const rd=q=>q>=0x1200?m[q]:(ram[q]??0),rw=q=>rd(q)*256+rd(q+1),wr=(q,v)=>{check(q<0x1200,"ROM write");ram[q]=v&255},sw=(q,v)=>{wr(q,v>>8);wr(q+1,v)},nz=(v,mask=255)=>Z=(v&mask)===0,cmp=(a,b,mask=255)=>{C=a<b;nz(a-b,mask)},byte=()=>m[p++],word=()=>byte()*256+byte(),d=()=>A*256+B,setD=v=>{A=v>>8&255;B=v&255;nz(v,65535)},push=v=>{stack.push(v&255);peak=Math.max(peak,stack.length)},pop=()=>{check(stack.length,"underflow");return stack.pop()};
 for(let step=0;step<5000;step++){
  if(segment&&p===0x1fea&&step>0){check(stack.length===0,'boundary stack');return {cycles:t,nextGroup:(X-0x135)/2,quota:rd(0x499)&15,peak};} let pc=p,o=byte(),dt=0,v,q,k,pg=0;if(o===0x18){pg=1;o=byte()}
  if(pc===0x2006)scan++;if(pc===0x2014)groups++;if(pc===0x2029){emit++;maxTable=Math.max(maxTable,(rd(0x499)&240)+B)}
  if(o===0xa6&&!pg&&X>=0x149&&X<0x160)readsOutside++;
  switch(o){
   case 0x8a:A|=byte();nz(A);dt=2;break;
   case 0x84:A&=byte();nz(A);dt=2;break;
   case 0xc4:B&=byte();nz(B);dt=2;break;
   case 0x8b:A=(A+byte())&255;nz(A);dt=2;break;
   case 0xc0:v=byte();C=B<v;B=B-v&255;nz(B);dt=2;break;
   case 0x81:cmp(A,byte());dt=2;break;
   case 0xc1:cmp(B,byte());dt=2;break;
   case 0x8c:cmp(pg?Y:X,word(),65535);dt=4+pg;break;
   case 0xc6:B=byte();nz(B);dt=2;break;
   case 0xcc:setD(word());dt=3;break;
   case 0xce:v=word();if(pg)Y=v;else X=v;nz(v,65535);dt=3+pg;break;
   case 0xb6:A=rd(word());nz(A);dt=4;break;
   case 0xf6:B=rd(word());nz(B);dt=4;break;
   case 0xb7:wr(word(),A);nz(A);dt=4;break;
   case 0xf7:wr(word(),B);nz(B);dt=4;break;
   case 0xfd:sw(word(),d());nz(d(),65535);dt=5;break;
   case 0x7f:wr(word(),0);Z=true;C=false;dt=6;break;
   case 0xa6:A=rd((pg?Y:X)+byte());nz(A);dt=4+pg;break;
   case 0xa4:A&=rd((pg?Y:X)+byte());nz(A);dt=4+pg;break;
   case 0xec:setD(rw((pg?Y:X)+byte()));dt=5+pg;break;
   case 0xed:sw((pg?Y:X)+byte(),d());nz(d(),65535);dt=5+pg;break;
   case 0xc3:v=d()+word();C=v>65535;setD(v);dt=4;break;
   case 0x3a:if(pg)Y=(Y+B)&65535;else X=(X+B)&65535;dt=3+pg;break;
   case 0x08:if(pg){Y=Y+1&65535;Z=Y===0}else{X=X+1&65535;Z=X===0}dt=3+pg;break;
   case 0x4d:nz(A);dt=2;break;
   case 0x16:B=A;nz(B);dt=2;break;
   case 0x1b:v=A+B;C=v>255;A=v&255;nz(A);dt=2;break;
   case 0x44:C=!!(A&1);A>>>=1;nz(A);dt=2;break;
   case 0x5a:B=B-1&255;nz(B);dt=2;break;
   case 0x4a:A=A-1&255;nz(A);dt=2;break;
   case 0x5c:B=B+1&255;nz(B);dt=2;break;
   case 0x3d:v=A*B;C=!!(v&128);A=v>>8;B=v&255;dt=10;break;
   case 0x36:push(A);dt=3;break;
   case 0x37:push(B);dt=3;break;
   case 0x32:A=pop();dt=4;break;
   case 0x33:B=pop();dt=4;break;
   case 0x3c:v=pg?Y:X;push(v);push(v>>8);dt=4+pg;break;
   case 0x38:v=pop()*256+pop();if(pg)Y=v;else X=v;dt=5+pg;break;
   case 0x8f:v=pg?Y:X;if(pg)Y=d();else X=d();A=v>>8;B=v&255;dt=3+pg;break;
   case 0x20:case 0x27:case 0x26:case 0x23:case 0x22:case 0x24:case 0x25:k=sx(byte());if(o===0x20||o===0x27&&Z||o===0x26&&!Z||o===0x23&&(C||Z)||o===0x22&&!C&&!Z||o===0x24&&!C||o===0x25&&C)p+=k;dt=3;break;
   case 0x7e:q=word();if(q!==0x1f17){p=q;dt=3;break;}check(q===0x1f17&&X===0x498&&!stack.length,"exit");return {cycles:t+3,peak,scan,groups,emit,maxTable,readsOutside,out:[rw(0x492),rw(0x494),rw(0x496)].filter(Boolean),cursor:rd(0x499),remaining:rd(0x49a)};
   default:throw Error("opcode "+hex(pc)+" "+hex(o));
  }t+=dt;check((p>=0x1f62&&p<0x20a7)||(p>=0x8a04&&p<0x8a25),"range "+hex(p))
 }throw Error("steps")
 }
 
return {page,enabled};}


function bound(m,a){
 const check=(v,s)=>{if(!v)throw Error(s)};
 const masks=Array.from({length:20},(_,i)=>m[0xd9e3+i]&m[0xd9f7+i]);
 const variants=mask=>{let a=[];for(let s=mask;;s=(s-1)&mask){a.push(s);if(s===0)break}if(mask!==255)a.push((~mask&255)&-(~mask&255));return a};
 const groups=Array.from({length:10},(_,g)=>variants(masks[2*g]).flatMap(h=>variants(masks[2*g+1]).map(l=>[h,l])));
 let calls=0,cache=new Map();
 function join(z,g,h,l,initial){let tail=z.nextGroup===undefined?{cycles:0,bytes:[]}:seg(z.nextGroup,z.quota,initial);return {cycles:z.cycles+tail.cycles,bytes:[[g,h,l],...tail.bytes]}}
 function seg(g,q,initial){check(g>=0&&g<10&&q>=1&&q<=initial,"group state");const key=[g,q,initial].join(",");if(cache.has(key))return cache.get(key);let best={cycles:-1};
 for(let [h,l] of groups[g]){let ram={0x499:g*16+q,0x49a:1};ram[0x135+2*g]=h;ram[0x136+2*g]=l;for(let j=3-initial;j<3-q;j++)ram[0x493+2*j]=1;
 let z=a.page(ram,0x1fea,g,true);calls++;let w=join(z,g,h,l,initial);if(w.cycles>best.cycles)best=w;}
 cache.set(key,best);return best}
 let bestFirst={cycles:-1},bestCont={cycles:-1},byFirst={},byCont={};let replays=0;
 function replay(best,ram){for(let [g,h,l] of best.bytes){ram[0x135+2*g]=h;ram[0x136+2*g]=l}let z=a.page(ram);check(z.cycles===best.cycles,"replay "+JSON.stringify({best,actual:z.cycles}));replays++;return z}
 for(let count of [1,2,3,4]){let q=Math.min(3,count),z=a.page({0x10d:count,0x49a:0},0x1f62,0,true);calls++;let tail=seg(0,q,q);let w={cycles:z.cycles+tail.cycles,bytes:tail.bytes,count};byFirst[count]=w.cycles;replay(w,{0x10d:count,0x49a:0});if(w.cycles>bestFirst.cycles)bestFirst=w}
 for(let rem of [1,2,3,4]){let q=Math.min(3,rem),best={cycles:-1};
 for(let cur=0;cur<160;cur++){let g=cur>>4;for(let [h,l] of groups[g]){let ram={0x499:cur,0x49a:rem};ram[0x135+2*g]=h;ram[0x136+2*g]=l;let z=a.page(ram,0x1f62,g,true);calls++;let w={...join(z,g,h,l,q),cur,rem};if(w.cycles>best.cycles)best=w;}}
 byCont[rem]=best.cycles;replay(best,{0x499:best.cur,0x49a:rem});if(best.cycles>bestCont.cycles)bestCont=best}
 return {calls,states:cache.size,replays,groupVariants:groups.map(x=>x.length),byFirst,byCont,bestFirst,bestCont,firstTrace:replay(bestFirst,{0x10d:bestFirst.count,0x49a:0}),contTrace:replay(bestCont,{0x499:bestCont.cur,0x49a:bestCont.rem}),zero:a.page({0x10d:0,0x49a:0}).cycles,invalid:a.page({0x499:255,0x49a:255}).cycles}
}
for(const path of process.argv.slice(2)){const b=readFileSync(path);if(b.length!==60928)throw Error('size');const m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(bound(m,audit(m)),null,2));}
