import {sciControl} from './fcc_sci_control_model.mjs';
export function verifySciControl(){
 let checks=0,cases=0;
 const ck=(v,s)=>{checks++;if(!v)throw Error(s)};
 const reject=(f,s)=>{let ok=false;try{f()}catch{ok=true}ck(ok,s)};
 const B=0x102b,C=0x102d,S=0x102e,D=0x102f;
 for(let p=0;p<4;p++)for(let r=0;r<8;r++){
  const baud=p*16+r,d=sciControl({baud}),f=d.state().frame;
  ck(d.read(S)===192&&d.read(C)===0,'initial');
  d.write(C,12);ck(d.read(S)===128,'preamble');
  d.write(D,0x55);d.receiveAt(0,0x33);
  ck(d.read(S)===0,'holding full');
  d.advance(f);ck(d.read(S)===160,'RX concurrent with TX start');
  ck(d.read(D)===0x33&&d.read(S)===128,'RX clear preserves TX');
  d.write(D,0xaa);d.write(C,4);
  ck(d.read(C)===4&&d.read(S)===128&&d.discarded[0].value===0xaa,'TE disable');
  d.advance(2*f);ck(d.read(S)===192&&d.completed.length===2&&d.completed[1].value===0x55,'drain');
  d.receiveAt(2*f,0x44);reject(()=>d.write(C,0),'pending RX guard');
  d.advance(3*f);ck(d.read(S)===224&&d.read(D)===0x44,'RX after TX disable');
  d.write(C,0);reject(()=>d.receiveAt(3*f,0),'disabled RX');
  d.write(B,baud^1);ck(d.read(B)===(baud^1),'idle config');
  d.write(C,12);d.read(S);d.write(D,1);d.reset();
  ck(d.read(B)===((baud^1)&7)&&d.read(C)===0&&d.read(S)===192,'reset');
  d.advance(10*f);ck(d.completed.length===2&&d.discarded.length===3,'reset cancellation/history');
  cases++;
 }
 return {checks,cases};
}
console.log(JSON.stringify(verifySciControl(),null,2));
