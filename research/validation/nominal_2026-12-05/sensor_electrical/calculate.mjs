// Ideal circuit arithmetic only. No ECU hardware/firmware execution.
function calculate() {
  const refs=[4.75,5,5.25],loads=[100000,1000000,Infinity], endpoints=[], records=[];
  let checks=0, maxResidual=0, maxThevenin=0;const errors={};
  function check(cond){checks++;if(!cond)throw Error("reference check failed");}
  for(const vref of refs)for(const load of loads){
    let prev=-Infinity,maxErr=0;
    for(let i=0;i<=100;i++){
      const bottom=560+5000*i/100,top=560+5000*(100-i)/100;
      const ideal=vref*bottom/(top+bottom),rth=top*bottom/(top+bottom);
      const v=ideal/(1+rth/load);
      const independent=(vref/top)/(1/top+1/bottom+(Number.isFinite(load)?1/load:0));
      const residual=Math.abs(v-independent);
      check(residual<1e-12);check(v>prev);check(v<=ideal+1e-12);prev=v;
      maxResidual=Math.max(maxResidual,residual);maxThevenin=Math.max(maxThevenin,rth);maxErr=Math.max(maxErr,ideal-v);
      records.push({vref,load:Number.isFinite(load)?load:"unloaded",position_pct:i,voltage_v:v,ideal_v:ideal,rthevenin_ohm:rth});
    }
    errors[`${vref}V/${load}`]=maxErr*1000;
    endpoints.push({vref,load:Number.isFinite(load)?load:"unloaded",min_v:records.at(-101).voltage_v,max_v:records.at(-1).voltage_v});
  }
  const ectIat=Array.from({length:101},(_,i)=>({position_pct:i,resistance_ohm:220+100000*i/100}));
  for(let i=0;i<ectIat.length;i++){check(ectIat[i].resistance_ohm>=220&&ectIat[i].resistance_ohm<=100220);if(i)check(ectIat[i].resistance_ohm>ectIat[i-1].resistance_ohm)}
  return {checks,tpsPoints:records.length,resistancePoints:ectIat.length,maxResidual,maxThevenin,errors,endpoints,records,ectIat};
}
console.log(JSON.stringify(calculate(),null,2));
