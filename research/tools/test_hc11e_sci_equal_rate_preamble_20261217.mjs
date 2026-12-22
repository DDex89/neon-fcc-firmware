// Diagnostic character-level alias admission only: not HC11 silicon phase evidence.
import assert from 'node:assert/strict';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {sciBitCycles} from './fcc_sci_timed_model.mjs';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
let cases=0,checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const throws=(fn,re)=>{assert.throws(fn,re);checks++;};
const deny=(s,fn)=>{const before=s.state();throws(fn,/BAUD change outside disabled idle subset/);eq(s.state(),before);};
const make=(p='equal-rate-preamble')=>{const s=sciComposed({baud:4,clock:20028,baudWritePolicy:p});s.write(0x102d,12);s.advance(20032);return s;};
eq(sciBitCycles(4),256);eq(sciBitCycles(0x22),256);eq(sciBitCycles(0x23),512);
throws(()=>sciComposed({baudWritePolicy:'invalid'}),/invalid SCI BAUD/);
for(const p of ['reject',undefined]){
 cases++;const s=p===undefined?sciComposed({baud:4,clock:20028}):make(p);
 if(p===undefined){s.write(0x102d,12);s.advance(20032);}
 deny(s,()=>s.write(0x102b,0x22));eq(s.read(0x102b),4);
}
for(const dir of [[4,0x22],[0x22,4]])for(const offset of [0,4,255,2559]){
 cases++;const [a,b]=dir;const s=sciComposed({baud:a,clock:20028,baudWritePolicy:'equal-rate-preamble'});
 s.write(0x102d,12);s.advance(20028+offset);const state=s.state();
 eq(s.write(0x102b,b),true);eq(s.state(),{...state,baud:b});eq(s.read(0x102b),b);eq(s.completed,[]);eq(s.discarded,[]);
 s.advance(22587);eq(s.state().tx.active?.end,22588);s.advance(22588);
 eq(s.completed,[{kind:'preamble',value:null,start:20028,end:22588}]);eq(s.read(0x102e),192);
 eq(s.write(0x102f,0x5a),true);s.advance(25148);eq(s.completed.at(-1),{kind:'data',value:0x5a,start:22588,end:25148});
}
for(const setup of [
 s=>{},s=>s.read(0x102e),s=>{s.read(0x102e);s.write(0x102f,8);},
 s=>s.receiveAt(20040,6),s=>{s.advance(22588);},s=>{s.write(0x102d,4);},
 s=>{s.advance(22588);s.read(0x102e);s.write(0x102f,7);},
]){
 cases++;const s=make();setup(s);deny(s,()=>s.write(0x102b,0x23));
}
for(const setup of [
 s=>s.read(0x102e),s=>{s.read(0x102e);s.write(0x102f,8);},
 s=>s.receiveAt(20040,6),s=>{s.advance(22588);},s=>{s.write(0x102d,4);},
 s=>{s.advance(22588);s.read(0x102e);s.write(0x102f,7);},
]){
 cases++;const s=make();setup(s);deny(s,()=>s.write(0x102b,0x22));
}
cases++;{const s=make();eq(s.write(0x102b,0x22),true);s.reset();eq(s.read(0x102b),2);eq(s.state().control,0);eq(s.state().tx.active,null);eq(s.discarded[0].kind,'reset-preamble');eq(s.write(0x102b,4),true);}
const opts={eHz:2000000,phaseOffset:0,eeprom:new Uint8Array(512),priorBaud:4,priorDivider:0,baudPolicy:'summary',sample:85,readyScripts:[],replies:{driver:[],link:[]}};
for(const configSeed of [11,15])for(const policy of ['reject','equal-rate-preamble']){
 cases++;const d=createUnifiedEpoch({...opts,configSeed,sciBaudWritePolicy:policy}),m=new Uint8Array(65536);
 d.init(m);d.afterCycles(m,20028,20028,{kind:'bus'});eq(d.write(0x102d,12,m),true);d.afterCycles(m,20032,4,{kind:'bus'});
 const before=d.snapshot();
 if(policy==='reject'){throws(()=>d.write(0x102b,0x22,m),/BAUD change outside disabled idle subset/);eq(d.snapshot(),before);}
 else {eq(d.write(0x102b,0x22,m),true);before.router.peripheral.sci.baud=0x22;eq(d.snapshot(),before);eq(d.read(0x102b,m),0x22);d.afterCycles(m,22588,2556,{kind:'bus'});eq(d.snapshot().router.peripheral.sciCompleted,[{kind:'preamble',value:null,start:20028,end:22588}]);eq(d.snapshot().router.now,22588);}
}
// Exhaustive supported BAUD encoding pairs. All distinct-rate pairs must
// still fail atomically, all same-register writes remain idempotent.
const legal=Array.from({length:256},(_,v)=>v).filter(v=>!(v&~0x37));
let encodingCases=0,aliasAdmissions=0,distinctRateDenials=0,strictAliasDenials=0;
for(const policy of ['reject','equal-rate-preamble'])for(const a of legal)for(const b of legal){
 cases++;encodingCases++;const s=sciComposed({baud:a,clock:0,baudWritePolicy:policy});
 s.write(0x102d,12);s.advance(4);const before=s.state();
 if(a===b){eq(s.write(0x102b,b),true);eq(s.state(),before);}
 else if(policy==='equal-rate-preamble'&&sciBitCycles(a)===sciBitCycles(b)){
  aliasAdmissions++;eq(s.write(0x102b,b),true);eq(s.state(),{...before,baud:b});
 }else{
  if(sciBitCycles(a)!==sciBitCycles(b))distinctRateDenials++;else strictAliasDenials++;
  deny(s,()=>s.write(0x102b,b));
 }
}
eq(legal.length,32);eq(encodingCases,2048);eq(aliasAdmissions,12);eq(strictAliasDenials,12);eq(distinctRateDenials,1960);
// RX history is deliberately outside the opt-in, even after flags clear.
for(const clear of [false,true]){
 cases++;const s=sciComposed({baud:4,baudWritePolicy:'equal-rate-preamble'});s.write(0x102d,4);
 s.receiveAt(0,7);s.advance(2560);if(clear){s.read(0x102e);s.read(0x102f);}
 s.write(0x102d,12);deny(s,()=>s.write(0x102b,0x22));
}
cases++;{const s=make();s.advance(22588);s.write(0x102d,4);s.write(0x102d,12);deny(s,()=>s.write(0x102b,0x22));}
cases++;{const s=make();s.reset();s.write(0x102d,12);deny(s,()=>s.write(0x102b,0x22));}
console.log(JSON.stringify({status:'SCOPED_SCI_EQUAL_RATE_PREAMBLE_PASS',cases,checks,encodingCases,aliasAdmissions,strictAliasDenials,distinctRateDenials}));
