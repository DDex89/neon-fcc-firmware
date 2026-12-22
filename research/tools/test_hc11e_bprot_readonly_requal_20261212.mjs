import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createBprotReadonly} from './hc11e_bprot_readonly_fixture_requal_20261212.mjs';
const counts={register:0,map:0,integration:0,clock:0,guards:0};
const eq=(k,a,b)=>{assert.deepEqual(a,b);counts[k]++;};
const guard=(fn,re)=>{assert.throws(fn,re);counts.guards++;};
const seed=Uint8Array.from({length:512},(_,i)=>(i*17+93)&255), B=0x1035;
const make=(configSeed=5,eeprom=seed)=>createBprotReadonly({configSeed,eeprom});
const commit=(f,v,end)=>{f.write(B,v);f.afterCycles(null,end,end-f.state().now);};
let registerCases=0,mapCases=0,integrationCases=0,instructions=0,resets=0,cycles=0;
for(let mask=0;mask<32;mask++)for(const upper of [0,32,64,224])for(const at of [63,64,65])for(const later of [0,31]){
  const f=make();eq('register',f.read(B),31);commit(f,mask|upper,at);
  const expected=at<=64?mask:31;eq('register',f.read(B),expected);
  commit(f,later,at+1);eq('register',f.read(B),expected|later);
  commit(f,0,at+2);eq('register',f.read(B),expected|later);
  eq('register',f.state().written,true);eq('register',f.state().pending,null);registerCases++;
}
for(const config of [4,5])for(let mask=0;mask<32;mask++){
  const f=make(config);commit(f,mask,6);
  const expected=Array.from({length:512},(_,i)=>!!(mask&(i<32?1:i<96?2:i<224?4:8)));
  for(let i=0;i<512;i++){eq('map',f.read(0xb600+i),config&1?seed[i]:undefined);eq('map',f.protected(0xb600+i),expected[i]);}
  eq('map',f.protected(0x103f),!!(mask&16));eq('map',f.read(0x103f),config);eq('map',f.read(0x103b),0);
  for(const p of [0xb5ff,0xb800]){eq('map',f.read(p),undefined);eq('map',f.protected(p),undefined);}
  for(const p of [0x103f,0x103b])guard(()=>f.write(p,0),/read-only/);
  if(config&1)guard(()=>f.write(0xb600,0),/read-only/);else eq('map',f.write(0xb600,0),false);
  eq('map',f.snapshot(),seed);mapCases++;
}
for(const config of [undefined,-1,256])guard(()=>make(config===undefined?NaN:config),/seed/);
guard(()=>make(5,new Uint8Array(511)),/seed/);
const broken=make();guard(()=>broken.write(B,256),/valid/);broken.write(B,0);guard(()=>broken.write(B,1),/valid/);guard(()=>broken.afterCycles(null,0,0),/discontinuity/);eq('register',broken.state().now,0);
const detached=make();const copied=detached.snapshot();copied.fill(0);eq('map',detached.snapshot(),seed);
const vector={external:0xfffe,por:0xfffe,clockMonitor:0xfffc,cop:0xfffa};
const cpuSeed={a:0,b:0,x:0,y:0,sp:0x4ff,cc:16};
const diag=[];
for(const cause of Object.keys(vector))for(const config of [4,5])for(const mask of [0,1,10,31])for(const late of [false,true]){
  const bytes=[];let steps=0,expectedCycles=0;const emit=(n,...b)=>{bytes.push(...b);steps++;expectedCycles+=n;};
  const set=(p,v)=>{emit(2,0x86,v);emit(4,0xb7,p>>8,p&255);};
  const copy=(p,q)=>{emit(4,0xb6,p>>8,p&255);emit(4,0xb7,q>>8,q&255);};
  for(let i=0;i<(late?30:29);i++)emit(2,1);set(B,mask);copy(B,0x200);set(B,16);copy(B,0x201);
  const reads=[0xb600,0xb61f,0xb620,0xb65f,0xb660,0xb6df,0xb6e0,0xb7ff,0xb5ff,0xb800,0x103f,0x103b];
  for(const [i,p] of reads.entries())copy(p,0x210+i);
  const chunks=[{start:0x4000,bytes},{start:0x8000,bytes:[0xb6,0x10,0x35,0xb7,0x02,0x02]},{start:vector[cause],bytes:[0x80,0]}];
  let dev=make(config),absolute=0,offset=0;
  const cpu=machine({cpuOnly:true,chunks},{read:p=>dev.read(p),write:(p,v)=>dev.write(p,v),afterCycles(m,end,cost){dev.afterCycles(m,end,cost);eq('clock',dev.state().now,end);eq('clock',offset+end,absolute+cost);absolute=offset+end;}});
  cpu.m.fill(0xcc,0xb5ff,0xb801);cpu.start(0x4000,cpuSeed);
  for(let i=0;i<steps;i++){cpu.tick();instructions++;}
  const first=late?31:mask;
  eq('integration',cpu.m[0x200],first);eq('integration',cpu.m[0x201],first|16);
  eq('clock',cpu.clock(),expectedCycles);
  eq('integration',Array.from(cpu.m.slice(0x210,0x21c)),reads.map(p=>p===0x103f?config:p===0x103b?0:(config&1)&&p>=0xb600&&p<=0xb7ff?seed[p-0xb600]:0xcc));
  eq('integration',Array.from(cpu.m.slice(0xb5ff,0xb801)),Array(514).fill(0xcc));
  const old=dev,oldState=old.state(),oldBytes=old.snapshot();dev=make(config,oldBytes);offset=absolute;
  cpu.resetCPU(cause,cpuSeed);resets++;eq('integration',cpu.state().pc,0x8000);eq('integration',dev.read(B),31);
  for(let i=0;i<2;i++){cpu.tick();instructions++;}
  eq('integration',cpu.m[0x202],31);eq('integration',dev.snapshot(),seed);eq('integration',old.state(),oldState);eq('integration',old.snapshot(),oldBytes);eq('clock',cpu.clock(),11);eq('clock',absolute,expectedCycles+11);
  cycles+=absolute;integrationCases++;diag.push([cause,config,mask,late,absolute,createHash('sha256').update(JSON.stringify(chunks)).digest('hex')]);
}
console.log(JSON.stringify({registerCases,mapCases,integrationCases,instructions,resets,cycles,counts,totalChecks:Object.values(counts).reduce((a,b)=>a+b,0),diagnosticSha256:createHash('sha256').update(JSON.stringify(diag)).digest('hex')}));
