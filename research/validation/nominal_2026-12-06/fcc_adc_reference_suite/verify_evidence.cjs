"use strict";
// Offline evidence identity check. Does not execute or import ECU code.
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const id="FCC-stock/S01/ADC-CONSUMER-REFERENCE-SUITE-20261206";
const pins={
  "results-session.json": "e2379fc100b4be871ed15792ce53b67a4899e024",
  "run.cjs": "6b8a5efae660a7286f5e40919160266de9caf229",
  "historical.cjs": "e3c43e1ec8200cc591249f61054dfb8a20d0b50b",
  "run_all.cjs": "98fad24c6319e01bbd36d7019409f56038dafe59"
};
function verify(evidence,blobs,registry,markdown) {
 const checks=[];
 const check=(name,ok)=>checks.push({name,pass:!!ok});
 for(const [name,sha] of Object.entries(pins)) check("blob:"+name,blobs[name]===sha);
 for(const name of ["run.cjs","historical.cjs","run_all.cjs"]) check("manifest:"+name,evidence.scripts?.[name]===blobs[name]);
 check("source pin",evidence.sourcePin==="69cebe5d65e113567a6f4571d387de5dc44c3cce");
 check("historical counts",evidence.coreAssertions===69307478 && evidence.historicalSummaryAssertions===45 && evidence.historicalIdealMapComparisons===524288 && evidence.historicalIdealCurveComparisons===8192);
 check("historical replay only",evidence.status==="PASS" && evidence.newNativeCoverage===0 && evidence.accounting?.includes("Replays"));
 const v=evidence.verified??{};
 check("named span totals",v.namedSpans===19 && v.bytesPerVariant===595 && v.differingBytes===281 && v.changedSpans===12);
 check("AIS inventory totals",v.aisInventory===17 && v.aisGroups===8);
 const entries=(registry.researchDeltas??[]).filter(x=>x.id===id);
 check("unique JSON register entry",entries.length===1);
 check("JSON reference identity",entries[0]?.evidenceCommit==="a0102e674fdf681b0662fbc7aec584b0ba02263e");
 check("MD register entry",markdown.split("\n").filter(x=>x.startsWith("### "+id+" ")).length===1);
 return {status:checks.every(x=>x.pass)?"PASS":"FAIL",checks,coverageIncrement:0,scope:"Evidence identity and accounting only; no mathematical or native rerun"};
}
function gitBlob(bytes){return crypto.createHash("sha1").update(Buffer.from("blob "+bytes.length+"\0")).update(bytes).digest("hex");}
try {
 const names=Object.keys(pins);
 const blobs=Object.fromEntries(names.map(name=>[name,gitBlob(fs.readFileSync(path.join(__dirname,name)))]));
 const evidence=JSON.parse(fs.readFileSync(path.join(__dirname,"results-session.json"),"utf8"));
 const root=path.resolve(__dirname,"../../..");
 const registry=JSON.parse(fs.readFileSync(path.join(root,"profiles","ECU_RESEARCH_REGISTER.json"),"utf8"));
 const markdown=fs.readFileSync(path.join(root,"RESEARCH_REGISTER.md"),"utf8");
 const result=verify(evidence,blobs,registry,markdown);
 console.log(JSON.stringify(result,null,2));
 if(result.status!=="PASS")process.exitCode=1;
} catch(e){console.error(JSON.stringify({status:"FAIL",error:e.message}));process.exitCode=1;}
