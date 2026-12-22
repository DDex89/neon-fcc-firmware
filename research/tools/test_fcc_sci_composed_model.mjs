import {sciComposed} from './fcc_sci_composed_model.mjs';
export function verifySciComposed(){
 const B=0x102b,C=0x102d,S=0x102e,D=0x102f;
 let checks=0,cases=0;
 const ck=(v,s)=>{checks++;if(!v)throw Error(s)};
 const reject=(fn,s)=>{let ok=false;try{fn()}catch{ok=true}ck(ok,s)};
 for(let p=0;p<4;p++)for(let r=0;r<8;r++){
  const baud=p*16+r,fresh=()=>sciComposed({baud}),f=fresh().state().frame;
  for(const err of [0,2,4,6]){
   const d=fresh();d.write(C,12);ck(d.read(S)===128,'preamble');
   d.write(D,85);d.receiveAt(0,51,err);d.advance(f);
   ck(d.read(S)===(160|err),'concurrent RX');
   ck(d.read(D)===51&&d.read(S)===128,'RX clear does not change TX');
   d.write(D,170);d.advance(2*f);ck(d.read(S)===144,'idle while TX active');
   d.read(D);ck(d.read(S)===128,'idle clear independent');
   d.advance(3*f);ck(d.read(S)===192,'all complete');
   ck(d.completed.map(e=>e.kind==='preamble'?'P':e.value).join()==='P,85,170','TX sequence');
   ck(d.state().rx.now===d.state().tx.now&&d.state().now===3*f,'shared clock');cases++;
  }
  {
   const d=fresh();d.write(C,4);d.receiveAt(0,1);d.advance(f);
   const before=JSON.stringify(d.state());reject(()=>d.write(C,8),'pending guard');
   ck(JSON.stringify(d.state())===before,'rejected transition atomic');
   d.read(S);d.read(D);d.write(C,0);d.write(B,baud^1);
   ck(d.read(B)===(baud^1)&&d.read(C)===0,'idle change');
   d.write(C,12);d.read(S);d.write(D,2);d.receiveAt(f,3);d.reset();
   ck(d.read(B)===((baud^1)&7)&&d.read(C)===0&&d.read(S)===192,'reset');
   ck(d.resets[0].queuedRx===1&&d.discarded.length===2,'pending cancellation');
   d.advance(10*f);ck(d.completed.length===0&&d.read(S)===192,'no stale event');cases++;
  }
  {
   const d=fresh();d.write(C,12);d.read(S);d.write(D,7);
   d.write(C,4);const before=JSON.stringify(d.state());reject(()=>d.write(C,12),'drain guard');
   ck(JSON.stringify(d.state())===before,'failed enable atomic');
   d.advance(f);ck(d.completed.length===1&&d.read(S)===192,'drain ends');
   d.write(C,12);d.advance(2*f);ck(d.completed.length===2,'new preamble');cases++;
  }
 }
 return {checks,cases,baudConfigurations:32};
}
console.log(JSON.stringify(verifySciComposed(),null,2));
