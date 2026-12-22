// Generic 8N1 host-clock boundary regression; clean synthetic bytes only.
import assert from 'node:assert/strict';
import {sciComposed} from './fcc_sci_composed_model.mjs';
export function verifySciLongClock(){
 const B=0x102b,C=0x102d,S=0x102e,D=0x102f;
 const pattern=[0,255,85,170,1,128,127,254,17,34,51,68,119,136,153,204];
 const boundaries=[2**31,2**32,2**40];
 let checks=0,cases=0,txBytes=0,rxBytes=0;
 const eq=(a,b,label)=>{checks++;assert.deepEqual(a,b,label)};
 for(let p=0;p<4;p++)for(let r=0;r<8;r++)for(const boundary of boundaries){
  const baud=16*p+r,f=160*[1,3,4,13][p]*2**r,origin=boundary-2*f;
  const d=sciComposed({baud,clock:origin});
  eq(d.read(S),192,'initial status');d.write(C,12);d.advance(origin+f);
  for(let i=0;i<pattern.length;i++){
   const start=origin+(i+1)*f,end=start+f,rx=pattern[pattern.length-1-i];
   eq(d.read(S),192,'ready before clean frame');d.write(D,pattern[i]);d.receiveAt(start,rx);
   d.advance(end);eq(d.read(S),224,'both directions complete');eq(d.read(D),rx,'received value');
   eq(d.read(S),192,'RX clear');eq([d.state().now,d.state().tx.now,d.state().rx.now],[end,end,end],'absolute clocks');
   txBytes++;rxBytes++;
  }
  const end=origin+(pattern.length+1)*f;
  eq(d.completed,[{kind:'preamble',value:null,start:origin,end:origin+f},...pattern.map((value,i)=>({kind:'data',value,start:origin+(i+1)*f,end:origin+(i+2)*f}))],'complete ordered history');
  eq(d.completed[1].end,boundary,'first data crosses clock boundary');
  d.advance(end+f);eq(d.read(S),208,'idle after clean stream');d.read(D);eq(d.read(S),192,'idle clear');
  const t=d.state().now;d.reset();eq([d.read(B),d.read(C),d.read(S),d.state().now],[baud&7,0,192,t],'local reset at large clock');
  const g=d.state().frame;d.write(C,12);d.advance(t+g);d.read(S);d.write(D,0x69);d.receiveAt(t+g,0x96);d.advance(t+2*g);
  eq(d.read(S),224,'new epoch clean transfer');eq(d.read(D),0x96,'new epoch RX');eq(d.read(S),192,'new epoch clear');
  eq(d.completed.at(-1),{kind:'data',value:0x69,start:t+g,end:t+2*g},'new epoch TX time');
  eq(d.completed.length,pattern.length+3,'no duplicate completed history');
  eq(d.discarded.length,0,'no discarded TX');txBytes++;rxBytes++;cases++;
 }
 return {checks,cases,baudConfigurations:32,boundaries,txBytes,rxBytes};
}
console.log(JSON.stringify(verifySciLongClock(),null,2));
