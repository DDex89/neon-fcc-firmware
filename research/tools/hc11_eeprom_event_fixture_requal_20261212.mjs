// Offline host-supplied synthetic outcome lifecycle. Not a programming algorithm.
import {createBprotReadonly} from './hc11e_bprot_readonly_fixture_requal_20261212.mjs';
const byte=v=>Number.isInteger(v)&&v>=0&&v<=255;
export function createEepromEvent({configSeed,eeprom,pprogWritePolicy='reject'}){
  if(!['reject','idle-zero'].includes(pprogWritePolicy))throw Error('invalid PPROG write policy');
  const map=createBprotReadonly({configSeed,eeprom}),bytes=map.snapshot();
  let now=0,pending=null,last=null,retired=false,zeroWrites=0,lastZeroAt=null;
  const active=()=>{if(retired)throw Error('retired epoch');};
  return {
    read(p){return map.state().visible&&p>=0xb600&&p<=0xb7ff?bytes[p-0xb600]:map.read(p);},
    write(p,v){
      active();
      // Reset-state control only: no latch/voltage/erase mode, no programming.
      // Host-scheduled synthetic outcomes remain a separate explicit lifecycle.
      if(p===0x103b&&pprogWritePolicy==='idle-zero'&&v===0){
        if(pending!==null||map.state().pending!==null)throw Error('PPROG idle-zero requires idle storage');
        zeroWrites++;lastZeroAt=now;return true;
      }
      return map.write(p,v);
    },
    schedule({offset,duration,outcome}){
      active();if(pending)throw Error('event pending');
      if(!Number.isInteger(offset)||offset<0||offset>=512||!Number.isSafeInteger(duration)||duration<=0||!Number.isSafeInteger(now+duration)||!byte(outcome))throw Error('invalid event');
      if(!map.state().visible||map.protected(0xb600+offset))throw Error('event admission denied');
      pending={offset,deadline:now+duration,outcome};
    },
    afterCycles(m,end,cost){
      active();map.afterCycles(m,end,cost);now=end;
      if(pending&&now>=pending.deadline){bytes[pending.offset]=pending.outcome;last={kind:'completed',...pending,observed:now};pending=null;}
    },
    restart(interruption){
      active();if(pending?!byte(interruption):interruption!==undefined)throw Error('explicit interruption outcome only while pending');
      const next=bytes.slice();if(pending)next[pending.offset]=interruption;
      const child=createEepromEvent({configSeed,eeprom:next,pprogWritePolicy});retired=true;return child;
    },
    state(){return {now,pending:pending&&{...pending},last:last&&{...last},retired,map:map.state(),...(pprogWritePolicy==='idle-zero'?{pprogIdleZero:{zeroWrites,lastZeroAt}}:{})};},
    snapshot(){return bytes.slice();}
  };
}
