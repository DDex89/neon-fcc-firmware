// Offline composition of character-level TX control and RX latch timing.
// Fixed 8N1; no serial IRQ, line wakeup, break or sub-bit timing.
import {sciTimed,sciBitCycles} from './fcc_sci_timed_model.mjs';
import {sciTxControl} from './fcc_sci_tx_control.mjs';
export function sciControl({baud=0,clock=0}={}){
 let now=clock,control=0,tx=sciTxControl({baud,clock}),rx=sciTimed({baud,clock});
 const completed=[],discarded=[];let txCopied=0,dropCopied=0;
 function collect(){while(txCopied<tx.completed.length)completed.push(tx.completed[txCopied++]);while(dropCopied<tx.discarded.length)discarded.push(tx.discarded[dropCopied++]);}
 function rxIdle(){const s=rx.state();return !s.queuedRx&&!(s.flags&0x2e);}
 function replace(){tx=sciTxControl({baud,clock:now});rx=sciTimed({baud,clock:now});txCopied=dropCopied=0;if(control&8)tx.enable(true);}
 function advance(end){tx.advance(end);rx.advance(end);now=end;collect();}
 function read(p){
  if(p===0x102b)return baud;
  if(p===0x102c)return 0;
  if(p===0x102d)return control;
  if(p===0x102e)return tx.readStatus()|(rx.read(p)&0x2e);
  if(p===0x102f)return rx.read(p);
 }
 function write(p,v){
  if(!Number.isInteger(v)||v<0||v>255)throw Error('byte required');
  if(p===0x102b){
   sciBitCycles(v);if(v===baud)return true;
   if(tx.state().active||!rxIdle()||control&8)throw Error('BAUD change requires disabled idle TX and empty RX');
   collect();baud=v;replace();return true;
  }
  if(p===0x102c){if(v!==0)throw Error('unsupported SCCR1');return true;}
  if(p===0x102d){
   if(v&~12)throw Error('unsupported SCCR2');
   if((v^control)&4&&!rxIdle())throw Error('RE transition with pending RX outside model');
   tx.enable(!!(v&8));control=v;collect();return true;
  }
  if(p===0x102e)return true;
  if(p===0x102f){tx.writeData(v);return true;}
  return false;
 }
 function receiveAt(start,value,errors=0){if(!(control&4))throw Error('RX disabled in model');rx.receiveAt(start,value,errors);}
 function reset(){tx.reset();collect();baud&=7;control=0;replace();}
 return {read,write,advance,receiveAt,reset,completed,discarded,afterCycles(_m,end){advance(end)},state:()=>({now,baud,control,frame:tx.frame,tx:tx.state(),rx:rx.state()})};
}
