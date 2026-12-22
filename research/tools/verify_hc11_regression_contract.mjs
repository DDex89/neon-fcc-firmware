import {suites,verifySuite,combineResults} from './hc11_synthetic_regression_contract.mjs';
// Pure regression-contract self-test; no processor instructions executed.
export function auditContract({suites,verifySuite,combineResults}){
 let cases=0,checks=0;const ck=(v,msg)=>{checks++;if(!v)throw Error(msg);};
 const sample={cases:3,checks:9,failures:0},name="verify_hc11_cpu_only";
 const good=suites.map(([name,cases,checks])=>({name,cases,checks,failures:0}));
 const reject=(label,f)=>{cases++;let rejected=false;try{f();}catch(e){rejected=e instanceof Error;}ck(rejected,label);};
 cases++;ck(verifySuite(name,sample).cases===3,"accept correct result");
 cases++;const total=combineResults(good);ck(total.suites===suites.length&&total.cases===36651399&&total.checks===136953543,"complete totals");
 for(const [label,v,exit] of [["nonzero exit",sample,2],["null",null,0],["missing checks",{cases:3},0],["negative",{...sample,checks:-9},0],["fraction",{...sample,cases:3.1},0],["wrong case count",{...sample,cases:2},0],["wrong assertion count",{...sample,checks:8},0],["failed assertion",{...sample,failures:1},0],["issues",{...sample,issues:1},0]])reject(label,()=>verifySuite(name,v,exit));
 reject("unknown suite",()=>verifySuite("not-a-suite",sample));
 reject("empty suite list",()=>combineResults([]));
 reject("missing suite",()=>combineResults(good.slice(1)));
 reject("duplicated suite",()=>combineResults([...good,good[0]]));
 reject("wrong totals",()=>combineResults(good.map((x,i)=>i===0?{...x,checks:x.checks-1}:x)));
 reject("wrong bus order",()=>verifySuite("verify_hc11_logical_bus_order",{cases:1876,checks:9212,vectorBeforeFrame:1}));
 reject("wrong classification",()=>verifySuite("verify_hc11_decode_contract",{cases:1024,checks:1040,total:{documented:307,reserved:713,prefix:4}}));
 reject("wrong skipped count",()=>verifySuite("probe_hc11_synthetic_indexed_memory",{stats:{cases:61260,checks:428820,skipped:181}}));
 const nested={stats:{main:{cases:534368,checks:1126816,failures:0},"capability probes":{cases:3,blocked:0,failures:0}}};
 cases++;ck(verifySuite("probe_hc11_synthetic_nested_index",nested).cases===534368,"valid capability evidence");
 const absent=JSON.parse(JSON.stringify(nested));delete absent.stats["capability probes"];
 reject("missing capability group",()=>verifySuite("probe_hc11_synthetic_nested_index",absent));
 const inv={cases:1020,checks:3060,documented:307,counts:Object.fromEntries([[0,232,20],[24,64,192],[26,7,249],[205,4,252]].map(([p,d,r])=>[p,{documented:d,executed:d,reserved:r,rejected:r}]))};
 cases++;ck(verifySuite("verify_hc11_opcode_inventory",inv).cases===1020,"valid per-page inventory");
 inv.counts[0].documented++;inv.counts[0].executed++;inv.counts[24].documented--;inv.counts[24].executed--;
 reject("balanced inventory drift",()=>verifySuite("verify_hc11_opcode_inventory",inv));
 const dec={cases:1024,checks:1040,total:{documented:307,reserved:714,prefix:3},counts:[[0,232,21,3],[24,64,192,0],[26,7,249,0],[205,4,252,0]].map(([page,documented,reserved,prefix])=>({page,documented,reserved,prefix}))};
 cases++;ck(verifySuite("verify_hc11_decode_contract",dec).cases===1024,"valid per-page classification");
 dec.counts[0].documented++;dec.counts[1].documented--;
 reject("balanced classification drift",()=>verifySuite("verify_hc11_decode_contract",dec));
 return {cases,checks,failures:0};
}

console.log(JSON.stringify(auditContract({suites,verifySuite,combineResults}),null,2));
