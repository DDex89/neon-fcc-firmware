// Synthetic instruction-boundary scheduler. COP wins before the next OC1 admission.
// No asynchronous reset, oscillator startup, STOP or unmasked WAIT arbitration.
export function createUnifiedCopScheduler({cpu,initialEpoch,makeEpoch,resetSeed,interruptionOutcome}){
 let epoch=initialEpoch,offset=0;
 function boundary(){const s=epoch.snapshot();if(s.retired||s.router.now!==cpu.clock())throw Error('scheduler epoch mismatch');return s;}
 function resetIfExpired(){const s=boundary(),event=s.cop?.event;if(!event)return null;
  const cut=cpu.clock(),absolute=offset+cut,old=epoch;
  const flags=cpu.m[0x1023],mask=cpu.m[0x1022],cc=cpu.state().cc;
  const outcome=s.storage.pending?interruptionOutcome:undefined;
  const storage=old.restart(outcome);offset=absolute;epoch=makeEpoch(storage);epoch.init(cpu.m);cpu.resetCPU('cop',resetSeed);
  return {kind:'reset',event,cut,absolute,flags,mask,cc,old};
 }
 return {
  current:()=>epoch,offset:()=>offset,
  step(){const reset=resetIfExpired();if(reset)return reset;if(cpu.getPowerMode()!=='running')throw Error('running CPU required');
   const vector=epoch.admit(cpu);if(vector===null)cpu.tick();return resetIfExpired()??{kind:vector===null?'instruction':'irq',vector};},
  advanceMaskedWait(limit){const reset=resetIfExpired();if(reset)return reset;
   if(cpu.getPowerMode()!=='wait'||!(cpu.state().cc&16)||!Number.isSafeInteger(limit)||limit<=0)throw Error('positive masked WAIT required');
   const s=boundary(),n=Math.min(limit,s.cop?s.cop.deadline-cpu.clock():limit);cpu.advanceWait(n);return resetIfExpired()??{kind:'wait',cycles:n};}
 };
}
