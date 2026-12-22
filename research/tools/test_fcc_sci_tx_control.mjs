import {sciTxControl} from './fcc_sci_tx_control.mjs';
export function verifySciTxControl(){
 let checks=0,cases=0;
 const ck=(v,s)=>{checks++;if(!v)throw Error(s)};
 const reject=(f,s)=>{let ok=false;try{f()}catch{ok=true}ck(ok,s)};
 for(let p=0;p<4;p++)for(let r=0;r<8;r++){
  const baud=p*16+r;
  const fresh=()=>sciTxControl({baud}),f=fresh().frame;
  {
   const d=fresh();ck(d.status()===192,'reset flags');
   d.enable(true);ck(d.status()===128&&d.state().active.kind==='preamble','preamble busy');
   d.readStatus();d.writeData(0x55);ck(d.status()===0,'queued during preamble');
   reject(()=>d.writeData(0xaa),'holding full');
   d.advance(f-1);ck(d.completed.length===0&&d.status()===0,'before boundary');
   d.advance(f);ck(d.completed[0].kind==='preamble'&&d.status()===128&&d.state().active.value===0x55,'preamble completion');
   d.readStatus();d.writeData(0xaa);d.advance(2*f);
   ck(d.completed[1].value===0x55&&d.state().active.value===0xaa&&d.status()===128,'data shift');
   d.advance(3*f);ck(d.completed[2].value===0xaa&&d.status()===192,'drain');
   ck(d.completed.every((e,i)=>e.start===i*f&&e.end===(i+1)*f),'duration/order');
   cases++;
  }
  for(const stage of ['preamble','data']){
   const d=fresh();d.enable(true);
   if(stage==='data'){d.advance(f);d.readStatus();d.writeData(1)}
   d.readStatus();d.writeData(2);const before=d.completed.length;
   d.enable(false);ck(d.discarded.length===1&&d.discarded[0].value===2,'drop holding');
   ck(d.state().active.kind===stage&&!(d.status()&64),'finish active');
   reject(()=>d.enable(true),'unsupported re-enable');
   const end=d.state().active.end;d.advance(end);
   ck(d.completed.length===before+1&&d.status()===192&&!d.state().enabled,'disabled drain complete');
   d.advance(end+f);ck(d.completed.length===before+1,'no stale data');
   d.enable(true);ck(d.state().active.kind==='preamble','new preamble');
   cases++;
  }
  for(const stage of ['preamble','data']){
   const d=fresh();d.enable(true);
   if(stage==='data'){d.advance(f);d.readStatus();d.writeData(1)}
   d.readStatus();d.writeData(2);const before=d.completed.length;
   d.reset();ck(d.status()===192&&!d.state().enabled&&d.state().active===null&&d.state().holding===null,'reset');
   ck(d.discarded.length===2,'reset discards both');
   d.advance(4*f);ck(d.completed.length===before,'reset cancels events');
   cases++;
  }
  {
   const d=fresh();d.enable(true);d.advance(f);d.enable(false);
   ck(d.status()===192&&!d.state().enabled,'idle disable');
   reject(()=>d.writeData(1),'disabled write');
   d.enable(true);d.advance(2*f);reject(()=>d.writeData(1),'unarmed write');
   d.readStatus();d.writeData(1);d.advance(3*f);
   ck(d.completed.at(-1).value===1,'re-enabled transfer');cases++;
  }
 }
 return {checks,cases,baudConfigurations:32};
}
console.log(JSON.stringify(verifySciTxControl(),null,2));
