// Selected scheduler opcode execution; subloop calls treated as returning, no interrupts.
import {readFileSync} from 'node:fs';
function verify(m){
 const assert=(v,s)=>{if(!v)throw Error(s)};
 const roots=[0x93a1,0x93b1,0x93c1,0x93e4,0x93f1,0x93f8,0x9429,0x9439];
 const word=p=>m[p]*256+m[p+1];
 for(let i=0;i<8;i++)assert(word(0x92c9+2*i)===roots[i],"table");
 function dispatch(req){
  let pc=0x9282,A=0,B=0,X=0,C=false,Z=false,t=0,stack=[],selected=-1;const byte=()=>m[pc++],w=()=>byte()*256+byte(),br=v=>{let n=byte();if(v)pc+=n<128?n:n-256;};
  for(let steps=0;steps<100;steps++){if(pc===0x92a1){assert(!stack.length,"stack");return {req,selected,t};}let o=byte(),v;
   switch(o){
   case 0xcc:v=w();A=v>>8;B=v&255;t+=3;break;
   case 0x0d:C=true;t+=2;break;
   case 0x5c:B=(B+1)&255;Z=!B;t+=2;break;
   case 0x49:v=A*2+Number(C);C=v>255;A=v&255;Z=!A;t+=2;break;
   case 0x25:br(C);t+=3;break;
   case 0x36:stack.push(A);t+=3;break;
   case 0xb4:assert(w()===0x150,"and");A&=req;Z=!A;t+=4;break;
   case 0x32:A=stack.pop();t+=4;break;
   case 0x27:br(Z);t+=3;break;
   case 0xb8:assert(w()===0x150,"xor");A^=req;Z=!A;t+=4;break;
   case 0xb7:assert(w()===0x150,"store");req=A;t+=4;break;
   case 0x4f:A=0;C=false;Z=true;t+=2;break;
   case 0x05:v=(A*256+B)*2;A=v>>8&255;B=v&255;t+=3;break;
   case 0xc3:v=A*256+B+w();A=v>>8&255;B=v&255;t+=4;break;
   case 0x8f:v=X;X=A*256+B;A=v>>8;B=v&255;t+=3;break;
   case 0xee:X=word(X+byte());t+=5;break;
   case 0xad:assert(byte()===0,"jsr index");selected=roots.indexOf(X);assert(selected>=0,"dispatch");t+=6;break;
   default:throw Error("opcode "+o.toString(16));
   }
  }throw Error("steps");
 }
 let offsets={};for(let req=0;req<256;req++){let x=dispatch(req),sel=req?Math.log2(req&-req):-1;assert(x.selected===sel&&x.req===(req?req&(req-1):0),"oracle");offsets[sel]=x.t;}
 let count=0,req=0,run=Array(8).fill(0),last=Array(8).fill(null),maxGap=Array(8).fill(0),gen=Array(8).fill(0),coalesced=Array(8).fill(0),wait=Array(8).fill(0),pendingSince=Array(8).fill(null),empty=0;
 for(let i=1;i<=4096;i++){let next=(count+1)&255,raised=(count^next)&next;count=next;for(let b=0;b<8;b++)if(raised&(1<<b)){gen[b]++;if(req&(1<<b))coalesced[b]++;else pendingSince[b]=i;}req|=raised;let z=dispatch(req);req=z.req;if(z.selected<0){empty++;continue;}let b=z.selected;run[b]++;if(last[b]!==null)maxGap[b]=Math.max(maxGap[b],i-last[b]);last[b]=i;wait[b]=Math.max(wait[b],i-pendingSince[b]);pendingSince[b]=null;}
 return {dispatchCases:256,offsets,passes:4096,run,gen,coalesced,maxGap,wait,empty,pending:req};
}
for(const path of process.argv.slice(2)){let b=readFileSync(path);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(verify(m),null,2));}
