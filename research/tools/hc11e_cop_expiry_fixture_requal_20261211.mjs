// Offline expiry-only model. Rate and phase are explicit host inputs.
// No CONFIG, service sequence, oscillator startup or silicon timing claim.
export function createCopExpiryFixture({rate,phaseOffset}) {
  if (!Number.isInteger(rate)||rate<0||rate>3||!Number.isInteger(phaseOffset)||phaseOffset<0||phaseOffset>=32768) throw RangeError('invalid COP seed');
  const deadline=32768*[1,4,16,64][rate]+phaseOffset;
  let now=0,event=null;
  return {
    afterCycles(_m,end,cost) {
      if (!Number.isSafeInteger(end)||!Number.isSafeInteger(cost)||cost<0||end-cost!==now) throw Error('COP clock discontinuity');
      now=end;
      if (!event&&now>=deadline) event={cause:'cop',at:deadline,observed:now};
    },
    state(){return {now,deadline,event:event&&{...event}};}
  };
}
