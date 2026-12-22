"use strict";
// Independent output-accounting checks; no firmware execution or device access.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
function verify(report, manifest, hashes) {
  let assertions=0;
  function eq(a,b,label){assertions++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+": expected "+JSON.stringify(b)+", got "+JSON.stringify(a));}
  const v=manifest.verified,c=report.core,h=report.history,s=c.sections;
  eq(manifest.schema,1,"manifest schema");
  eq(manifest.status,"PASS","manifest status");
  eq(manifest.newNativeCoverage,0,"manifest native coverage");
  for(const f of ["run.cjs","historical.cjs","run_all.cjs"])eq(hashes[f],manifest.scripts[f],"Git blob "+f);
  eq(report.status,"PASS","report status");
  eq(report.source.pin,manifest.sourcePin,"source pin");
  eq(c.schema,1,"core schema");
  eq(["full","quick"].includes(c.mode),true,"mode");
  const full=c.mode==="full", omitted=2*2*256**3+1;
  eq(c.assertions,manifest.coreAssertions-(full?0:omitted),"core assertion count");
  eq(h.checks,manifest.historicalSummaryAssertions,"historical summary count");
  eq(h.idealMaps.comparisons,manifest.historicalIdealMapComparisons,"historical map count");
  eq(h.idealCurves.comparisons,manifest.historicalIdealCurveComparisons,"historical curve count");
  eq([s.bytes.bytes,s.bytes.diffs,s.bytes.changed],[v.bytesPerVariant,v.differingBytes,v.changedSpans],"byte spans");
  eq(s.curves.mismatch,v.roundedIdealDifferences,"rounded ideal differences");
  eq(s.maps.scalingChanges,v.axisScalingChanges,"axis scaling");
  eq(s.coordinates.map(x=>x.delta),v.coldCoordinateDifferences,"cold coordinates");
  eq(s.thermal.map(x=>x.changed),[v.heatChanged,v.heatChanged],"heat changes");
  eq(s.thermal.map(x=>x.capped),[v.heatCapped,v.heatCapped],"heat cap");
  eq(s.thermal.map(x=>x.upper),v.warmupBounds,"warmup bounds");
  if(full)eq(s.factors.map(x=>x.delta),v.factorPairedDifferences,"factor differences");
  else eq(s.factors.status,"SKIPPED","quick factor status");
  eq(s.joint.map(x=>x.range),v.jointBounds,"joint bounds");
  eq([h.inventory.maps,h.inventory.groups],[v.aisInventory,v.aisGroups],"AIS inventory");
  eq(h.idealMaps.rows.map(x=>x.diff),v.idealMapDifferences,"ideal map differences");
  eq(["single","order","nearest","tie"].map(k=>h.idealMaps.sensitivity[k]),v.roundingSensitivity,"rounding sensitivity");
  eq(h.idealCurves.initial15Differences,v.idealCurveDifferences,"curve differences");
  eq(h.idealCurves.baschgDiff,v.baschgIdealDifferences,"BASCHG differences");
  return {status:"PASS",mode:c.mode,reportChecks:assertions,replayedCoreAssertions:c.assertions,historicalSummaryAssertions:h.checks,historicalIdealMapComparisons:h.idealMaps.comparisons,historicalIdealCurveComparisons:h.idealCurves.comparisons,newNativeCoverage:0,newMathematicalCoverage:0};
}
function sample(m,mode){
 const v=m.verified;
 return {status:"PASS",source:{pin:m.sourcePin},core:{schema:1,mode,assertions:m.coreAssertions-(mode==="quick"?2*2*256**3+1:0),sections:{bytes:{bytes:v.bytesPerVariant,diffs:v.differingBytes,changed:v.changedSpans},curves:{mismatch:v.roundedIdealDifferences},maps:{scalingChanges:v.axisScalingChanges},coordinates:v.coldCoordinateDifferences.map(delta=>({delta})),thermal:v.warmupBounds.map(upper=>({upper,changed:v.heatChanged,capped:v.heatCapped})),factors:mode==="quick"?{status:"SKIPPED"}:v.factorPairedDifferences.map(delta=>({delta})),joint:v.jointBounds.map(range=>({range}))}},history:{checks:m.historicalSummaryAssertions,inventory:{maps:v.aisInventory,groups:v.aisGroups},idealMaps:{comparisons:m.historicalIdealMapComparisons,rows:v.idealMapDifferences.map(diff=>({diff})),sensitivity:Object.fromEntries(["single","order","nearest","tie"].map((k,i)=>[k,v.roundingSensitivity[i]]))},idealCurves:{comparisons:m.historicalIdealCurveComparisons,initial15Differences:v.idealCurveDifferences,baschgDiff:v.baschgIdealDifferences}}};
}
function selfTest(m){
 let positive=0,negative=0;
 for(const mode of ["full","quick"]){verify(sample(m,mode),m,m.scripts);positive++;}
 const mutations=[r=>r.status="FAIL",r=>r.source.pin="wrong",r=>r.core.assertions++,r=>r.core.sections.bytes.bytes=638,r=>r.core.sections.joint[0].range=[269,406],r=>r.core.sections.thermal[0].upper++,r=>r.history.idealMaps.comparisons--,r=>r.history.idealMaps.sensitivity.tie++,r=>r.core.mode="quick"];
 for(const mutate of mutations){const r=sample(m,"full");mutate(r);let rejected=false;try{verify(r,m,m.scripts);}catch(e){rejected=true;}if(!rejected)throw Error("negative control accepted");negative++;}
 let rejected=false;try{verify(sample(m,"full"),m,{...m.scripts,"run.cjs":"wrong"});}catch(e){rejected=true;}if(!rejected)throw Error("bad hash accepted");negative++;
 return {status:"PASS",syntheticPositive:positive,syntheticRejected:negative,newNativeCoverage:0,newMathematicalCoverage:0};
}
function gitBlob(f){const b=fs.readFileSync(path.join(__dirname,f));return crypto.createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex");}
try {
 const m=JSON.parse(fs.readFileSync(path.join(__dirname,"results-session.json"),"utf8"));
 const args=process.argv.slice(2);
 if(args.length!==1)throw Error("Usage: node verify_report.cjs <report.json|--self-test>");
 const result=args[0]==="--self-test"?selfTest(m):verify(JSON.parse(fs.readFileSync(args[0],"utf8").replace(/^\uFEFF/,"")),m,Object.fromEntries(Object.keys(m.scripts).map(f=>[f,gitBlob(f)])));
 console.log(JSON.stringify(result,null,2));
} catch(e){console.error(JSON.stringify({status:"FAIL",error:e.message}));process.exitCode=1;}
