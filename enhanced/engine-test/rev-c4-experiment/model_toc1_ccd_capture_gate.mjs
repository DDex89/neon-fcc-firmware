// Synthetic phase sensitivity; not a crank waveform or full ECU simulation.
function sweep(){
 let rows=[];
 for(let rpm of [5500,6000,6600])for(let [iso,gate,end] of [[16,3203,3897],[17,3264,3958]]){
  // 180 degree repeated group; assume edge phases 0/20/40/60.
  let period=60*2e6/rpm/2,edges=[0,20,40,60].map(d=>d/180*period);
  let n=0,noBeforeGate=0,edgeAfterGate=0,noThroughEnd=0,firstShort=0;
  for(let start=0;start<period;start++){
   let next=Math.min(...edges.map(e=>e>start?e-start:e+period-start));
   n++;if(next>gate+7){noBeforeGate++;if(next<=end)edgeAfterGate++;else noThroughEnd++;}
   if(next<=gate)firstShort++;
  }
  rows.push({rpm,iso,period,n,noBeforeGate,edgeAfterGate,noThroughEnd,firstShort,
   uncertain:n-noBeforeGate-firstShort,latestEnd:end,gateStart:gate,gateEnd:gate+7});
 }
 return rows;
}
console.log(JSON.stringify(sweep(),null,2));
