// Isolated clean-word SCCR1/SCDR reference, not the full SCI controller.
import assert from 'node:assert/strict';
import {sciBitCycles} from './fcc_sci_timed_model.mjs';
export function sciWordRegisters(baud=0){
 const bit=sciBitCycles(baud);let mode=0,wake=0,t8=null,r8=null,rx=null,armed=false;
 const byte=v=>{if(!Number.isInteger(v)||v<0||v>255)throw Error('byte required');};
 return {
  // R8 is receive-derived in this reference; WAKE stored, not executed.
  writeControl(v){byte(v);if(rx!==null&&mode!==((v>>4)&1))throw Error('mode change with unread word outside subset');mode=(v>>4)&1;wake=(v>>3)&1;t8=(v>>6)&1;},
  readControl(){return {defined:(mode<<4)|(wake<<3)|(t8===null?0:t8<<6)|(r8===null?0:r8<<7),knownMask:0x3f|(t8===null?0:64)|(r8===null?0:128)};},
  transmit(low){byte(low);if(mode&&t8===null)throw Error('T8 undefined');return {word:low+(mode?t8*256:0),cycles:bit*(10+mode)};},
  receive(word){if(!Number.isInteger(word)||word<0||word>=2**(8+mode)||rx!==null)throw Error('outside clean receive subset');rx=word&255;if(mode)r8=word>>8;},
  readStatus(){armed=rx!==null;return armed?32:0;},
  readData(){const v=rx;if(armed)rx=null;armed=false;return v;},
  reset(){mode=wake=0;t8=r8=rx=null;armed=false;}
 };
}
export function verifySciWordRegisters(){
 let checks=0,cases=0;const eq=(a,b,s)=>{checks++;assert.deepEqual(a,b,s)};const reject=(fn)=>{checks++;assert.throws(fn)};
 for(let p=0;p<4;p++)for(let r=0;r<8;r++){
  const baud=16*p+r,bit=16*[1,3,4,13][p]*2**r,d=sciWordRegisters(baud);
  eq(d.readControl(),{defined:0,knownMask:63},'initial undefined ninth bits');
  for(const width of [8,9])for(let word=0;word<2**width;word++){
   const mode=width===9?16:0,high=(word>>8)&1,low=word&255;
   d.reset();d.writeControl(mode|(high<<6)|0x27); // reserved bits read zero
   eq(d.readControl(),{defined:mode|(high<<6),knownMask:127},'control readback');
   eq(d.transmit(low),{word,cycles:(width+2)*bit},'TX word and duration');
   const incoming=(2**width-1)-word;d.receive(incoming);
   const c=d.readControl();eq(c.knownMask,width===9?255:127,'RX defined mask');
   eq(c.defined,mode|(high<<6)|(width===9?(incoming>>8)<<7:0),'RX independent of TX');
   eq(d.readStatus(),32,'RX ready');eq(d.readData(),incoming&255,'RX low byte');
   eq(d.readStatus(),0,'RX cleared');eq(d.transmit(low).word,word,'RX does not modify TX');
   d.reset();eq(d.readControl(),{defined:0,knownMask:63},'RESET unknown bits');cases++;
  }
  d.writeControl(16|64|8);d.receive(256);reject(()=>d.writeControl(0));
  eq(d.readControl(),{defined:216,knownMask:255},'rejected change preserves control');
  eq(d.readData(),0,'unarmed data read');eq(d.readStatus(),32,'unarmed read preserves ready');d.readData();
  eq(d.readStatus(),0,'armed read clears');d.writeControl(0);eq(d.transmit(255),{word:255,cycles:10*bit},'idle mode change');
 }
 return {checks,cases,baudConfigurations:32};
}
console.log(JSON.stringify(verifySciWordRegisters(),null,2));
