import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {engineProbe} from './probe_fcc_audited_timing.mjs';
import {exactExperiment} from './probe_fcc_exact_lut_experiment.mjs';
import {windowOverlay} from './probe_fcc_nested_irq.mjs';
const planSites={0x7bfc:0,0x7e2a:1,0x82a8:2};
const signed16=x=>((x+32768)&65535)-32768;
const mod=(x,n)=>(x%n+n)%n;
function summarize(values){if(!values.length)return {n:0,min:null,max:null,mean:null,p95:null};const s=values.slice().sort((a,b)=>a-b);return {n:s.length,min:s[0],max:s.at(-1),mean:s.reduce((a,b)=>a+b,0)/s.length,p95:s[Math.ceil(s.length*.95)-1]};}
function mathChecks(){let n=0;for(const [a,b] of [[0,0],[1,1],[65535,-1],[32768,-32768],[65537,1],[-1,-1]]){if(signed16(a)!==b)throw Error("wrap");n++;}if(mod(-1,720)!==719||mod(721,720)!==1)throw Error("angle");return n+2;}
function run(machine,engineProbe,base,profile,bytes,opt){
 for(const pc of Object.keys(planSites).map(Number))if(bytes[pc-0x1200]!==0xdd||bytes[pc+1-0x1200]!==0xf9)throw Error("intent signature");
 const begin=100000,period=2e6*720/(6*opt.rpm),end=begin+Math.round(opt.cycles*period),settled=begin+Math.round(2*period);
 const frames=[],plans=[],edges=[],pending={},high={},channels={3:{},5:{}},inWindow=t=>t>=settled&&t<end,deg=t=>t*6*opt.rpm/2e6;
 const opts={...opt,timerTrace(q){if(![3,5].includes(q.ch))return;const bit=1<<(8-q.ch);if(!((q.before^q.after)&bit))return;const rise=!!(q.after&bit),p=pending[q.ch],oldHigh=high[q.ch];if(rise)high[q.ch]=q.cycle;else delete high[q.ch];
 const x={ch:q.ch,cycle:q.cycle,kind:q.kind,rise,mode:q.mode,enabled:q.enabled,owner:frames.at(-1)??0,phaseDeg:mod(opt.start+deg(q.cycle-begin),720)};
 if(!rise){x.highCycles=oldHigh===undefined?null:q.cycle-oldHigh;x.plan=p??null;x.errorCycles=p?q.cycle-p.targetCycle:null;if(p)delete pending[q.ch];}
 if(inWindow(q.cycle))edges.push(x);
 }};
 const wrapped=(fixture,dev)=>{let cpu;cpu=machine(fixture,dev);return {...cpu,enterInterrupt(vec){const ok=cpu.enterInterrupt(vec);if(ok)frames.push(vec);return ok;},tick(){const s=cpu.state(),pc=s.pc,now=cpu.clock(),rti=cpu.rb(pc)===0x3b;if(Object.hasOwn(planSites,pc)&&frames.at(-1)===0xffee){const timer=dev.stats(),target=s.a*256+s.b,ch=cpu.m[0x74]&1?3:5,delta=signed16(target-timer.tcnt),targetCycle=now+delta*timer.div-timer.phase;const p={pc,phase:planSites[pc],ch,cycle:now,target,tcnt:timer.tcnt,div:timer.div,targetCycle,advanceRaw:cpu.m[0x18e],replaced:!!pending[ch]};pending[ch]=p;if(inWindow(now))plans.push(p);}
 const q=cpu.tick();if(rti&&frames.length)frames.pop();return q;}};};
 const r=engineProbe(wrapped,{...base,chunks:[{start:0x1200,bytes}]},profile,opts);
 for(const ch of [3,5]){const all=edges.filter(e=>e.ch===ch),fall=all.filter(e=>!e.rise),rise=all.filter(e=>e.rise),p=plans.filter(p=>p.ch===ch);const matched=fall.filter(e=>e.plan&&Math.abs(e.errorCycles)<period/4),unmatched=fall.filter(e=>!matched.includes(e)),dwell=fall.filter(e=>e.highCycles!==null);const gaps=fall.slice(1).map((e,i)=>e.cycle-fall[i].cycle);channels[ch]={rises:rise.length,falls:fall.length,forcedRises:rise.filter(e=>e.kind==="force").length,forcedFalls:fall.filter(e=>e.kind==="force").length,plans:p.length,replaced:p.filter(e=>e.replaced).length,matched:matched.length,unmatched:unmatched.length,exactTarget:matched.filter(e=>e.errorCycles===0).length,early:matched.filter(e=>e.errorCycles<0).length,late:matched.filter(e=>e.errorCycles>0).length,errorCycles:summarize(matched.map(e=>e.errorCycles)),absErrorDeg:summarize(matched.map(e=>Math.abs(deg(e.errorCycles)))),highMs:summarize(dwell.map(e=>e.highCycles/2000)),fallGapDeg:summarize(gaps.map(deg)),samples:matched.slice(0,3),unmatchedSamples:unmatched.slice(0,3)};}
 return {opt,error:r.error,phase:r.steadyDispatches,wrong:r.wrong,drops:r.syncDrops,loss:r.stats.enabledOverwrites,load:r.activeIsrPct,channels,plans,edges};
}
function matrix(machine,engineProbe,exactExperiment,windowOverlay,base,profile,enh,rpms=[6000,6600,8000]){const orig=exactExperiment(machine,engineProbe,base,profile,enh,true).trial,rows=[];for(const rpm of rpms)for(const variant of ["masked","ckpCmp"]){const opt={rpm,start:0,cycles:40,drain:6000,timerOrder:"clearWins",captureIdentity:"read",wordBus:true,nestedAllowed:variant==="ckpCmp"?[0xffee,0xffda]:null};rows.push({variant,...run(machine,engineProbe,base,profile,windowOverlay(orig,variant==="ckpCmp"),opt)});}return rows;}
const image=Array.from(fs.readFileSync(process.argv[2]));if(crypto.createHash('sha256').update(Buffer.from(image)).digest('hex')!=='21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf')throw Error('ROM hash');const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));console.log(JSON.stringify({checks:mathChecks(),rows:matrix(machine,engineProbe,exactExperiment,windowOverlay,read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),read('../profiles/NEON_420A_CANDIDATE_01.json'),image,process.argv[3]?[Number(process.argv[3])]:[6000,6600,8000])},null,2));
