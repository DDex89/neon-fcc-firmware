import {sciConfigured} from './fcc_sci_configured_model.mjs';
export function verifySciConfig(){
 let checks=0,cases=0;
 const ck=(v,m)=>{checks++;if(!v)throw Error(m)};
 const reject=(fn,m)=>{let fail=false;try{fn()}catch{fail=true}ck(fail,m)};
 const B=0x102b,C1=0x102c,C2=0x102d,S=0x102e,D=0x102f;
 const rates=Array.from({length:32},(_,i)=>((i>>3)<<4)|(i&7));
 for(const from of rates)for(const to of rates){
  const d=sciConfigured({baud:from});
  ck(d.read(B)===from&&d.read(C1)===0&&d.read(C2)===0&&d.read(S)===192,'initial state');
  d.write(B,to);ck(d.read(B)===to,'idle BAUD change');
  const f=160*[1,3,4,13][to>>4]*2**(to&7);
  ck(d.state().frame===f,'frame rate');
  reject(()=>d.write(D,1),'TX disabled');reject(()=>d.receiveAt(0,1),'RX disabled');
  d.write(C2,12);ck(d.read(C2)===12&&d.preambles[0].end===f,'enable preamble');
  reject(()=>d.write(D,1),'early write model guard');
  d.advance(f);d.read(S);d.write(D,85);
  if(from!==to)reject(()=>d.write(B,from),'busy reconfiguration guard');
  d.advance(2*f);ck(d.tx.length===1&&d.tx[0].value===85&&d.tx[0].end-d.tx[0].start===f,'transfer');
  d.receiveAt(2*f,170);d.advance(3*f);
  ck(d.read(S)===224&&d.read(D)===170&&d.read(S)===192,'RX');
  d.reset();ck(d.read(B)===(to&7)&&d.read(C2)===0&&d.read(S)===192,'reset retains SCR');
  ck(d.state().now===3*f&&d.tx.length===1,'monotonic reset and log');
  cases++;
 }
 for(const baud of rates){
  const d=sciConfigured({baud}),f=d.state().frame;
  d.write(C2,12);d.advance(f);d.read(S);d.write(D,1);d.read(S);d.write(D,2);
  d.receiveAt(f,3);d.reset();
  ck(d.resets[0].abandonedTx===2&&d.resets[0].abandonedRx===1,'reset pending work');
  d.advance(4*f);ck(d.tx.length===0&&d.read(S)===192,'no stale events');
  reject(()=>d.write(C1,16),'9-bit unsupported');reject(()=>d.write(C2,128),'IRQ configuration unsupported');reject(()=>d.write(B,128),'test bit unsupported');
 }
 return {checks,cases,resetCases:32};
}
console.log(JSON.stringify(verifySciConfig(),null,2));
