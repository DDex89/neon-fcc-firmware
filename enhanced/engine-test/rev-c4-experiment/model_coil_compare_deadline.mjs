// Arithmetic only: fixed prior compare, ideal /4 timer, no intervening reschedule. Coincident compare/write is ambiguous.
function compareSweep(){
 let cases=0,early=0,exact=0,late=0,errors=0;
 for(let c=0;c<256;c++)for(let old of [0,1,0x7fff,0xff00,0xffff])for(let write of [104,123,130,132])for(let q of [-2,-1,0,1,2]){
 let delta=1500+8*c,target=(old+delta)&65535,latency=4*delta-write+q,at=latency+write,tick=(old+Math.floor(at/4))&65535,offset=(target-tick)&65535,remaining=offset*4-(at%4);
 cases++;if(q<0){early++;if(remaining!==-q)errors++;}else if(!q){exact++;if(tick!==target)errors++;}else{late++;let next=offset===0?262144-(at%4):remaining;if(next!==262144-q)errors++;}
 }
 return {cases,early,exact,late,errors,deltaTicks:[1500,3540],earliestStrictStartBudget:6000-132-1,latestStrictStartBudget:14160-132-1};
}
console.log(JSON.stringify(compareSweep(),null,2));
