"use strict";
// Offline batch of six previously published mathematical reference modules.
// Invoked with path to a Git clone; raw Git blobs are verified before execution.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),cp=require("node:child_process");
const files={
  "run.cjs": "6b8a5efae660a7286f5e40919160266de9caf229",
  "thermal_composition.cjs": "d1993da8f6ac005bcb60359af1f4963b8b84a3cf",
  "results-thermal-composition.json": "9545281844e2c947d9724fa14c1098cc38540418",
  "joint_warmup_reference.cjs": "518bd91a4537932ed70975b1ea1472700e8caffa",
  "results-joint-warmup.json": "eb4cdb15ffb122c809d3822acf74bd81d9ab43f8",
  "warmup_dependence.cjs": "5abeefe997a6cb1ecbf08a84e3fb46ab5002d2c6",
  "results-warmup-dependence.json": "15496056aec6ee96e6b3babd3fa501ece4b94800",
  "starting_temperature_reference.cjs": "b833aac15cb80d7f8fd076f581f9c9cd2748eb94",
  "results-starting-temperature.json": "aa2f31f5528ac150ffb3e8cd0495856302a1dec7",
  "starting_coefficients.cjs": "95e540f28d37f8733794e537c71b6e1179cb4a86",
  "results-starting-coefficients.json": "f511a437056ee422d65135d8e6f6d6a8b43f90f2",
  "start_run_selection_reference.cjs": "2468a30dbbf799ddb33db5813c79b2110619c2ed",
  "results-start-run-selection.json": "dc03c2cf9d7cd851c824df556686377344681561"
};
const items=[
  [
    "thermal_composition.cjs",
    "results-thermal-composition.json",
    1542
  ],
  [
    "joint_warmup_reference.cjs",
    "results-joint-warmup.json",
    5664
  ],
  [
    "warmup_dependence.cjs",
    "results-warmup-dependence.json",
    1590
  ],
  [
    "starting_temperature_reference.cjs",
    "results-starting-temperature.json",
    3092
  ],
  [
    "starting_coefficients.cjs",
    "results-starting-coefficients.json",
    285322
  ],
  [
    "start_run_selection_reference.cjs",
    "results-start-run-selection.json",
    895112
  ]
];
function compare(a,b,p="$"){
 if(typeof b==="number"){if(typeof a!=="number"||!Number.isFinite(a)||(Number.isInteger(b)?a!==b:Math.abs(a-b)>1e-10*Math.max(1,Math.abs(b))))throw Error("numeric mismatch "+p);return 1;}
 if(b===null||typeof b!=="object"){if(a!==b)throw Error("value mismatch "+p);return 1;}
 if(a===null||typeof a!=="object"||Array.isArray(a)!==Array.isArray(b))throw Error("shape mismatch "+p);
 const ka=Object.keys(a),kb=Object.keys(b);if(ka.length!==kb.length||kb.some(k=>!Object.hasOwn(a,k)))throw Error("keys mismatch "+p);
 return kb.reduce((n,k)=>n+compare(a[k],b[k],p+"."+k),0);
}
function blobHash(b){return crypto.createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex");}
const root=path.resolve(process.argv[2]||process.cwd()),pkg=path.join(root,"fcc_adc_reference_suite"),reportPath=path.join(root,"fcc_adc_new_cli_report.json");
const report={status:"FAIL",node:process.version,verifiedFiles:0,modules:[],totalAssertions:0,reportFieldsCompared:0,newMathematicalCoverage:0,newNativeCoverage:0};
try{
 if(Number(process.versions.node.split(".")[0])<20)throw Error("Node.js 20+ required");
 fs.mkdirSync(pkg,{recursive:true});
 for(const [name,hash] of Object.entries(files)){
  const bytes=cp.execFileSync("git",["-C",root,"cat-file","blob",hash],{maxBuffer:32*1024*1024});
  if(blobHash(bytes)!==hash)throw Error("Git blob hash mismatch: "+name);
  fs.writeFileSync(path.join(pkg,name),bytes);
  report.verifiedFiles++;
  console.error("VERIFIED "+name+" "+hash);
 }
 for(const [name,evidence,count] of items){
  const expected=JSON.parse(fs.readFileSync(path.join(pkg,evidence),"utf8"));
  if(expected.status!==undefined&&expected.status!=="PASS")throw Error("invalid evidence status "+name);
  if(expected.scriptBlob!==files[name]||expected.fixtureBlob!==files["run.cjs"]||expected.report.status!=="PASS"||expected.report.assertions!==count)throw Error("invalid evidence identity "+name);
  const child=cp.spawnSync(process.execPath,[path.join(pkg,name)],{cwd:pkg,encoding:"utf8",maxBuffer:32*1024*1024});
  fs.writeFileSync(path.join(pkg,name+".stdout.json"),child.stdout||"");
  fs.writeFileSync(path.join(pkg,name+".stderr.txt"),child.stderr||"");
  if(child.error||child.status!==0)throw Error(name+" process failed: "+(child.error||child.stderr||child.status));
  const actual=JSON.parse(child.stdout);
  const checked=compare(actual,expected.report);
  if(actual.status!=="PASS"||actual.assertions!==count)throw Error("unexpected result "+name);
  report.modules.push({module:name,status:"PASS",assertions:count,reportFieldsCompared:checked});
  report.totalAssertions+=count;report.reportFieldsCompared+=checked;
  console.error(name+" PASS "+count);
 }
 if(report.totalAssertions!==1192322||report.modules.length!==6||report.verifiedFiles!==13)throw Error("batch totals mismatch");
 report.status="PASS";
}catch(e){report.error=e.message;process.exitCode=1;}
fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify(report,null,2));
console.error("REPORT: "+reportPath);
