// New directed qualification of the OPTION/ADPU-to-dynamic-ADC seam.
import {machine} from './verify_fcc_binary_isr.mjs';
import {createDynamicAdcOptionFixture} from './hc11e_dynamic_adc_option_20261213.mjs';

const counts={state:0,clock:0,guard:0,provenance:0},rows=[];
const eq=(k,a,b,label)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+': '+JSON.stringify(a)+' != '+JSON.stringify(b));counts[k]++;};
const c=(...a)=>eq('state',...a),clk=(...a)=>eq('clock',...a),p=(...a)=>eq('provenance',...a);
const guard=(fn,re,label)=>{let ok=false;try{fn();}catch(e){ok=re.test(e.message);}eq('guard',ok,true,label);};
const controls=[...Array.from({length:8},(_,i)=>i),...Array.from({length:8},(_,i)=>16+i)];
const makeRow=(mux,g)=>Array.from({length:8},(_,i)=>(17+mux*31+g*53+i*19)&255);
const values=(v,r)=>v&16?r.slice(v&4,(v&4)+4):Array(4).fill(r[v&7]);
let directCases=0,cpuCases=0,instructions=0,cycles=0,guardRejections=0,captures=0;
for(const eHz of [1000000,2000000,4000000])for(const configSeed of [1,5])for(const mux of [0,1,2,3])for(const control of controls){
 let calls=[],row=makeRow(mux,1);
 const d=createDynamicAdcOptionFixture({provider:q=>{calls.push({...q});return row;},configSeed,eHz,phaseOffset:0});
 const m=new Uint8Array(65536),A=0x1030,O=0x1039;
 let now=0;const tick=k=>{now+=k;d.afterCycles(m,now,k,{kind:'bus'});clk(d.stats().clock,now,'timer');clk(d.configuration().now,now,'OPTION clock');clk(d.cop()?.now??null,configSeed===1?now:null,'COP clock');};
 const wr=(a,v)=>{d.write(a,v,m);tick(4);};
 const state=()=>[d.snapshot(),d.configuration(),d.cop(),Array.from(m)];
 const reject=(fn,re,label)=>{const before=state(),n=calls.length;guard(fn,re,label);guardRejections++;c(state(),before,'guard atomic');p(calls.length,n,'provider not invoked');};
 const deny=/ADC outside settled E-clock subset/;
 guard(()=>d.write(A,control,m),/initialize/,'uninitialized');guardRejections++;
 d.init(m);m[0x400]=mux;m.fill(204,0x1031,0x1035);
 reject(()=>d.write(A,control,m),deny,'power off');
 wr(O,128);const stab=eHz/10000;
 c(d.configuration().readyAt,4+stab,'ready boundary');tick(stab-1);
 reject(()=>d.write(A,control,m),deny,'one before ready');
 tick(1);c(d.configuration().adcReady,true,'at ready');
 reject(()=>d.read(A,m),/fresh ADCTL/,'no stale control');
 const at=now;wr(A,control);p(calls,[{generation:1,control,mux,at}],'first capture');
 row.fill(255);
 reject(()=>d.write(O,0,m),/active ADC power/,'active power-off');
 reject(()=>d.write(O,192,m),/active ADC power/,'active clock change');
 reject(()=>d.read(0x1031,m),/no fresh complete/,'early result');
 tick(128);c(m[A],control,'CCF not early');tick(1);
 c(d.read(A,m)??m[A],control|128,'CCF set');
 c(Array.from(m.slice(0x1031,0x1035)),values(control,makeRow(mux,1)),'first result');
 wr(O,192);c(d.configuration().adcEClock,false,'RC selection');
 reject(()=>d.write(A,control,m),deny,'RC conversion unsupported');
 reject(()=>d.read(A,m),deny,'RC read unsupported');
 wr(O,128);reject(()=>d.read(A,m),/fresh ADCTL/,'clock change invalidated freshness');
 wr(O,0);reject(()=>d.read(0x1031,m),deny,'power off read');
 wr(O,128);tick(stab-1);reject(()=>d.write(A,control,m),deny,'repower not settled');tick(1);
 reject(()=>d.read(0x1031,m),/fresh ADCTL/,'repower old ADR not admitted');
 const next=control^5,newMux=(mux+1)&3;m[0x400]=newMux;row=makeRow(newMux,2);
 const secondAt=now;wr(A,next);row.fill(0);tick(129);
 p(calls[1],{generation:2,control:next,mux:newMux,at:secondAt},'second capture');
 c(Array.from(m.slice(0x1030,0x1035)),[next|128,...values(next,makeRow(newMux,2))],'second result');
 p(d.snapshot().adc.history.captures.map(x=>x.channels),[makeRow(mux,1),makeRow(newMux,2)],'immutable rows');
 c(d.conversions.length,2,'two completed');c(d.aborts.length,0,'no abort');
 captures+=calls.length;directCases++;rows.push({kind:'direct',eHz,configSeed,mux,control,firstAt:at,secondAt,final:Array.from(m.slice(A,A+5)),cycles:now});
}
// Distinct real emulated instruction sequence: power, settle, convert, repower,
// settle, convert and read; no full nominal matrix replay.
for(const eHz of [1000000,2000000,4000000])for(const configSeed of [1,5])for(const mux of [0,1,2,3])for(const control of [0,20]){
 const next=control^5,newMux=(mux+1)&3,stab=eHz/10000,calls=[];
 const d=createDynamicAdcOptionFixture({provider:q=>{calls.push({...q});return makeRow(q.mux,q.generation);},configSeed,eHz,phaseOffset:0});
 const bytes=[];let steps=0,end=0;
 const emit=(cost,...b)=>{bytes.push(...b);steps++;end+=cost;};
 const set=(a,v)=>{emit(2,0x86,v);emit(4,0xb7,a>>8,a&255);};
 const cp=(a,b)=>{emit(4,0xb6,a>>8,a&255);emit(4,0xb7,b>>8,b&255);};
 const nops=n=>{for(let i=0;i<n;i++)emit(2,1);};
 set(0x1039,128);set(0x0400,mux);nops(stab/2-4);
 // At write callback exactly at modeled readiness; next 4 cycles retire store.
 set(0x1030,control);const firstAt=end-4;nops(65);for(let i=0;i<5;i++)cp(0x1030+i,0x0200+i);
 if(configSeed===1){set(0x103a,85);set(0x103a,170);}
 set(0x1039,0);set(0x1039,128);const repower=end;
 set(0x0400,newMux);nops(stab/2-4);set(0x1030,next);const secondAt=end-4;
 nops(65);for(let i=0;i<5;i++)cp(0x1030+i,0x0210+i);
 const cpu=machine({cpuOnly:true,chunks:[{start:0x2000,bytes}]},d);
 d.init(cpu.m);cpu.start(0x2000,{cc:16,sp:0x4ff});
 for(let i=0;i<steps;i++){cpu.tick();instructions++;clk(cpu.clock(),d.stats().clock,'CPU/timer');clk(cpu.clock(),d.configuration().now,'CPU/OPTION');clk(d.cop()?.now??null,configSeed===1?cpu.clock():null,'CPU/COP');}
 clk(cpu.clock(),end,'program clock');c(firstAt,6+stab,'ready exactly first write');c(secondAt,repower+stab,'ready exactly second write');
 p(calls,[{generation:1,control,mux,at:firstAt},{generation:2,control:next,mux:newMux,at:secondAt}],'CPU capture identities');
 c(Array.from(cpu.m.slice(0x0200,0x0205)),[control|128,...values(control,makeRow(mux,1))],'CPU first result');
 c(Array.from(cpu.m.slice(0x0210,0x0215)),[next|128,...values(next,makeRow(newMux,2))],'CPU second result');
 c(d.conversions.length,2,'completed');c(d.aborts.length,0,'no abort');
 c(d.cop()?.services.length??0,configSeed===1?1:0,'COP service parity');c(d.cop()?.event??null,null,'no COP expiry');
 c(cpu.state().sp,0x4ff,'SP');c(cpu.state().pc,0x2000+bytes.length,'PC');
 captures+=calls.length;cpuCases++;cycles+=cpu.clock();rows.push({kind:'cpu',eHz,configSeed,mux,control,firstAt,secondAt,repower,final:Array.from(cpu.m.slice(0x0210,0x0215)),instructions:steps,cycles:cpu.clock()});
}
console.log(JSON.stringify({status:'PASS',directCases,cpuCases,instructions,cycles,guardRejections,captures,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
