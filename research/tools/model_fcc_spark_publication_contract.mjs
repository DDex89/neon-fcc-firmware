// Abstract transaction contract only. No firmware, no assigned RAM/ROM.
// A separate spark validity lifecycle is required; fuel dirty may clear independently.
function model(){
const stats={cases:0,observations:0,rejected:0,neutral:0,trimmed:0,sharedDirtyFalseAllow:0,unmaskedTorn:0,maskedTorn:0},issues=[];
const verify=(v,x)=>{stats.observations++;if(!v)issues.push(x)};
for(let old of [[16,12],[20,22],[127,127],[128,132]])for(let next of [[18,14],[23,25],[126,127],[129,128]])for(let initialLive of [false,true])for(let invalidAt of [-1,0,1,2,3,4])for(let recoverAt of [-1,0,1,2,3,4])for(let fuelClearAt of [-1,0,1,2,3,4]){
 if(invalidAt===recoverAt&&invalidAt!==-1)continue;
 let live=initialLive,pub=old.slice(),eligible=initialLive,stage=null,stageOK=false,dirty=!live,gen=0,pubGen=0,stageGen=null;
 for(let step=0;step<5;step++){
  if(invalidAt===step){live=false;dirty=true;eligible=false;stageOK=false;gen++}
  if(recoverAt===step)live=true;
  if(fuelClearAt===step)dirty=false;
  if(step===0){stageOK=live;stageGen=gen}
  if(step===1)stage=next.slice();
  if(step===2){if(live&&stageOK){pub=stage.slice();eligible=true;pubGen=stageGen}else{stats.rejected++;eligible=false}}
  const use=live&&eligible,actual=pub[use?1:0];verify(!use||pubGen===gen,{step,old,next,initialLive,invalidAt,recoverAt,fuelClearAt,live,eligible,gen,pubGen});
  verify(actual===pub[use?1:0],"selection");
  if(step===3){stats[use?"trimmed":"neutral"]++;if(live&&!dirty&&!eligible)stats.sharedDirtyFalseAllow++}
 }
 stats.cases++;
 for(let cut=0;cut<=2;cut++){
  let data=next.slice(0,cut).concat(old.slice(cut)),torn=data.join()!==old.join()&&data.join()!==next.join();stats.unmaskedTorn+=+torn;
  if(cut!==1){stats.maskedTorn+=+torn;verify(!torn,"masked publication boundary")}
 }
}
return {stats,issues:issues.slice(0,8),issueCount:issues.length}
}
const result=model();console.log(JSON.stringify(result,null,2));if(result.issueCount||!result.stats.sharedDirtyFalseAllow||result.stats.maskedTorn)process.exitCode=2;
