// Directed fixed-priority OC1 host boundary adapter for the existing unified epoch.
import {pendingVector} from './probe_fcc_audited_timing.mjs';
export function attachUnifiedOc1Admission(epoch){
 let memory=null;
 function live(cpu){const s=epoch.snapshot();if(s.retired||memory===null||cpu.m!==memory||cpu.clock()!==s.router.now)throw Error('inactive or mismatched IRQ epoch');if(s.cop?.event)throw Error('COP RESET arbitration outside OC1 adapter');}
 function pending(cpu){live(cpu);const v=pendingVector(memory,cpu.state().cc);if(v!==null&&v!==0xffe8)throw Error('only OC1 admission qualified');return v;}
 return {...epoch,
  init(m){epoch.init(m);memory=m;},
  write(p,v,m){if(p===0x103c)throw Error('HPRIO write outside fixed-priority scope');return epoch.write(p,v,m);},
  pending,
  admit(cpu){const v=pending(cpu);if(v===null||cpu.isIRQDeferred())return null;if(cpu.getPowerMode()!=='running')throw Error('running CPU required');if(!cpu.enterInterrupt(v))throw Error('OC1 admission rejected');return v;}
 };
}
