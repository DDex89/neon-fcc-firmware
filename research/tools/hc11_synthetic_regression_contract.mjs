// Fixed synthetic-only regression contract; no production images or external I/O.
export const suites=Object.freeze([
  [
    "probe_hc11_synthetic_indexed_memory",
    61260,
    428820
  ],
  [
    "probe_hc11_synthetic_indexed_context",
    125952,
    498688
  ],
  [
    "probe_hc11_synthetic_nested_index",
    534368,
    1126816
  ],
  [
    "probe_hc11_ccr_context_fixture",
    10240,
    28672
  ],
  [
    "verify_hc11_core_regular",
    98360,
    491632
  ],
  [
    "verify_hc11_daa_swi",
    20768,
    84608
  ],
  [
    "verify_hc11_low_power",
    4612,
    48964
  ],
  [
    "verify_hc11_opcode_inventory",
    1020,
    3060
  ],
  [
    "verify_hc11_byte_alu_matrix",
    6635520,
    39813120
  ],
  [
    "verify_hc11_word_matrix",
    6302376,
    31511880
  ],
  [
    "verify_hc11_unary_matrix",
    4128768,
    20119552
  ],
  [
    "verify_hc11_inherent_matrix",
    2359296,
    7077888
  ],
  [
    "verify_hc11_bit_branch_matrix",
    7340032,
    25165824
  ],
  [
    "verify_hc11_cpu_only",
    3,
    9
  ],
  [
    "verify_hc11_stack_control_matrix",
    582912,
    1883648
  ],
  [
    "verify_hc11_irq_reset_boundary",
    22144,
    145923
  ],
  [
    "verify_hc11_timed_helpers",
    1793,
    6403
  ],
  [
    "verify_hc11_boundary_arbitration",
    8388608,
    8388613
  ],
  [
    "verify_hc11_boundary_service",
    26112,
    98688
  ],
  [
    "verify_hc11_logical_bus_order",
    1876,
    9212
  ],
  [
    "verify_hc11_frame_order",
    4355,
    20483
  ],
  [
    "verify_hc11_decode_contract",
    1024,
    1040
  ]
].map(x=>Object.freeze(x)));
export const requiredBlobs=Object.freeze({
  "verify_fcc_binary_isr.mjs": "ab66b128d0b6ef3e836623676fa70b05c731e812",
  "hc11_boundary_arbitration.mjs": "d6b7aefa9de310e8bb260d18b5f3cb9f3e46b800",
  "run_hc11_synthetic_regression.mjs": "f9f14d6de7b0a7962752d785984ff21f76483a47",
  "probe_hc11_synthetic_indexed_memory.mjs": "c8b2c3879f4b80b4abcc69bf1ad82bdc12dadf7a",
  "probe_hc11_synthetic_indexed_context.mjs": "8ead94f53dae56113963ea95ec0c2d898034a67b",
  "probe_hc11_synthetic_nested_index.mjs": "51eb5d158f7aba843ce809999f9b0e223c1b4405",
  "probe_hc11_ccr_context_fixture.mjs": "910d0a9ec1d4929fa3f30bda6bd50ddd10cc4452",
  "verify_hc11_core_regular.mjs": "58e8ba95a3cb1a829fe4e069b852713e2cf75fc9",
  "verify_hc11_daa_swi.mjs": "9157a0dd8d3f8e7d3712cf458c40c7ceeb495df5",
  "verify_hc11_low_power.mjs": "7f3cce83d0777203de2e00b39b2f5a9131ccdb15",
  "verify_hc11_opcode_inventory.mjs": "163ef48fe265711c675f69eb9b9e4f327744a54d",
  "verify_hc11_byte_alu_matrix.mjs": "f803785062794369c77f6ae18e50ef47763b8d73",
  "verify_hc11_word_matrix.mjs": "cd59d51b9037d9b348987e4fbefd2cec96b703e0",
  "verify_hc11_unary_matrix.mjs": "02e4091b581946a6269436c3506055dca253f1ce",
  "verify_hc11_inherent_matrix.mjs": "7126b1a9390031cfab99a99107e166ca59e3f4d6",
  "verify_hc11_bit_branch_matrix.mjs": "eedec2c498c8380463d3ba660eb5187af8c8c4f5",
  "verify_hc11_cpu_only.mjs": "74282b75940831dccfca78dd44be73c72114c3aa",
  "verify_hc11_stack_control_matrix.mjs": "22200d842e1405114acdbd757eb2f10e4ae994d6",
  "verify_hc11_irq_reset_boundary.mjs": "879e147d3788ebb3b286587c9f3f973dbdf40b52",
  "verify_hc11_timed_helpers.mjs": "76a9380d740c1ceec3b77408d352d09ad7e3df79",
  "verify_hc11_boundary_arbitration.mjs": "9c5aca48dc76d65cb7e79cdb5a444e9ec5c1fd3f",
  "verify_hc11_boundary_service.mjs": "f1e86b8cfb9148b2d2e2cbfc3fe67e81539ab25f",
  "verify_hc11_logical_bus_order.mjs": "168fcedf19466220386960c2aeddbfa329dfce9f",
  "verify_hc11_frame_order.mjs": "3b0f400d58983df268d600ff5bd67daa36c113ff",
  "verify_hc11_decode_contract.mjs": "4805091b12c075dbc5caa4aba405984aab5e8a89"
});
const count=(n,label)=>{if(!Number.isSafeInteger(n)||n<0)throw Error("invalid "+label);return n;};
export function summarizeResult(name,result){
 if(!result||typeof result!=="object"||Array.isArray(result))throw Error(name+": invalid result");
 const root=result.stats??result;
 const rows=Object.hasOwn(root,"cases")?[root]:Object.entries(root).filter(([k])=>k!=="capability probes").map(([,v])=>v);
 if(!rows.length)throw Error(name+": empty result");
 let cases=0,checks=0,failures=0;
 for(const row of rows){
  cases+=count(row.cases,"cases");checks+=count(row.checks,"checks");
  failures+=count(row.failures??0,"failures")+count(row.issues??0,"issues");
 }
 if(name==="probe_hc11_synthetic_nested_index"&&!root["capability probes"])throw Error(name+": missing capability probes");
 if(root["capability probes"]){const p=root["capability probes"];if(count(p.cases,"capability cases")!==3||count(p.blocked??0,"blocked")!==0||count(p.failures??0,"failures")!==0)throw Error(name+": capability probes");}
 if(name==="verify_hc11_logical_bus_order"&&result.vectorBeforeFrame!==0)throw Error(name+": vector ordering regression");
 if(name==="verify_hc11_opcode_inventory"){
  if(result.documented!==307)throw Error(name+": opcode count");
  const totals=Object.values(result.counts??{}).reduce((a,x)=>[a[0]+count(x.documented,"documented"),a[1]+count(x.executed,"executed"),a[2]+count(x.reserved,"reserved"),a[3]+count(x.rejected,"rejected")],[0,0,0,0]);
  if(JSON.stringify(totals)!=="[307,307,713,713]")throw Error(name+": coverage");
  const expected=[[0,232,20],[24,64,192],[26,7,249],[205,4,252]];
  if(Object.keys(result.counts).length!==4||expected.some(([p,d,r])=>{const x=result.counts[p];return !x||x.documented!==d||x.executed!==d||x.reserved!==r||x.rejected!==r;}))throw Error(name+": per-page coverage");
 }
 if(name==="verify_hc11_decode_contract"){
  if(result.total?.documented!==307||result.total?.reserved!==714||result.total?.prefix!==3)throw Error(name+": decode classification");
  const expected=[[0,232,21,3],[24,64,192,0],[26,7,249,0],[205,4,252,0]];
  if(!Array.isArray(result.counts)||result.counts.length!==4||expected.some(([p,d,r,k],i)=>{const x=result.counts[i];return !x||x.page!==p||x.documented!==d||x.reserved!==r||x.prefix!==k;}))throw Error(name+": per-page classification");
 }
 if(name==="probe_hc11_synthetic_indexed_memory"&&root.skipped!==180)throw Error(name+": skipped-count drift");
 if(name==="verify_hc11_frame_order"&&result.excludedConfigurations!==1)throw Error(name+": frame fixture exclusions");
 return {cases,checks,failures};
}
export function verifySuite(name,result,exitCode=0){
 const spec=suites.find(x=>x[0]===name);
 if(!spec)throw Error("unknown suite "+name);
 if(exitCode!==0)throw Error(name+": nonzero exit");
 const summary=summarizeResult(name,result);
 if(summary.cases!==spec[1]||summary.checks!==spec[2]||summary.failures!==0)throw Error(name+": result mismatch "+JSON.stringify(summary));
 return {name,...summary};
}
export function combineResults(results){
 const names=new Set(),total={cases:0,checks:0,failures:0};
 for(const r of results){
  if(names.has(r.name)||!suites.some(x=>x[0]===r.name&&x[1]===r.cases&&x[2]===r.checks)||r.failures!==0)throw Error("invalid suite summary "+r.name);
  names.add(r.name);for(const k of Object.keys(total))total[k]+=r[k];
 }
 if(names.size!==suites.length)throw Error("incomplete suite set");
 return {suites:names.size,...total};
}
