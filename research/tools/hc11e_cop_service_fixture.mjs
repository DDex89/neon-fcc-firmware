// Offline normal-mode COPRST service, with explicit enabled/rate/phase assumptions.
// Register writes commit at instruction end; timeout wins same-boundary tie (fixture policy).
// No CONFIG/OPTION implementation, invalid key silicon behavior, or physical timing.
export function createCopServiceFixture({rate,phaseOffset}) {
  if (!Number.isInteger(rate)||rate<0||rate>3||!Number.isInteger(phaseOffset)||phaseOffset<0||phaseOffset>=32768) throw RangeError('explicit rate and phase required');
  const interval=32768*[1,4,16,64][rate]+phaseOffset;
  let now=0,deadline=interval,armed=false,event=null,queued=null,services=[];
  return {
    write(p,v){
      if(p!==0x103a)return false;
      if(event)throw Error('COP expired; host reset required');
      if(queued!==null)throw Error('one COP byte per boundary');
      if(v!==0x55&&v!==0xaa)throw Error('unsupported COP key');
      if((v===0x55&&armed)||(v===0xaa&&!armed))throw Error('unsupported COP key order');
      queued=v;return true;
    },
    afterCycles(_m,end,cost){
      if(!Number.isSafeInteger(end)||!Number.isSafeInteger(cost)||cost<0||end-cost!==now)throw Error('COP clock discontinuity');
      if(queued!==null&&cost===0)throw Error('COP write requires positive boundary');
      if(event===null&&end>=deadline)event={cause:'cop',at:deadline,observed:end};
      now=end;
      if(queued!==null){
        if(!event){if(queued===0x55)armed=true;else {armed=false;services.push(end);deadline=end+interval;}}
        queued=null;
      }
    },
    state(){return {now,deadline,armed,event:event&&{...event},services:[...services],queued};}
  };
}
