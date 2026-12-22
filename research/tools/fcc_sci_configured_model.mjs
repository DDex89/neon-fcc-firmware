// Conservative offline SCI configuration wrapper for classic HC11E, 8N1.
// Idle-only reconfiguration; unsupported modes fail closed, not hardware predictions.
import {sciTimed,sciBitCycles} from './fcc_sci_timed_model.mjs';
export function sciConfigured({baud=0,clock=0}={}){
 sciBitCycles(baud);
 let now=clock,control=0,preambleEnd=clock,dev=sciTimed({baud,clock});
 const tx=[],resets=[],preambles=[];
 let copied=0;
 function drain(){while(copied<dev.tx.length)tx.push(dev.tx[copied++]);}
 function advance(end){dev.advance(end);now=end;drain();}
 function idle(){const s=dev.state();return !s.shift&&s.holding===null&&!s.queuedRx&&!(s.flags&0x2e)&&now>=preambleEnd;}
 function recreate(){dev=sciTimed({baud,clock:now});copied=0;}
 function read(p){
  if(p===0x102b)return baud;
  if(p===0x102c)return 0; // selected 8N1 subset, indeterminate ninth bits not modeled
  if(p===0x102d)return control;
  return dev.read(p);
 }
 function write(p,v){
  if(!Number.isInteger(v)||v<0||v>255)throw Error('byte required');
  if(p===0x102b){
   sciBitCycles(v);
   if(v!==baud){if(!idle())throw Error('BAUD change outside idle subset');baud=v;recreate();}
   return true;
  }
  if(p===0x102c){if(v!==0)throw Error('unsupported SCCR1 mode');return true;}
  if(p===0x102d){
   if(v&~0x0c)throw Error('unsupported SCCR2 mode');
   if(v!==control&&!idle())throw Error('control change outside idle subset');
   if((v&8)&&!(control&8)){preambleEnd=now+10*sciBitCycles(baud);preambles.push({start:now,end:preambleEnd});}
   control=v;return true;
  }
  if(p===0x102f){
   if(!(control&8)||now<preambleEnd)throw Error('TX outside enabled post-preamble subset');
   return dev.write(p,v);
  }
  if(p===0x102e)return true; // read-only status
  return false;
 }
 function receiveAt(start,value,errors=0){if(!(control&4))throw Error('RX disabled in selected subset');dev.receiveAt(start,value,errors);}
 function reset(){
  drain();const s=dev.state();
  resets.push({at:now,abandonedTx:Number(!!s.shift)+Number(s.holding!==null),abandonedRx:s.queuedRx,unreadRx:!!(s.flags&32)});
  baud&=7;control=0;preambleEnd=now;recreate();
 }
 return {read,write,advance,receiveAt,reset,tx,resets,preambles,
  afterCycles(_m,end){advance(end)},
  state:()=>({...dev.state(),baud,control,preambleEnd,bit:sciBitCycles(baud),frame:10*sciBitCycles(baud)})};
}
