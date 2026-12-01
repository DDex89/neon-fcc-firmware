// AIS candidate qualification, exact C3 prefix and start transition predicate.
// node verify_ais_start_qualified.mjs <C3.bin> [candidate-C4.bin]
// With optional actual candidate image, verify its selected instruction spans.
import {readFileSync} from 'node:fs';
function qualify(old,fixed){
 const C=1,V=2,Z=4,N=8,I=16,check=(v,msg)=>{if(!v)throw Error(msg)},hex=(m,a,z)=>[...m.slice(a,z)].map(v=>v.toString(16).padStart(2,"0")).join(" ");
 check(hex(old,0xb14a,0xb173)==="96 b0 27 22 13 71 20 17 13 68 20 13 4f f6 c8 3c d3 78 24 03 cc ff ff 18 8f 4f 18 9c 7a 24 03 96 b0 4a 97 b0 20 03 14 71 20","old prefix");
 check(hex(old,0x83af,0x83e4)==="d6 5d 26 2b d6 5e f1 bd 72 24 1f 13 71 80 23 15 71 a0 4f 5f dd b1 b6 c5 82 97 b0 14 76 08 96 30 b0 bc 0c 24 01 4f 97 30 20 08 f1 bd 73 25 03 14 71 90 7e 7f 35","gate bytes");
 check(hex(fixed,0x6e3d,0x6e55)==="0f 96 b0 26 03 7e b1 70 7e b1 4e 97 b0 0e 7e b1 73 14 71 20 0e 7e b1 73","candidate bytes");
 function run(m,input,placement=-1,end=false){
  let {timer,flag,flag68,rpm,target,cc=0,overflow=0,period=95,adapt=3}=input;
  let A=0x57,B=0x23,Y=0x4567,X=0x1234,SP=0x4ff,pc=0xb14a,trace=[],pending=false,delivered=0,cycles=0,masked=0,maxMasked=0,reloaded=0;
  let state={0xb0:timer,0x71:flag,0x68:flag68,0x78:target>>8,0x79:target&255,0x7a:rpm>>8,0x7b:rpm&255,0xb1:7,0xb2:22,0x76:0x40,0x30:adapt,0x5d:overflow,0x5e:period};
  const d=()=>A*256+B,sd=x=>{A=x>>8&255;B=x&255},get=()=>m[pc++],word=()=>get()*256+get(),rd=a=>state[a]??m[a],rw=a=>rd(a)*256+rd(a+1),set=(bit,v)=>{cc=v?cc|bit:cc&~bit},nz=(v,bits=8)=>{cc&=~(N|Z|V);set(Z,v===0);set(N,v&(1<<(bits-1)))},alu=(a,b,bits,sub)=>{let mask=(1<<bits)-1,sign=1<<(bits-1),q=sub?a-b:a+b,v=q&mask;nz(v,bits);set(C,sub?q<0:q>mask);set(V,sub?(a^b)&(a^v)&sign:~(a^b)&(a^v)&sign);return v},br=yes=>{let o=get();if(yes)pc+=o<128?o:o-256};
  function irq(){check(!(cc&I),"masked IRQ");let s=[A,B,X,Y,SP,cc,pc];cc|=I;SP-=9;pc=0x83af;let before=state[0xb0];for(let j=0;pc!==0x83e1;j++){check(j<35,"IRQ budget");if(pc===0x83c8)reloaded++;step()}check(SP===s[4]-9,"IRQ frame");[A,B,X,Y,SP,cc,pc]=s;delivered++}
  function step(){let p=pc,op=get();switch(op){
   case 0x96:A=rd(get());nz(A);return 3;case 0xd6:B=rd(get());nz(B);return 3;
   case 0x97:state[get()]=A;nz(A);return 3;case 0x14:{let q=get();state[q]=rd(q)|get();nz(state[q]);return 6}case 0x15:{let q=get();state[q]=rd(q)&~get();nz(state[q]);return 6}
   case 0x13:{let q=get(),v=get();br((rd(q)&v)===0);return 6}case 0x27:br(cc&Z);return 3;case 0x26:br(!(cc&Z));return 3;case 0x24:br(!(cc&C));return 3;case 0x25:br(cc&C);return 3;case 0x20:br(true);return 3;
   case 0x4f:A=0;nz(A);set(C,false);return 2;case 0x5f:B=0;nz(B);set(C,false);return 2;case 0x4a:{let a=A;A=(A-1)&255;nz(A);set(V,a===128);return 2}
   case 0xb6:A=rd(word());nz(A);return 4;case 0xf6:B=rd(word());nz(B);return 4;case 0xf1:alu(B,rd(word()),8,true);return 4;case 0xb0:A=alu(A,rd(word()),8,true);return 4;
   case 0xd3:sd(alu(d(),rw(get()),16,false));return 5;case 0xcc:sd(word());nz(d(),16);return 3;case 0xdd:{let q=get();state[q]=A;state[q+1]=B;nz(d(),16);return 4}
   case 0x18:{let sub=get();if(sub===0x8f){let t=d();sd(Y);Y=t;return 4}if(sub===0x9c){alu(Y,rw(get()),16,true);return 6}throw Error("prefix")}
   case 0x7e:pc=word();return 3;case 0x0f:cc|=I;return 2;case 0x0e:cc&=~I;return 2;case 1:return 2;default:throw Error("opcode "+p.toString(16)+" "+op.toString(16))}}
  check(!(cc&I),"normal main entry");
  for(let j=0;pc!==0xb173;j++){check(j<60,"main budget");trace.push({pc,masked:!!(cc&I)});if(j===placement){if(cc&I)pending=true;else irq()}let was=cc&I,n=step();cycles+=n;if(was||cc&I){masked+=n;maxMasked=Math.max(maxMasked,masked)}if(!(cc&I)){masked=0;if(pending){irq();pending=false}}}
  if(end)irq();check(!(cc&I)&&SP===0x4ff,"exit ABI");
  return {tuple:[state[0xb0],state[0x71],state[0xb1],state[0xb2],state[0x76],state[0x30]],regs:[A,B,X,Y,SP,cc],trace,cycles,maxMasked,delivered,reloaded};
 }
 const same=(a,b)=>a.join(",")===b.join(","),stat={stable:0,fullCCR:0,oldPlacements:0,newPlacements:0,oldNonserial:0,newNonserial:0,oldReloads:0,newReloads:0,maxMasked:0,maxExtra:0,gateFixtures:0,gateReloadFixtures:0},examples=[];
 function stable(input,full=false){let a=run(old,input),b=run(fixed,input);check(same(a.tuple,b.tuple)&&same(a.regs,b.regs),"ABI "+JSON.stringify(input));stat.stable++;if(full)stat.fullCCR++;stat.maxMasked=Math.max(stat.maxMasked,b.maxMasked);stat.maxExtra=Math.max(stat.maxExtra,b.cycles-a.cycles);}
 for(let timer=0;timer<256;timer++)for(let flag of [0x92,0xb2,0x12,0x32])for(let flag68 of [0,32])for(let rpm of [0,2000,65535])for(let target of [0,1600,65535])stable({timer,flag,flag68,rpm,target,cc:(timer&0xe7)});
 for(let timer of [0,1,68,128,255])for(let flag of [0x92,0xb2,0x12,0x32])for(let flag68 of [0,32])for(let rpm of [0,2000,65535])for(let target of [0,1600,65535])for(let cc=0;cc<256;cc++)if(!(cc&I))stable({timer,flag,flag68,rpm,target,cc},true);
 for(let timer of [0,1,2,67,68,69,127,128,255])for(let flag of [0x92,0xb2,0x12,0x32])for(let flag68 of [0,32])for(let rpm of [0,2000,65535])for(let target of [0,1600,65535])for(let [overflow,period] of [[0,0],[0,95],[0,96],[0,153],[0,154],[1,95]]){
  let input={timer,flag,flag68,rpm,target,overflow,period,cc:0xa1,adapt:3};let a=run(old,input),b=run(fixed,input),before=run(old,input,0),after=run(old,input,-1,true);stat.gateFixtures++;if(!overflow&&period<96&&(flag&128))stat.gateReloadFixtures++;check(before.reloaded===Number(!overflow&&period<96&&!!(flag&128)),"reload gate");
  for(let [k,img] of [old,fixed].entries())for(let j=0;j<(k?b:a).trace.length;j++){let z=run(img,input,j);check(z.delivered===1,"IRQ delivery");stat[k?"newPlacements":"oldPlacements"]++;stat[k?"newReloads":"oldReloads"]+=z.reloaded;let wrong=!same(z.tuple,before.tuple)&&!same(z.tuple,after.tuple);if(wrong){stat[k?"newNonserial":"oldNonserial"]++;if(!k&&examples.length<3)examples.push({input,at:a.trace[j].pc.toString(16),actual:z.tuple,serial:[before.tuple,after.tuple]})}}
 }
 check(stat.newNonserial===0,"candidate fails serialization");
 return {stat,examples,scope:"Exact selected main prefix and complete start-transition decision suffix from $83AF to $83E1, all initial CCR bits in representative fixtures, IRQ frame abstract restoration. Phase dispatch, ISR preamble/epilogue, hardware pending/latency and indirect control flow not proved."};
}
function load(p){let b=readFileSync(p);if(b.length!==60928)throw Error('ROM size');let m=new Uint8Array(65536);m.set(b,0x1200);return m;}
let old=load(process.argv[2]),fixed=process.argv[3]?load(process.argv[3]):old.slice();if(!process.argv[3]){fixed.set([0x7e,0x6e,0x3d,1],0xb14a);fixed.set([0x7e,0x6e,0x48,1,0x7e,0x6e,0x4e],0xb16c);fixed.set([0x0f,0x96,0xb0,0x26,3,0x7e,0xb1,0x70,0x7e,0xb1,0x4e,0x97,0xb0,0x0e,0x7e,0xb1,0x73,0x14,0x71,0x20,0x0e,0x7e,0xb1,0x73],0x6e3d);}console.log(JSON.stringify(qualify(old,fixed),null,2));
