import {resolveBoundaryInterrupt} from './hc11_boundary_arbitration.mjs';
export function auditArbitration(resolveBoundaryInterrupt){
 // Independent priority ranks derived from the printed source order.
 const vectors=[0xfff2,0xfff0,0xffee,0xffec,0xffea,0xffe8,0xffe6,0xffe4,0xffe2,0xffe0,0xffde,0xffdc,0xffda,0xffd8,0xffd6,0xfff4];
 const pselRank=[10,11,12,13,14,0,0,1,2,3,4,5,6,7,8,9];
 let cases=0,checks=0;
 const ck=(v,msg)=>{checks++;if(!v)throw Error(msg)};
 for(let psel=0;psel<16;psel++)for(let mask=0;mask<65536;mask++){
  let first=-1;
  for(let j=0;j<15;j++)if((mask>>>j)&1){first=j;break;}
  const promoted=pselRank[psel];
  const expectedMaskable=(mask&(1<<promoted))?vectors[promoted]:first<0?null:vectors[first];
  for(const cc of [0,16,64,80])for(const deferred of [false,true]){
   const expected=mask>=32768&&!(cc&64)?0xfff4:(cc&16)||deferred?null:expectedMaskable;
   cases++;ck(resolveBoundaryInterrupt({pendingMask:mask,psel,cc,deferred})===expected,"priority/mask mismatch "+[mask,psel,cc,deferred]);
  }
 }
 for(const args of [{pendingMask:-1},{pendingMask:65536},{pendingMask:1,psel:16},{pendingMask:1,cc:256},{pendingMask:1,deferred:1}]){
  let bad=false;try{resolveBoundaryInterrupt(args)}catch(e){bad=e instanceof RangeError;}
  ck(bad,"invalid input not rejected");
 }
 return {cases,checks,failures:0};
}

console.log(JSON.stringify(auditArbitration(resolveBoundaryInterrupt),null,2));
