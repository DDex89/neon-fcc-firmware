// M68HC11E Rev 5.1, section 5.4 and table 5-3.
// Input is a snapshot of locally enabled, already-pending CPU sources.
// This resolver does not sample pins, mutate flags, or model late arbitration.
const priority=Object.freeze(Array.from({length:15},(_,i)=>0xfff2-2*i));
const promoted=Object.freeze([0xffde,0xffdc,0xffda,0xffd8,0xffd6,0xfff2,0xfff2,0xfff0,0xffee,0xffec,0xffea,0xffe8,0xffe6,0xffe4,0xffe2,0xffe0]);
export function resolveBoundaryInterrupt({pendingMask,psel=6,cc=0,deferred=false}){
 if(!Number.isInteger(pendingMask)||pendingMask<0||pendingMask>65535)throw RangeError("pendingMask");
 if(!Number.isInteger(psel)||psel<0||psel>15)throw RangeError("psel");
 if(!Number.isInteger(cc)||cc<0||cc>255||typeof deferred!=="boolean")throw RangeError("CPU mask state");
 if((pendingMask&0x8000)&&!(cc&0x40))return 0xfff4;
 if((cc&0x10)||deferred)return null;
 const p=promoted[psel],i=priority.indexOf(p);
 if(pendingMask&(1<<i))return p;
 for(let j=0;j<15;j++)if(pendingMask&(1<<j))return priority[j];
 return null;
}

// Applies a single, already-sampled boundary. Local pending flags remain caller-owned.
// STOP permits only the external wake sources. Oscillator restart is outside this API.
export function serviceBoundaryInterrupt(cpu,pendingMask,psel=6){
 const {cc}=cpu.state(),deferred=cpu.isIRQDeferred(),mode=cpu.getPowerMode();
 // Validate even if STOP filters the pending set.
 let vector=resolveBoundaryInterrupt({pendingMask,psel,cc,deferred});
 if(mode==="stop"){
  if((pendingMask&0x8000)&&(cc&0x40)){
   cpu.enterInterrupt(0xfff4);
   return {vector:null,woke:cpu.getPowerMode()==="running"};
  }
  vector=resolveBoundaryInterrupt({pendingMask:pendingMask&0x8001,psel,cc,deferred});
 }
 if(vector===null)return {vector:null,woke:false};
 if(!cpu.enterInterrupt(vector))throw Error("CPU admission disagrees with boundary resolver");
 return {vector,woke:mode!=="running"};
}
