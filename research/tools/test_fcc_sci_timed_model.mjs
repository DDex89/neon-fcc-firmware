import {sciBitCycles,sciTimed} from './fcc_sci_timed_model.mjs';
export function verifySciTimed(){
 let checks=0;
 function ck(ok,label){checks++;if(!ok)throw Error(label)}
 function rejects(fn,label){let caught=false;try{fn()}catch{caught=true}ck(caught,label)}
 const S=0x102e,D=0x102f;
 for(let p=0;p<4;p++)for(let r=0;r<8;r++){
  const baud=(p<<4)|r,expected=[16,48,64,208][p]*(2**r),s=sciTimed({baud});
  ck(sciBitCycles(baud)===expected,'divider');ck(s.frame===expected*10,'8N1');
  ck(s.read(S)===192,'reset');s.write(D,0x55);
  ck(s.read(S)===128,'shift busy register empty');s.write(D,0xaa);
  ck(s.read(S)===0,'holding busy');rejects(()=>s.write(D,0x33),'third write');
  s.advance(s.frame-1);ck(s.tx.length===0&&s.read(S)===0,'before first completion');
  s.advance(s.frame);ck(s.tx.length===1&&s.read(S)===128,'first completion');
  s.advance(2*s.frame);ck(s.tx.length===2&&s.read(S)===192,'second completion');
  ck(s.tx[0].value===0x55&&s.tx[1].value===0xaa&&s.tx[1].start===s.frame,'TX ordering');
  const x=sciTimed({baud});x.receiveAt(0,0x12);x.receiveAt(x.frame,0x34);
  x.advance(x.frame-1);ck(x.read(S)===192,'RX before completion');x.advance(x.frame);
  ck(x.read(D)===0x12&&x.state().flags===224,'data read alone');
  ck(x.read(S)===224,'RX ready');x.advance(2*x.frame);ck(x.read(S)===232,'overrun');
  ck(x.read(D)===0x12&&x.read(S)===192&&x.stats.overruns===1,'preserve unread data');
  const y=sciTimed({baud});y.receiveAt(0,0x56,6);y.advance(y.frame);
  ck(y.read(S)===230&&y.read(D)===0x56&&y.read(S)===192,'RX error flags clear');
  rejects(()=>y.advance(0),'backward time');rejects(()=>y.receiveAt(0,1),'past event');
  const z=sciTimed({baud});z.receiveAt(0,1);rejects(()=>z.receiveAt(1,2),'overlap');
  rejects(()=>z.write(D,1),'write without status');
 }
 rejects(()=>sciBitCycles(0x80),'unsupported BAUD');
 return {checks,baudConfigurations:32};
}
console.log(JSON.stringify(verifySciTimed(),null,2));
