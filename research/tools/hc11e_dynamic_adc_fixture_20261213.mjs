// Opt-in finite ADC wrapper for offline HC11 device fixtures only.
// Preserve the base timer/IRQ implementation; no changes to shared source.
// The provider supplies a complete raw-byte row at ADCTL write time.
// Timing follows the pinned synthetic fixture, not a silicon measurement.
const ADCTL=0x1030,ADR1=0x1031,ADR4=0x1034;
const byte=v=>Number.isInteger(v)&&v>=0&&v<=255;
const copy=x=>JSON.parse(JSON.stringify(x));
export function attachDynamicAdc(base,provider){
 if(typeof provider!=='function')throw Error('explicit ADC provider required');
 let queued=null,pending=null,generation=0;
 const conversions=[],aborts=[],early=[],captures=[];
 const owned=p=>p>=ADCTL&&p<=ADR4;
 return {...base,conversions,aborts,early,
  read(p,m){
   if(!owned(p))return base.read(p,m);
   if(p>=ADR1&&pending&&p-ADR1>=pending.done&&early.length<100)
    early.push({clock:base.stats().clock,p,done:pending.done,control:pending.control,age:base.stats().clock-pending.start});
   return undefined;
  },
  write(p,v,m){
   if(!owned(p))return base.write(p,v,m);
   if(p!==ADCTL)return true;
   if(!byte(v)||(v&~0x17))throw Error('unsupported finite ADCTL');
   if(queued)throw Error('one ADCTL write per boundary');
   const mux=m[0x400]&3,at=base.stats().clock;
   const request=Object.freeze({generation:generation+1,control:v,mux,at});
   const row=provider(request);
   if(!Array.isArray(row)||row.length!==8||!Array.from(row).every(byte))throw Error('ADC provider must return eight raw bytes');
   const channels=Array.from(row),values=v&16?channels.slice(v&4,(v&4)+4):Array(4).fill(channels[v&7]);
   queued={control:v,mux,values};
   generation++;
   captures.push({...request,channels,values:[...values]});
   m[p]=v;
   return true;
  },
  afterCycles(m,end,cost,ev){
   base.afterCycles(m,end,cost,ev);
   if(pending){
    while(pending.done<4&&end>=pending.start+32*(pending.done+1)){
     m[ADR1+pending.done]=pending.values[pending.done];pending.done++;
    }
    if(pending.done===4){
     m[ADCTL]=pending.control|128;
     conversions.push({control:pending.control,mux:pending.mux,start:pending.start,finish:pending.start+128,observed:end});
     pending=null;
    }
   }
   if(queued){
    if(pending)aborts.push({clock:end,control:pending.control,done:pending.done});
    pending={...queued,start:end+1,done:0};m[ADCTL]=queued.control;queued=null;
   }
  },
  // Constant-time readiness of the current request; never reads stale backing bytes.
  adcAvailability(){
   const published=generation===0||queued!==null?0:(pending?.done??4);
   return {generation,queued:queued!==null,published,complete:published===4};
  },
  adcSnapshot(){return copy({generation,queued,pending,captures,conversions,aborts,early});}
 };
}
