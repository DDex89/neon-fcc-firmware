import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
export function execute(fixture,input,writeRegister=null){
 const lines=fixture.instructions, labels=new Map(lines.flatMap((l,i)=>l.endsWith(":")?[[l.slice(0,-1),i]]:[]));
 const key=s=>s.replace(/^[<>]/,"");
 const m=Object.fromEntries(Object.entries(input).map(([k,v])=>[key(k),v]));
 let a=0,b=0,y=0,c=false,z=false,pc=0,steps=0,dispatch=null,width=null;
 const reads=new Set(),writes=new Set();
 const val=s=>{if(s.startsWith("#$"))return parseInt(s.slice(2),16);let k=key(s);if(!(k in m))throw Error("uninitialized read "+k);reads.add(k);return m[k];};
 const store=(s,v,bits=8)=>{const k=key(s);const value=v&((1<<bits)-1);m[k]=writeRegister?writeRegister(k,value,m[k]):value;writes.add(k);};
 const d=()=>a*256+b;
 const nz=(v,bits=8)=>{z=(v&((1<<bits)-1))===0;};
 const setd=v=>{a=(v>>8)&255;b=v&255;nz(v,16);};
 const cmp=(x,v)=>{c=x<v;z=x===v;};
 const branch=s=>{if(!labels.has(key(s)))throw Error("unknown label "+s);pc=labels.get(key(s));};
 const result=()=>({memory:m,dispatch,width,steps,reads:[...reads],writes:[...writes]});
 while(pc<lines.length&&steps++<500){
  const l=lines[pc++];if(l.endsWith(":"))continue;
  const [op,arg=""]=l.split(" ");let args=arg.split(","),t,old;
  switch(op){
   case "ldx":if(arg!=="#REGS")throw Error(l);break;
   case "ldd":setd(val(arg));break;
   case "std":store(arg,d(),16);nz(d(),16);break;
   case "subd":t=val(arg);old=d();c=old<t;setd(old-t);break;
   case "xgdy":t=d();setd(y);y=t;width??=y;break;
   case "ldaa":a=val(arg)&255;nz(a);break;
   case "ldab":b=val(arg)&255;nz(b);break;
   case "staa":store(arg,a);nz(a);break;
   case "stab":store(arg,b);nz(b);break;
   case "cpd":cmp(d(),val(arg));break;
   case "cpy":cmp(y,val(arg));break;
   case "cmpa":cmp(a,val(arg));break;
   case "cmpb":cmp(b,val(arg));break;
   case "bls":if(c||z)branch(arg);break;
   case "bhi":if(!c&&!z)branch(arg);break;
   case "bcc":if(!c)branch(arg);break;
   case "bne":if(!z)branch(arg);break;
   case "beq":if(z)branch(arg);break;
   case "bra":case "jmp":branch(arg);break;
   case "bset":case "bclr":{const mask=val(args.pop()),dest=args.join(",");t=op==="bset"?val(dest)|mask:val(dest)&~mask;store(dest,t);nz(t);break;}
   case "brset":case "brclr":{const target=args.pop(),mask=val(args.pop()),dest=args.join(","),v=val(dest)&mask;if(op==="brset"?v===mask:v===0)branch(target);break;}
   case "inc":t=(val(arg)+1)&255;store(arg,t);nz(t);break;
   case "dec":t=(val(arg)-1)&255;store(arg,t);nz(t);break;
   case "tst":nz(val(arg));c=false;break;
   case "clr":store(arg,0);z=true;c=false;break;
   case "lsr":t=val(arg);c=!!(t&1);store(arg,t>>>1);nz(t>>>1);break;
   case "rora":old=a;a=(a>>>1)|(c?128:0);c=!!(old&1);nz(a);break;
   case "rorb":old=b;b=(b>>>1)|(c?128:0);c=!!(old&1);nz(b);break;
   case "rolb":old=b;b=((b<<1)|(c?1:0))&255;c=!!(old&128);nz(b);break;
   case "tab":b=a;nz(b);break;
   case "eorb":b^=val(arg);nz(b);break;
   case "eora":a^=val(arg);nz(a);break;
   case "andb":b&=val(arg);nz(b);break;
   case "anda":a&=val(arg);nz(a);break;
   case "inca":a=(a+1)&255;nz(a);break;
   case "bita":nz(a&val(arg));break;
   case "bitb":nz(b&val(arg));break;
   case "clrb":b=0;z=true;c=false;break;
   case "aslb":c=!!(b&128);b=(b<<1)&255;nz(b);break;
   case "ldy":if(arg==="#CrankPickupIntrAddressTable"){y=0;}else if(arg==="$00,y"){if(y>6||y%2)throw Error("invalid dispatch index");dispatch=y/2;}else throw Error(l);break;
   case "aby":y=(y+b)&65535;break;
   case "jsr":if(arg!=="$00,y"||dispatch===null)throw Error("unexpected call");return result(); // do not execute phase handler
   case "rti":return result();
   default:throw Error("unsupported "+l);
  }
 }
 throw Error("unterminated TIC1");
}
function verify(fixture){
 const base={"$10,x":1000,"$14,x":800,"$23,x":0,"$22,x":0,"$24,x":0,"$25,x":0,"$26,x":0x40,"$00,x":0,TimerOverflowsBetweenCamPulses:0,DistributorFallingEdgePulsewidth_HB:0,SyncFlags74:0x80,SyncFlags75:0x60,BitFlags67:0,BitFlags71:0,Var_00F3:0,b5a_IPL3:8,Crank_0478:0,Crank_0479:500,CrankEventCounter:7,CrankActivityTimer:0,ATMOffset:1,DRBPointer1:10};
 let n=0;const check=(condition,msg)=>{if(!condition)throw Error(msg);n++;};
 const run=overrides=>execute(fixture,{...base,...overrides});
 let r=run({});
 check(r.width===200&&r.dispatch===1&&r.memory.CrankEventCounter===8,"ordinary advance");
 for(const [prior,overflow,threshold] of [[0x12e8,0,12],[0,31,24]])for(let w=0;w<=32;w++)for(const wrap of [false,true]){
  const t3=wrap?65530:1000,t1=(t3+w)&65535;
  r=run({"$10,x":t1,"$14,x":t3,DistributorFallingEdgePulsewidth_HB:prior,TimerOverflowsBetweenCamPulses:overflow});
  check(r.width===w&&(r.dispatch!==null)===(w>threshold),"noise boundary/wrap");
  if(w<=threshold)check(r.memory.SyncFlags75===0x60&&r.memory.CrankEventCounter===7,"rejected edge state");
 }
 for(let p=0;p<4;p++)for(let counter=0;counter<256;counter++){
  r=run({SyncFlags75:0x60|p,CrankEventCounter:counter});
  check(r.dispatch===(p+1)%4&&r.memory.CrankEventCounter===((counter+1)&255),"sync phase dispatch");
 }
 for(let expected=0;expected<2;expected++)for(let phase=0;phase<4;phase++){
  const mcuCam=1-expected;
  r=run({b5a_IPL3:0,SyncFlags75:0x60|phase|(expected<<7),"$00,x":mcuCam<<7});
  check(r.dispatch===null&&!(r.memory.SyncFlags75&0x60),"CAM mismatch drops sync");
  check(!!(r.memory["$26,x"]&0x10)===!mcuCam,"rearm PAI opposite live cam");
 }
 for(let expected=0;expected<2;expected++)for(let phase=0;phase<3;phase++)for(let counter=0;counter<256;counter++){
  r=run({b5a_IPL3:0,SyncFlags74:0x80|(1-expected),SyncFlags75:0x60|phase|(expected<<7),"$00,x":expected<<7,CrankEventCounter:counter});
  check(r.dispatch===phase+1&&r.memory.CrankEventCounter===((counter+1)&255),"normal branch dispatch");
  check(!!(r.memory.SyncFlags75&0x80)===(phase===2?!expected:!!expected),"expected CAM flip at phase 3");
 }
 r=run({SyncFlags75:0x60,SyncFlags74:0,b5a_IPL3:8});
 check(r.dispatch===1,"alternate dispatch gate bit5");
 r=run({SyncFlags75:0x20,SyncFlags74:0x80,b5a_IPL3:8});
 check(r.dispatch===null,"bit6 dispatch gate");
 r=run({SyncFlags75:0,b5a_IPL3:8,"$22,x":0});
 check(r.dispatch===null&&!!(r.memory["$22,x"]&1),"unsynchronized enable capture");
 return {assertions:n,sourceLines:fixture.instructions.length,scope:"entry-to-dispatch only"};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const fixture=JSON.parse(fs.readFileSync(new URL('../profiles/fcc_tic1_source_fixture.json',import.meta.url),'utf8'));
console.log(JSON.stringify(verify(fixture),null,2));
console.log('PASS: FCC TIC1 source-level entry and dispatch boundary, not complete ROM execution');

}
