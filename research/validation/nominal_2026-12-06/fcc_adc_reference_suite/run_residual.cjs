"use strict";
// Additive historical metrics entry point; no change to original replay.
const {data}=require("./run.cjs");
const {residual}=require("./residual_metrics.cjs");
const {curveMetrics}=require("./curve_metrics.cjs");
try {
 if(process.argv.length!==2)throw Error("Usage: node run_residual.cjs");
 const spansAndFactors=residual(data),curves=curveMetrics(data);
 console.log(JSON.stringify({status:"PASS",checks:spansAndFactors.checks+curves.checks,spansAndFactors,curves,newMathematicalCoverage:0,newNativeCoverage:0},null,2));
} catch(e){console.error(JSON.stringify({status:"FAIL",error:e.message}));process.exitCode=1;}
