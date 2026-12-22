"use strict";
const {run,data}=require("./run.cjs");
const {historical,inventory,adjacent}=require("./historical.cjs");
try {
  const args=process.argv.slice(2);
  if(args.some(a=>a!=="--quick")) throw Error("Usage: node run_all.cjs [--quick]");
  const core=run(data,!args.includes("--quick"));
  const history=historical(data,inventory,adjacent);
  console.log(JSON.stringify({status:"PASS",source:data.source,core,history,
    accounting:"Replays of mathematical evidence, not new firmware or hardware coverage"},null,2));
} catch(e) {
  console.error(JSON.stringify({status:"FAIL",error:e.message}));
  process.exitCode=1;
}
