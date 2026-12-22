import fs from 'node:fs';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
export function divideHC11(dividend,divisor,fractional){
 const overflow=fractional&&divisor<=dividend,zero=divisor===0;
 if(overflow||zero)return {quotient:65535,remainder:null,flags:(overflow?2:0)|(zero?1:0)};
 const scaled=dividend*(fractional?65536:1),quotient=Math.floor(scaled/divisor);
 return {quotient,remainder:scaled%divisor,flags:quotient===0?4:0};
}
// Motorola M68HC11 E Series Technical Data, Table 3-2, pp 3-8..3-13.
// Only documented encodings; an entry does not imply implemented semantics.
export function instructionCycles(page,op){
 const mode=(op>>4)&3,low=op&15,group=op>=0xc0;
 const byte=[2,3,4,4],word=[3,4,5,5],arithmetic=[4,5,6,6];
 if(page===0){
  if(op>=0x20&&op<=0x2f)return 3;
  if(op>=0x12&&op<=0x15)return 6;
  if(op>=0x1c&&op<=0x1f)return 7;
  if([1,6,7,0xa,0xb,0xc,0xd,0xe,0xf,0x10,0x11,0x16,0x17,0x19,0x1b].includes(op)||[0x40,0x43,0x44,0x46,0x47,0x48,0x49,0x4a,0x4c,0x4d,0x4f,0x50,0x53,0x54,0x56,0x57,0x58,0x59,0x5a,0x5c,0x5d,0x5f].includes(op))return 2;
  if([2,3].includes(op))return 41;
  if([4,5,8,9,0x30,0x31,0x34,0x35,0x36,0x37,0x3a,0x6e,0x7e,0x8f].includes(op))return 3;
  if([0x32,0x33,0x3c].includes(op))return 4;
  if([0x38,0x39,0x9d].includes(op))return 5;
  if(op===0x3b||op===0x3e)return 12;if(op===0x3d)return 10;if(op===0x3f)return 14;if(op===0xcf)return 2;
  if([0x8d,0xad,0xbd].includes(op))return 6;
  if((op>=0x60&&op<=0x7f)&&[0,3,4,6,7,8,9,10,12,13,15].includes(low))return 6;
  if(op>=0x80){
   if(low===3||!group&&low===12)return arithmetic[mode];
   if(low===14||group&&low===12)return word[mode];
   if((low===15||group&&low===13)&&mode!==0)return word[mode];
   if([0,1,2,4,5,6,8,9,10,11].includes(low)||low===7&&mode!==0)return byte[mode];
  }
 }else if(page===0x18){
  if(op>=0x1c&&op<=0x1f)return 8;
  if([8,9,0x30,0x35,0x3a,0x6e,0x8f].includes(op))return 4;
  if(op===0x3c)return 5;if(op===0x38)return 6;if(op===0xad)return 7;
  if(op>=0x60&&op<=0x6f&&[0,3,4,6,7,8,9,10,12,13,15].includes(low))return 7;
  if(op>=0x80){
   if(!group&&low===12)return arithmetic[mode]+1;
   if(group&&low===14||group&&low===15&&mode!==0)return word[mode]+1;
   if(mode===2){
    if(low===3)return 7;
    if(low===14||low===15||group&&[12,13].includes(low))return 6;
    if([0,1,2,4,5,6,7,8,9,10,11].includes(low))return 5;
   }
  }
 }else if(page===0x1a){
  if([0x83,0x93,0xa3,0xb3].includes(op))return arithmetic[mode]+1;
  if(op===0xac)return 7;
  if([0xee,0xef].includes(op))return 6;
 }else if(page===0xcd){
  if([0xa3,0xac].includes(op))return 7;
  if([0xee,0xef].includes(op))return 6;
 }
 throw Error("no documented cycle count "+page.toString(16)+":"+op.toString(16));
}
export function machine(fixture,peripheral=null){
 const cpuOnly=fixture.cpuOnly===true;
 const architecturalIRQ=cpuOnly||fixture.architecturalIRQ===true;
 const timedHelpers=cpuOnly||fixture.timedHelpers===true||architecturalIRQ;
 const m=new Uint8Array(65536),rom=new Uint8Array(65536);
 for(const ch of fixture.chunks){m.set(ch.bytes,ch.start);rom.fill(1,ch.start,ch.start+ch.bytes.length);}
 const C=1,V=2,Z=4,N=8,I=16;
 let a=0,b=0,x=0,y=0,sp=0x4ff,pc=0,cc=0,steps=0,cycles=0,activeInstruction=null,powerMode='running',irqDeferred=false;
 const rb=p=>{p&=65535;return peripheral?.read?.(p,m)??m[p];},rw=p=>(activeInstruction?peripheral?.readWord?.(p,m,activeInstruction):undefined)??((rb(p)<<8)|rb(p+1));
 const wb=(p,v)=>{p&=65535;if(rom[p])throw Error("ROM write "+p.toString(16));if(peripheral?.write?.(p,v&255,m))return;m[p]=!cpuOnly&&(p===0x1023||p===0x1025)?m[p]&~v:v&255;};
 const ww=(p,v)=>{if(activeInstruction&&!rom[p&65535]&&!rom[(p+1)&65535]&&peripheral?.writeWord?.(p,v&65535,m,activeInstruction))return;wb(p,v>>8);wb(p+1,v);};
 const fetch=()=>{if(!rom[pc])throw Error("fetch outside verified bytes "+pc.toString(16));const v=rb(pc);pc=(pc+1)&65535;return v;};
 const word=()=>fetch()*256+fetch();
 const push=v=>{wb(sp,v);sp=(sp-1)&65535;};
 const pop=()=>{sp=(sp+1)&65535;return rb(sp);};
 const pushw=v=>{push(v&255);push(v>>8);};
 const popw=()=>pop()*256+pop();
 // Fixture preflight is not an observable bus operation.
 function preflightFrame(vector,frame){
  if(!Number.isInteger(vector)||vector<0||vector>65534||!rom[vector]||!rom[vector+1])throw Error("unverified interrupt vector");
  if(!rom[(m[vector]<<8)|m[vector+1]])throw Error("unverified interrupt target");
  if(frame)for(let k=0;k<9;k++)if(rom[(sp-k)&65535])throw Error("ROM write in interrupt frame");
 }
 function pushFrame(){pushw(pc);pushw(y);pushw(x);push(a);push(b);push(cc);}
 function readVectorAfterFrame(vector){
  const target=(rb(vector)<<8)|rb(vector+1);
  if(!rom[target])throw Error("unverified interrupt target after vector read");
  return target;
 }
 const flag=(bit,on)=>{cc=on?cc|bit:cc&~bit;};
 const nz=(v,bits=8)=>{v&=(1<<bits)-1;flag(N,v&(1<<(bits-1)));flag(Z,v===0);flag(V,false);return v;};
 const d=()=>a*256+b;
 const setd=v=>{a=v>>8&255;b=v&255;};
 function alu(l,r,bits,sub){const mask=(1<<bits)-1,sign=1<<(bits-1),raw=sub?l-r:l+r,v=raw&mask;nz(v,bits);flag(C,sub?raw<0:raw>mask);flag(V,sub?((l^r)&(l^v)&sign):(~(l^r)&(l^v)&sign));return v;}
 const rel=take=>{const off=fetch();if(take)pc=(pc+(off<128?off:off-256))&65535;};
 const addr=(mode,idx)=>mode===1?fetch():mode===2?(idx+fetch())&65535:mode===3?word():(()=>{throw Error("immediate address")})();
 const operand=(mode,idx,bits)=>mode===0?(bits===16?word():fetch()):(bits===16?rw(addr(mode,idx)):rb(addr(mode,idx)));
 function step(){
  if(powerMode!=='running')throw Error('CPU suspended: '+powerMode);
  const loc=pc;let op=fetch(),pg=0;if([0x18,0x1a,0xcd].includes(op)){pg=op;op=fetch();}steps++;
  if(!pg&&op>=0x20&&op<=0x2f){const c=!!(cc&C),z=!!(cc&Z),n=!!(cc&N),v=!!(cc&V);rel([true,false,!c&&!z,c||z,!c,c,!z,z,!v,v,!n,n,n===v,n!==v,!z&&n===v,z||n!==v][op-0x20]);return;}
  if((!pg&&op>=0x12&&op<=0x15)||((!pg||pg===0x18)&&op>=0x1c&&op<=0x1f)){
   const indexed=op>=0x1c,p=indexed?((pg===0x18?y:x)+fetch())&65535:fetch(),mask=fetch(),kind=indexed?[2,3,0,1][op-0x1c]:op-0x12;
   if(kind<2){const v=rb(p)&mask;rel(kind===0?v===mask:v===0);}else{const v=kind===2?rb(p)|mask:rb(p)&~mask;wb(p,v);nz(v);}return;
  }

  // DAA is defined after valid packed-BCD addition; V is architecturally undefined.
  if(!pg&&op===0x19){
   const old=a,high=!!(cc&C)||old>0x99,low=!!(cc&32)||(old&15)>9;
   a=nz(old+(high?0x60:0)+(low?6:0));flag(C,high);
   return;
  }
  // SWI uses the normal nine-byte stack frame even when I is already set.
  if(!pg&&op===0x3f){
   if(architecturalIRQ){preflightFrame(0xfff6,true);pushFrame();cc|=I;pc=readVectorAfterFrame(0xfff6);}
   else {const target=rw(0xfff6);if(!rom[target])throw Error("unverified SWI target");pushFrame();cc|=I;pc=target;}
   return;
  }
  if(!pg&&op===0x3e){pushw(pc);pushw(y);pushw(x);push(a);push(b);push(cc);powerMode='wait';return;}
  if(!pg&&op===0xcf){if(!(cc&128))powerMode='stop';return;}
  // Regular ISA coverage: no special-mode, interrupt or low-power semantics here.
  if(!pg&&(op===0x0a||op===0x0b)){flag(V,op===0x0b);return;}
  if(!pg&&op===0x34){sp=(sp-1)&65535;return;}
  if(op===0x35&&(!pg||pg===0x18)){sp=((pg?y:x)-1)&65535;return;}
  if(pg===0x18&&op===0x6e){pc=(y+fetch())&65535;return;}
  if(!pg&&op===0x9d){const dest=fetch();pushw(pc);pc=dest;return;}
  if((!pg&&[0x60,0x63,0x64,0x66,0x67,0x68,0x69,0x6a,0x70,0x73,0x77,0x78].includes(op))||
     (pg===0x18&&[0x60,0x63,0x64,0x66,0x67,0x68,0x69,0x6a,0x6c,0x6d,0x6f].includes(op))){
   const p=op>=0x70?word():((pg?y:x)+fetch())&65535,kind=op&15;
   if(kind===15){wb(p,0);nz(0);flag(C,false);return;}
   const old=rb(p),carry=!!(cc&C);let v;
   switch(kind){
    case 0:v=alu(0,old,8,true);break;
    case 3:v=nz(~old);flag(C,true);break;
    case 4:case 6:case 7:
     v=nz((old>>>1)|(kind===6&&carry?128:kind===7?old&128:0));flag(C,old&1);flag(V,!!(cc&N)!==!!(cc&C));break;
    case 8:case 9:
     v=nz((old<<1)|(kind===9&&carry?1:0));flag(C,old&128);flag(V,!!(cc&N)!==!!(cc&C));break;
    case 10:case 12:v=nz(old+(kind===10?-1:1));flag(V,old===(kind===10?128:127));break;
    case 13:nz(old);flag(C,false);return;
   }
   wb(p,v);return;
  }
  if((!pg&&[0x9e,0x9f,0xae,0xaf,0xbe,0xbf].includes(op))||
     (pg===0x18&&[0xae,0xaf].includes(op))){
   const p=addr((op>>4)&3,pg?y:x);
   if(op&1){ww(p,sp);nz(sp,16);}else sp=nz(rw(p),16);
   return;
  }
  if(pg===0x1a&&op===0xac){alu(y,rw(addr(2,x)),16,true);return;}
  if(pg===0x1a&&op===0xef){ww(addr(2,x),y);nz(y,16);return;}
  if(pg===0xcd&&op===0xa3){alu(d(),rw(addr(2,y)),16,true);return;}
  if(pg===0xcd&&op===0xac){alu(x,rw(addr(2,y)),16,true);return;}
  if(pg===0xcd&&op===0xef){ww(addr(2,y),x);nz(x,16);return;}
  if(pg===0x18&&[0xa0,0xa2,0xa5,0xa8,0xa9,0xaa,0xe2,0xe4,0xe5,0xe8,0xe9,0xea,0xeb].includes(op)){
   const isB=op>=0xc0,old=isB?b:a,val=rb(addr(2,y)),kind=op&15,carry=cc&C?1:0;let v;
   if(kind===0)v=alu(old,val,8,true);
   else if(kind===2){const raw=old-val-carry;v=nz(raw);flag(C,raw<0);flag(V,(old^val)&(old^v)&128);}
   else if(kind===9||kind===11){const cin=kind===9?carry:0,raw=old+val+cin;v=nz(raw);flag(32,(old&15)+(val&15)+cin>15);flag(C,raw>255);flag(V,~(old^val)&(old^v)&128);}
   else {v=nz(kind===4||kind===5?old&val:kind===8?old^val:old|val);if(kind===5)return;}
   if(isB)b=v;else a=v;return;
  }
  if(!pg&&(op===0x0c||op===0x0d)){flag(C,op===0x0d);return;}
  if(!pg&&op===0x7e){pc=word();return;}
  if(!pg&&op===0xbd){const target=word();pushw(pc);pc=target;return;}
  if(op===0x30&&(!pg||pg===0x18)){if(pg)y=(sp+1)&65535;else x=(sp+1)&65535;return;}
  if(!pg&&op===0x31){sp=(sp+1)&65535;return;}
  if(!pg&&op===0x17){a=nz(b);return;}
  if(!pg&&(op===0x40||op===0x50)){if(op===0x50)b=alu(0,b,8,true);else a=alu(0,a,8,true);return;}
  if(op===0x08&&(!pg||pg===0x18)){if(pg)y=(y+1)&65535;else x=(x+1)&65535;flag(Z,(pg?y:x)===0);return;}
  if(!pg&&op===0x5a){const old=b;b=nz(b-1);flag(V,old===128);return;}
  if(!pg&&op===0x6d){nz(rb((x+fetch())&65535));flag(C,false);return;}
  if(!pg&&op===0x76){const p=word(),old=rb(p),v=nz((old>>>1)|(cc&C?128:0));flag(C,old&1);flag(V,!!(cc&N)!==!!(cc&C));wb(p,v);return;}
  if(!pg&&op===0x57){const old=b;b=nz((old>>>1)|(old&128));flag(C,old&1);flag(V,!!(cc&N)!==!!(cc&C));return;}
  if(!pg&&op===0x53){b=nz(~b);flag(C,true);return;}
  if(!pg&&(op===0x02||op===0x03)){
   const dividend=d(),divisor=x,q=divideHC11(dividend,divisor,op===3);x=q.quotient;cc=(cc&~7)|q.flags;
   // Hardware leaves D indeterminate on exceptional division. Stop the model rather than invent it.
   if(q.remainder===null){const value=peripheral?.undefinedDivision?.({op,loc,dividend,divisor,quotient:q.quotient,flags:q.flags});if(!Number.isInteger(value)||value<0||value>65535)throw Error((op===3?"FDIV":"IDIV")+" indeterminate D @"+loc.toString(16)+" D="+dividend+" X="+divisor);setd(value);return;}
   setd(q.remainder);return;
  }
  if(!pg&&op===0x8f){const v=d();setd(x);x=v;return;}
  if(op===0x09&&(!pg||pg===0x18)){if(pg)y=(y-1)&65535;else x=(x-1)&65535;flag(Z,(pg?y:x)===0);return;}
  if(!pg&&(op===0x0e||op===0x0f)){flag(I,op===0x0f);return;}
  if(!pg&&op===0x01)return;
  if(!pg&&op===0x43){a=nz(~a);flag(C,true);return;}
  if(!pg&&op===0x5d){nz(b);flag(C,false);return;}
  if(!pg&&op===0xad){const target=(x+fetch())&65535;pushw(pc);pc=target;return;}
  if(!pg&&op===0x54){const old=b;b=nz(old>>>1);flag(C,old&1);flag(V,cc&C);return;}
  if(!pg&&op===0x8d){const off=fetch();pushw(pc);pc=(pc+(off<128?off:off-256))&65535;return;}
  if(!pg&&op===0x6c){const p=(x+fetch())&65535,old=rb(p),v=nz(old+1);flag(V,old===127);wb(p,v);return;}
  if(!pg&&op===0x49){const old=a;a=nz((old<<1)|(cc&C?1:0));flag(C,old&128);flag(V,!!(cc&N)!==!!(cc&C));return;}
  if(!pg&&op===0x8e){sp=nz(word(),16);return;}
  if(!pg&&op===0x6e){pc=(x+fetch())&65535;return;}
  if(!pg&&op===0x47){const old=a;a=nz((old>>>1)|(old&128));flag(C,old&1);flag(V,!!(cc&N)!==!!(cc&C));return;}
  if(!pg&&op===0x1b){flag(32,(a&15)+(b&15)>15);a=alu(a,b,8,false);return;}
  if(!pg&&op===0x07){a=cc;return;} // TPA: copy CCR to A, flags unchanged
  if(!pg&&op===0x06){cc=(a&~64)|(cc&a&64);return;} // TAP cannot set X after software clears it
  if(!pg&&op===0x36){push(a);return;}
  if(!pg&&op===0x37){push(b);return;}
  if(!pg&&op===0x32){a=pop();return;}
  if(!pg&&op===0x33){b=pop();return;}
  if(op===0x3c&&(!pg||pg===0x18)){pushw(pg?y:x);return;}
  if(op===0x38&&(!pg||pg===0x18)){if(pg)y=popw();else x=popw();return;}
  if(!pg&&op===0x3d){setd(a*b);flag(C,b&128);return;}
  if(!pg&&op===0x11){alu(a,b,8,true);return;}
  if(!pg&&op===0x10){a=alu(a,b,8,true);return;}
  if(!pg&&op===0x44){const old=a;a=nz(old>>>1);flag(C,old&1);flag(V,cc&C);return;}
  if(!pg&&op===0x4d){nz(a);flag(C,false);return;}
  if(!pg&&op===0x4f){a=nz(0);flag(C,false);return;}
  if(!pg&&op===0x5c){const old=b;b=nz(b+1);flag(V,old===127);return;}
  if(!pg&&op===0x04){const old=d();setd(old>>>1);nz(d(),16);flag(C,old&1);flag(V,cc&C);return;}
  if(!pg&&op===0x05){const old=d();setd(old<<1);nz(d(),16);flag(C,old&0x8000);flag(V,!!(cc&N)!==!!(cc&C));return;}
  if(!pg&&op===0x4a){const old=a;a=nz(a-1);flag(V,old===128);return;}
  if(!pg&&op===0x39){pc=popw();return;}
  if(!pg&&op===0x6f){const p=(x+fetch())&65535;wb(p,0);nz(0);flag(C,false);return;}
  if(pg===0x18&&op===0xad){const dest=(y+fetch())&65535;pushw(pc);pc=dest;return;}
  if(!pg&&op===0x3b){const saved=pop();cc=(saved&~64)|(saved&cc&64);b=pop();a=pop();x=popw();y=popw();pc=popw();return;}
  if(pg===0x18&&op===0x8f){const v=d();setd(y);y=v;return;}
  if(op===0x3a&&(pg===0||pg===0x18)){if(pg)y=(y+b)&65535;else x=(x+b)&65535;return;}
  if(!pg&&op===0x16){b=nz(a);return;}
  if(!pg&&[0x48,0x58,0x59,0x46,0x56,0x4c,0x5f].includes(op)){
   const isB=!!(op&0x10),old=isB?b:a;let v;
   if(op===0x4c){v=nz(old+1);flag(V,old===127);}
   else if(op===0x5f){v=nz(0);flag(C,false);}
   else {const right=op===0x46||op===0x56,carry=!!(cc&C);v=nz(right?(old>>1)|(carry?128:0):((old<<1)|(op===0x59&&carry?1:0)));flag(C,old&(right?1:128));flag(V,!!(cc&N)!==!!(cc&C));}
   if(isB)b=v;else a=v;return;
  }
  if(!pg&&op===0x79){const p=word(),old=rb(p),carry=!!(cc&C),v=nz((old<<1)|carry);flag(C,old&128);flag(V,!!(cc&N)!==!!(cc&C));wb(p,v);return;}
  if(!pg&&[0x74,0x7a,0x7c,0x7d,0x7f].includes(op)){
   const p=word(),old=rb(p);let v=old;
   if(op===0x74){v=nz(old>>>1);flag(C,old&1);flag(V,cc&C);}
   if(op===0x7a||op===0x7c){v=nz(old+(op===0x7a?-1:1));flag(V,old===(op===0x7a?128:127));}
   if(op===0x7d){nz(old);flag(C,false);return;}
   if(op===0x7f){v=nz(0);flag(C,false);}
   wb(p,v);return;
  }
  if(op>=0x80){
   const mode=(op>>4)&3,low=op&15,group=op>=0xc0,idx=pg===0x18?y:x;
   if(pg===0x1a&&!group&&low===3){alu(d(),operand(mode,x,16),16,true);return;}
   if(!pg&&!group&&low===12){alu(x,operand(mode,x,16),16,true);return;}
   if(pg===0x18&&!group&&low===12){alu(y,operand(mode,y,16),16,true);return;}
   if(pg===0x18&&mode===2&&low===3){setd(alu(d(),operand(mode,y,16),16,!group));return;}
   if(pg===0x18&&op===0xa4){a=nz(a&operand(mode,y,8));return;}
   if(pg===0x18&&mode===2&&low===6){const v=nz(operand(mode,y,8));if(group)b=v;else a=v;return;}
   if(pg===0x18&&mode===2&&low===7){const v=group?b:a;wb(addr(mode,y),v);nz(v);return;}
   if(pg===0x1a&&op===0xee){y=nz(operand(mode,x,16),16);return;}
   if(pg===0x18&&op===0xe0){b=alu(b,operand(mode,y,8),8,true);return;}
   if(pg===0x18&&mode===2&&low===1){alu(group?b:a,operand(mode,y,8),8,true);return;}
   if(group&&low===15&&mode!==0&&(pg===0||pg===0x18)){const v=pg?y:x;ww(addr(mode,idx),v);nz(v,16);return;}
   if(pg===0xcd&&op===0xee){x=nz(operand(mode,y,16),16);return;}
   if(pg===0x18&&mode===2&&group&&low===13){ww(addr(mode,y),d());nz(d(),16);return;}
   if(pg===0x18&&op===0xec){const v=operand(mode,y,16);setd(v);nz(v,16);return;}
   if(pg===0x18&&op===0xab){const val=operand(mode,y,8),old=a;flag(32,(old&15)+(val&15)>15);a=alu(old,val,8,false);return;}
   if(!pg&&low===3){setd(alu(d(),operand(mode,x,16),16,!group));return;}
   if(group&&low===14&&(pg===0||pg===0x18)){const v=operand(mode,idx,16);if(pg)y=v;else x=v;nz(v,16);return;}
   if(!pg&&group&&(low===12||low===13)){if(low===12){const v=operand(mode,x,16);setd(v);nz(v,16);}else{ww(addr(mode,x),d());nz(d(),16);}return;}
   if(!pg&&low===2){const old=group?b:a,val=operand(mode,x,8),raw=old-val-(cc&C?1:0),v=nz(raw);flag(C,raw<0);flag(V,(old^val)&(old^v)&128);if(group)b=v;else a=v;return;}
   if(!pg&&[0,1,4,5,6,7,8,9,10,11].includes(low)){
    const old=group?b:a;if(low===7){wb(addr(mode,x),old);nz(old);return;}
    const val=operand(mode,x,8);let v;
    if(low===0||low===1){v=alu(old,val,8,true);if(low===1)return;}
    else if(low===9||low===11){const carry=low===9&&!!(cc&C)?1:0;const raw=old+val+carry;v=nz(raw);flag(32,(old&15)+(val&15)+carry>15);flag(C,raw>255);flag(V,(~(old^val)&(old^v)&128));}else{v=nz({4:old&val,5:old&val,6:val,8:old^val,10:old|val}[low]);if(low===5)return;}
    if(group)b=v;else a=v;return;
   }
  }
  throw Error("unsupported opcode "+pg.toString(16)+":"+op.toString(16)+" @"+loc.toString(16));
 }
 // Locate the stock-style indirect dispatch sequence from actual bytes rather than fixing handler addresses.
 let table=null,targets=[];
 if(!cpuOnly){
  const tic=rw(0xffee);
  for(let p=tic;p<tic+400&&rom[p+11];p++)if(rb(p)===0x18&&rb(p+1)===0xce&&rb(p+4)===0x18&&rb(p+5)===0x3a&&rb(p+6)===0x18&&rb(p+7)===0xee&&rb(p+8)===0&&rb(p+9)===0x18&&rb(p+10)===0xad&&rb(p+11)===0){table=rw(p+2);break;}
  if(table===null||!rom[table]||!rom[table+7])throw Error("dispatch table unavailable");
  targets=Array.from({length:4},(_,i)=>rw(table+2*i));
 }
 function irq(vector,{prefix=false,full=false}={}){
  if(cpuOnly)throw Error('legacy dispatch helper unavailable in cpuOnly mode; use enterInterrupt');
  const initial={a:0x39,b:0x72,x:0x1234,y:0x5678,cc:0xc1,sp:0x4ff,pc:0x0100};
  ({a,b,x,y,cc,sp,pc}=initial);steps=0;cycles=0;powerMode='running';irqDeferred=false;
  if(timedHelpers){if(!enterInterrupt(vector))throw Error('legacy synthetic IRQ not admitted');}
  else {pushw(pc);pushw(y);pushw(x);push(a);push(b);push(cc);cc|=I;pc=rw(vector);}
  let phase=null;
  for(let i=0;i<(full?10000:500);i++){
   if(pc===initial.pc){if(a!==initial.a||b!==initial.b||x!==initial.x||y!==initial.y||cc!==initial.cc||sp!==initial.sp)throw Error("RTI context not restored");return full?{kind:"RTI",steps,sp,phase}:{kind:"RTI",steps,sp};}
   if(vector===0xffee&&targets.includes(pc)){if(sp!==initial.sp-11)throw Error("JSR/IRQ frame depth");phase=targets.indexOf(pc);if(!prefix&&!full)return {kind:"dispatch",phase,target:pc,steps,sp};}
   if(prefix&&phase!==null&&fixture.prefixStops?.[phase]===pc){return {kind:"prefix",phase,target:pc,steps,sp};}
   if(timedHelpers)tick();else step();
  }
  throw Error("instruction limit @"+pc.toString(16));
 }
 function runSlice(entry,stop,initial={},call=false){
  a=initial.a??0;b=initial.b??0;x=initial.x??0x1000;y=initial.y??0;cc=initial.cc??I;sp=0x4ff;pc=entry;steps=0;cycles=0;powerMode='running';irqDeferred=false;if(call)pushw(stop);
  for(let i=0;i<2000;i++){if(pc===stop){if(sp!==0x4ff)throw Error("slice stack imbalance");return {steps,pc,a,b,x,y,cc};}if(timedHelpers)tick();else step();}
  throw Error("slice instruction limit");
 }
 function state(){return {a,b,x,y,sp,pc,cc,steps};}
 function start(entry,initial={}){if(!rom[entry])throw Error("unverified entry");a=initial.a??0;b=initial.b??0;x=initial.x??0x1000;y=initial.y??0;cc=initial.cc??I;sp=initial.sp??0x4ff;pc=entry;steps=0;cycles=0;powerMode='running';irqDeferred=false;return state();}
 // Caller owns pending flags, interrupt priority, clock startup and reset arbitration.
 // The normal-mode XIRQ vector uses X rather than I for admission.
 function enterInterrupt(vector){
  const xirq=vector===0xfff4,stopped=powerMode==='stop',waiting=powerMode==='wait';
  if(stopped&&vector!==0xfff2&&!xirq)return false;
  if(xirq&&(cc&64)){if(stopped)powerMode='running';return false;}
  if(!xirq&&((cc&I)||(architecturalIRQ&&irqDeferred)))return false;
  if(architecturalIRQ){
   preflightFrame(vector,!waiting);
   if(!waiting)pushFrame();
   cc|=I|(xirq?64:0);pc=readVectorAfterFrame(vector);
  }else{
   const target=rw(vector);if(!rom[target])throw Error("unverified IRQ target");
   if(!waiting)pushFrame();
   cc|=I|(xirq?64:0);pc=target;
  }
  powerMode='running';irqDeferred=false;
  const cost=waiting?2:12;cycles+=cost;peripheral?.afterCycles?.(m,cycles,cost,{kind:'irq',vector});return true;
 }
 function getPowerMode(){return powerMode;}
 function isIRQDeferred(){return architecturalIRQ&&irqDeferred;}
 // CPU-only reset at the post-oscillator-start boundary. Undefined registers require explicit seeds.
 function resetCPU(cause,seed){
  if(!cpuOnly)throw Error('resetCPU requires cpuOnly');
  const vectors={external:0xfffe,por:0xfffe,clockMonitor:0xfffc,cop:0xfffa};
  if(!Object.hasOwn(vectors,cause))throw Error('invalid reset cause');
  for(const [k,max] of [['a',255],['b',255],['x',65535],['y',65535],['sp',65535],['cc',255]])if(!Number.isInteger(seed?.[k])||seed[k]<0||seed[k]>max)throw Error('explicit reset seed required: '+k);
  const vector=vectors[cause];if(!rom[vector]||!rom[vector+1])throw Error('unverified reset vector');
  const target=rw(vector);if(!rom[target])throw Error('unverified reset target');
  ({a,b,x,y,sp}=seed);cc=seed.cc|0xd0;pc=target;steps=0;cycles=3;powerMode='running';irqDeferred=false;
  peripheral?.afterCycles?.(m,cycles,3,{kind:'cpuReset',cause,vector});return state();
 }
 // Explicit elapsed E cycles in WAIT. Bus-level dummy reads and peripheral clock gating are not modeled.
 function advanceWait(n){
  if(powerMode!=='wait'||!Number.isSafeInteger(n)||n<0)throw Error('invalid WAIT advance');
  if(n){cycles+=n;peripheral?.afterCycles?.(m,cycles,n,{kind:'wait'});}
  return state();
 }
 function clock(){return cycles;}
 function tick(){if(powerMode!=='running')throw Error('CPU suspended: '+powerMode);const loc=pc,first=m[pc],page=[0x18,0x1a,0xcd].includes(first)?first:0,op=page?m[(pc+1)&65535]:first;const cost=instructionCycles(page,op);activeInstruction={loc,page,op,start:cycles,end:cycles+cost,cost};const priorCC=cc;try{step();}finally{activeInstruction=null;}irqDeferred=architecturalIRQ&&page===0&&(op===0x0e||op===0x06)&&!!(priorCC&I)&&!(cc&I);cycles+=cost;peripheral?.afterCycles?.(m,cycles,cost,{kind:'instruction',loc,page,op});peripheral?.afterInstruction?.(m,steps);return state();}
 return {m,rb,rw,irq,targets,table,runSlice,state,start,enterInterrupt,tick,clock,getPowerMode,advanceWait,isIRQDeferred,resetCPU};
}
export function verify(fixture){
 let n=0;const ck=(v,msg)=>{if(!v)throw Error(msg);n++;};
 const cpu=machine(fixture),m=cpu.m;
 function reset(){m.fill(0,0,0x1200);}
 const putw=(p,v)=>{m[p]=v>>8;m[p+1]=v&255;};
 for(let armed=0;armed<2;armed++)for(let cam=0;cam<2;cam++)for(let crank=0;crank<2;crank++)for(let synced=0;synced<2;synced++)for(let counter=0;counter<16;counter++)for(let f3 of [0,3,4,12,127,255]){
  reset();m[0x1026]=0x40|armed*16;m[0x1000]=cam*128+crank*4;m[0x74]=0x82;m[0x75]=synced?0x24:4;m[0x449]=counter;m[0xf3]=f3;m[0xd2]=10;m[0x1025]=0xff;
  const r=cpu.irq(0xffda);
  ck(r.kind==="RTI"&&m[0x449]===(cam!==armed?counter:cam?(crank?7:15):(counter&248)|3),"PAI counter");
  ck(m[0xf3]===((f3&15)>=4?f3-4:f3)&&m[0x1025]===0xef,"PAI F3/W1C");
 }
 function ticBase(w=200,prior=0,overflowHigh=0,wrap=false){
  reset();let t3=wrap?65530:1000;putw(0x1014,t3);putw(0x1010,(t3+w)&65535);
  m[0x5d]=overflowHigh;putw(0x5e,prior);
  m[0x74]=0x80;m[0x75]=0x60;m[0x5a]=8;m[0x449]=7;m[0x1023]=0xff;m[0x1026]=0x40;putw(0x479,500);
 }
 for(const [period,ov,threshold] of [[0,0,0],[0x12e7,0,0],[0x12e8,0,12],[0,1,24],[0x1f00,0,24]])for(let w=0;w<=32;w++)for(const wrap of [false,true]){
  ticBase(w,period,ov,wrap);
  const r=cpu.irq(0xffee);
  const accepted=threshold===0||w>threshold;
  ck((r.kind==="dispatch")===accepted,"TIC1 noise boundary "+[period,ov,w,wrap]);
  ck(m[0x449]===(accepted?8:7)&&m[0x1023]===0xfa,"TIC1 state/W1C");
 }
 for(let p=0;p<4;p++)for(let counter=0;counter<256;counter++){
  ticBase();m[0x75]=0x60|p;m[0x449]=counter;
  const r=cpu.irq(0xffee);ck(r.phase===(p+1)%4&&m[0x449]===((counter+1)&255),"TIC1 phase and counter");
 }
 for(let expected=0;expected<2;expected++)for(let p=0;p<4;p++){
  ticBase();m[0x5a]=0;m[0x75]=0x60|p|expected*128;m[0x1000]=(1-expected)*128;
  const r=cpu.irq(0xffee);ck(r.kind==="RTI"&&!(m[0x75]&0x60),"CAM mismatch");
 }
 for(let expected=0;expected<2;expected++)for(let p=0;p<3;p++){
  ticBase();m[0x5a]=0;m[0x74]=0x80|(1-expected);m[0x75]=0x60|p|expected*128;m[0x1000]=expected*128;
  const r=cpu.irq(0xffee);ck(r.phase===p+1&&!!(m[0x75]&0x80)===(p===2?!expected:!!expected),"CAM normal");
 }
 for(const [tc,tic3] of [[100,80],[0,65535],[65535,0],[0,0]]){
  reset();putw(0x100e,tc);putw(0x1014,tic3);m[0x478]=0x77;m[0x1025]=0xff;m[0x1024]=0x11;m[0x1023]=1;
  ck(cpu.irq(0xffea).kind==="RTI"&&m[0x478]===+(tc<tic3)&&m[0x1025]===0x7f&&m[0x1024]===0x91&&m[0x1023]===1,"TIC3 wrap/flags");
 }
 for(const tc of [0,0x3eff,0x3f00,0xffff])for(const counter of [0,255]){
  reset();putw(0x100e,tc);m[0x478]=counter;m[0x1025]=0xff;
  ck(cpu.irq(0xffde).kind==="RTI"&&m[0x478]===((counter+(tc<0x3f00?1:0))&255)&&m[0x1025]===0x7f,"TOF threshold/wrap");
 }
 // Explicit overlap regression: 0x005D word shares high byte of the 0x005E word.
 reset();putw(0x5d,0x001e);putw(0x5e,0x2345);ck(cpu.rw(0x5d)===0x0023,"physical RAM overlap");
 return {assertions:n,phaseTargets:cpu.targets.map(x=>x.toString(16).padStart(4,"0")),table:cpu.table.toString(16),scope:"actual instruction bytes; PAI/TIC3/TOF RTI; TIC1 RTI or phase entry"};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const fixture=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_BINARY_ISR_FIXTURE.json',import.meta.url),'utf8'));
// Optional verified stock binary. Refuse unknown hashes; do not substitute enhanced images.
if(process.argv[2]){
 const raw=fs.readFileSync(process.argv[2]);const hash=crypto.createHash('sha256').update(raw).digest('hex');
 const known={'8dfb0f1f657c988a196d759ba21fe57384488498e60975c8a3534f99768bcdab':'4874154 / B559','c532ea723317afe6402a45cd7a392f1d760461361c26de6714fe5bfc15ee0caa':'5269646 / B4C2'};
 if(raw.length!==60928||!known[hash])throw Error('Unknown stock image/hash; no substitution allowed');
 fixture.chunks=[{start:0x1200,bytes:[...raw]}];console.log('Stock hash verified:',known[hash],hash);
 // Stock may have different data addresses: these selected fixtures currently use the base RAM map.
}
console.log(JSON.stringify(verify(fixture),null,2));

}
