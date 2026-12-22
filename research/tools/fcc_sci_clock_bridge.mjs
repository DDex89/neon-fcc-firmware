// Compose the existing timer and fixed-BAUD character-level SCI models.
// No serial interrupt arbitration; byte accesses use existing CPU boundary convention.
export function attachSci(timer,sci){
 const owned=p=>p===0x102e||p===0x102f;
 return {...timer,
  read(p,m){return owned(p)?sci.read(p):timer.read(p,m)},
  write(p,v,m){return owned(p)?sci.write(p,v):timer.write(p,v,m)},
  afterCycles(m,end,cost,ev){
   timer.afterCycles(m,end,cost,ev);sci.advance(end);
   if(timer.stats().clock!==sci.state().now)throw Error('peripheral clock divergence');
  }
 };
}
