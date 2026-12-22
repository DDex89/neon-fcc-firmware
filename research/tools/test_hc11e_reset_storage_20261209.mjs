import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createResetPeripheralEpoch} from './hc11e_reset_peripheral_epoch.mjs';
import {createResetStorageFixture,regions} from './hc11e_reset_storage_fixture.mjs';
const checks={storage:0,composition:0,reused:0},diagnostics=[];
const eq=(k,a,b,l)=>{assert.deepEqual(a,b,l);checks[k]++};
const s=(...x)=>eq('storage',...x), c=(...x)=>eq('composition',...x),r=(...x)=>eq('reused',...x);
const guard=(f,p)=>{assert.throws(f,p);checks.storage++};
const START=0x4000,TARGET=0x8000,OUT=0x0350,SPCR=0x1028,SPSR=0x1029,SPDR=0x102a;
const causes=['external','por','clockMonitor','cop'];
const vectors={external:0xfffe,por:0xfffe,clockMonitor:0xfffc,cop:0xfffa};
const keys=['scratch','session','durable'];
const arr=(n,seed)=>Uint8Array.from({length:n},(_,i)=>(seed+i*17)&255);
const state=seed=>Object.fromEntries(keys.map((k,i)=>[k,arr(regions[k][1],seed+31*i)]));
const flatten=x=>keys.flatMap(k=>Array.from(x[k]));
const seed={a:0,b:0x5a,x:0x1234,y:0x5678,sp:0x04ff,cc:0x2b};
const guardAddresses=[0x01ff,0x0208,0x02ff,0x0310,0x5fff,0x600c];
function program(payload,observe){const bytes=[];let steps=0,cycles=0;const emit=(t,...v)=>{bytes.push(...v);steps++;cycles+=t;};
 const load=p=>emit(4,0xb6,p>>8,p&255),store=p=>emit(4,0xb7,p>>8,p&255),set=(p,v)=>{emit(2,0x86,v);store(p);},copy=(a,b)=>{load(a);store(b);};
 if(observe){let out=OUT;for(const k of keys){const [base,n]=regions[k];for(let i=0;i<n;i++)copy(base+i,out++);}copy(SPCR,out++);copy(SPSR,out++);}
 for(const k of ['scratch','session']){const [base,n]=regions[k];for(let i=0;i<n;i++)set(base+i,payload[k][i]);}
 set(SPCR,0x53);set(SPDR,0x71);const prefix=steps,prefixCycles=cycles;
 for(let i=0;i<128;i++)emit(2,1);copy(SPSR,OUT+40);copy(SPDR,OUT+41);copy(SPSR,OUT+42);
 return {bytes,prefix,prefixCycles,steps,cycles};}
let instructions=0,resets=0,absoluteCycles=0;
function runCase(first,second,p1,p2,index){
 const initial=state(index+3),written=state(index+81),rewrite=state(index+153);
 const pre=program(written,false),post=program(rewrite,true);
 const chunks=[{start:START,bytes:pre.bytes},{start:TARGET,bytes:post.bytes},...Array.from(new Set(Object.values(vectors))).map(start=>({start,bytes:[TARGET>>8,TARGET&255]}))];
 c(chunks.every((a,i)=>chunks.every((b,j)=>i===j||a.start+a.bytes.length<=b.start||b.start+b.bytes.length<=a.start)),true,'fixture nonoverlap');
 let storage=createResetStorageFixture(initial),epoch=0,offset=0,absolute=0;const peers=[];
 const mk=(priorDivider=0)=>createResetPeripheralEpoch({priorBaud:0,priorDivider,baudPolicy:'retain',sample:85,peerByte:v=>{peers.push([epoch,v]);return 0x90+epoch;}});
 let dev=mk();const cpu=machine({cpuOnly:true,chunks},{read(p,m){return storage.read(p)??dev.read(p,m);},write(p,v,m){return storage.write(p)||dev.write(p,v,m);},afterCycles(m,end,cost,ev){dev.afterCycles(m,end,cost,ev);r(offset+end,absolute+cost,'clock monotonic');absolute=offset+end;const x=dev.snapshot();r([x.timer.clock,x.sci.now,x.spi.transport.now],[end,end,end],'shared clocks');}});
 storage.init(cpu.m);dev.init(cpu.m);dev.select(true);cpu.start(START,seed);
 const expectedGuards=guardAddresses.map((_,i)=>0xe0+i);guardAddresses.forEach((p,i)=>cpu.m[p]=expectedGuards[i]);cpu.m.fill(0xdd,0x6000,0x600c);
 const original=storage.capture(cpu.m);s(original,initial,'initial mapped state');
 initial.durable.fill(0);s(storage.capture(cpu.m).durable,original.durable,'seed copy isolation');
 const run=n=>{for(let i=0;i<n;i++){cpu.tick();instructions++;}};
 run(pre.prefix);r(cpu.clock(),pre.prefixCycles,'pre clock');s(storage.capture(cpu.m),{scratch:written.scratch,session:written.session,durable:original.durable},'CPU writes before reset');
 let prior={scratch:written.scratch,session:written.session,durable:original.durable};
 const transitions=[];
 for(const [cause,policy] of [[first,p1],[second,p2]]){
  c(dev.snapshot().spi.transport.busy,true,'SPI active at reset');const retired=dev,old=dev.snapshot(),before=absolute;
  const parent=storage.capture(cpu.m);s(parent,prior,'actual RAM snapshot');
  guard(()=>storage.restart(cpu.m,'implicit'),/explicit session policy/);s(storage.capture(cpu.m),parent,'invalid policy leaves state intact');
  const child=storage.restart(cpu.m,policy);storage=child;
  const expected={scratch:new Uint8Array(8),session:policy==='retain'?parent.session:new Uint8Array(16),durable:parent.durable};
  s(storage.capture(cpu.m),expected,'explicit retention before CPU reset');
  const detached=storage.capture(cpu.m);detached.durable.fill(0);detached.session.fill(0xff);s(storage.capture(cpu.m),expected,'export copy isolation');
  epoch++;offset=absolute;dev=mk(old.spcr.value&3);dev.init(cpu.m);dev.select(true);
  const st=cpu.resetCPU(cause,seed);resets++;r(st.pc,TARGET,'reset target');c(absolute,before+3,'reset epoch clock');
  s(storage.capture(cpu.m),expected,'RAM survives peripheral init and CPU reset');
  const endSteps=epoch===1?post.prefix:post.steps;run(endSteps);
  s(Array.from(cpu.m.slice(OUT,OUT+36)),flatten(expected),'CPU observed all storage bytes after reset');
  c(Array.from(cpu.m.slice(OUT+36,OUT+38)),[7,0],'CPU reset SPI control and status');
  s(storage.capture(cpu.m),{scratch:rewrite.scratch,session:rewrite.session,durable:original.durable},'CPU rewrites RAM without affecting durable');
  s(guardAddresses.map(p=>cpu.m[p]),expectedGuards,'neighbor bytes unchanged');s(Array.from(cpu.m.slice(0x6000,0x600c)),Array(12).fill(0xdd),'durable overlay not backing RAM');
  c(retired.snapshot(),old,'retired peripheral epoch unchanged');
  if(epoch===1)c(dev.snapshot().spi.transport.busy,true,'next epoch active SPI');
  else c(Array.from(cpu.m.slice(OUT+40,OUT+43)),[128,0x92,0],'fresh SPI completion');
  prior={scratch:rewrite.scratch,session:rewrite.session,durable:original.durable};
  transitions.push({cause,policy,before,absolute,observed:flatten(expected)});
 }
 c(peers,[[0,0x71],[1,0x71],[2,0x71]],'one CPU SPI request per epoch');
 const snapshot=storage.capture(cpu.m);guard(()=>storage.write(0x6000),/read-only/);s(storage.capture(cpu.m),snapshot,'no durable write mutation');
 absoluteCycles+=absolute;diagnostics.push({first,second,p1,p2,transitions,fixtureSha256:createHash('sha256').update(JSON.stringify(chunks)).digest('hex')});
}
// The storage policy is independent of the host-supplied cause; all ordered pairs exercised.
for(const first of causes)for(const second of causes)for(const p1 of ['clear','retain'])for(const p2 of ['clear','retain'])runCase(first,second,p1,p2,diagnostics.length);
// Independent backing arrays and a second storage device with the same initial state.
const base=state(7),a=new Uint8Array(65536),b=new Uint8Array(65536),f=createResetStorageFixture(base),g=createResetStorageFixture(base);f.init(a);g.init(b);a[0x0300]=0xfa;
const child=f.restart(a,'clear');s(g.capture(b),base,'independent device backing and durable');s(child.capture(a).session,new Uint8Array(16),'child clear');
console.log(JSON.stringify({cases:diagnostics.length,resets,instructions,absoluteCycles,checks,totalChecks:Object.values(checks).reduce((a,b)=>a+b,0),diagnostics}));
