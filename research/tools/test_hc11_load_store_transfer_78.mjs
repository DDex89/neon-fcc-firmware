import {machine} from './verify_fcc_binary_isr.mjs';
const totals={load8:{encodings:0,cases:0,checks:0},store8:{encodings:0,cases:0,checks:0},load16:{encodings:0,cases:0,checks:0},store16:{encodings:0,cases:0,checks:0},transfer:{encodings:0,cases:0,checks:0}};
const initial={a:0x5a,b:0xa5,x:0x4000,y:0x5000,sp:0x4ff};
const edges=[0,1,0xff,0x100,0x7fff,0x8000,0xff00,0xfffe,0xffff];
const nz=(cc,v,bits)=>(cc&0xf1)|(v>=2**(bits-1)?8:0)|(v===0?4:0);
const set=(st,reg,v)=>{if(reg==='d'){st.a=v>>>8;st.b=v&255;}else st[reg]=v;};
const get=(st,reg)=>reg==='d'?st.a*256+st.b:st[reg];
function check(group,checks,context){const t=totals[group];t.cases++;t.checks+=checks.length;if(checks.some(x=>!x))throw Error(JSON.stringify({group,checks,context}));}
function stateChecks(cpu,st,expected,pc,cost){return [st.a===expected.a,st.b===expected.b,st.x===expected.x,st.y===expected.y,st.sp===expected.sp,st.cc===expected.cc,st.pc===pc,st.steps===1,cpu.clock()===cost,cpu.getPowerMode()==='running'];}
function memoryInstruction(reg,bits,store,mode,page,op,cost){
 const group=(store?'store':'load')+bits,t=totals[group];t.encodings++;
 const head=page?[page,op]:[op],size=bits/8;
 const bytes=[...head,...(mode==='imm'?Array(size).fill(0):mode==='ext'?[0x60,0]:[0x80])];
 const fixtures=[0x8000,0x9000].map(start=>({start,cpu:machine({cpuOnly:true,chunks:[{start,bytes}]})}));
 function test(v,cc){
  const init={...initial,cc};if(store)set(init,reg,v);
  const fixed=mode==='dir'?0x80:mode==='ext'?0x6000:mode==='x'?(init.x+0x80)&65535:mode==='y'?(init.y+0x80)&65535:null;
  const f=fixtures.find(({start})=>fixed===null||[fixed,(fixed+1)&65535,(fixed-1)&65535,(fixed+size)&65535].every(p=>p<start||p>=start+bytes.length));
  if(!f)throw Error('fixture collision');
  const {cpu,start}=f,p=fixed??start+head.length,next=(p+1)&65535,prev=(p-1)&65535,after=(p+size)&65535;
  const write=v=>{cpu.m[p]=size===2?v>>>8:v;if(size===2)cpu.m[next]=v&255;};
  const read=()=>size===2?cpu.m[p]*256+cpu.m[next]:cpu.m[p];
  write(store?(size===2?0x3c69:0x69):v);
  if(fixed!==null){cpu.m[prev]=0x37;cpu.m[after]=0xc2;}
  cpu.start(start,init);const st=cpu.tick(),expected={...init,cc:nz(cc,v,bits)};if(!store)set(expected,reg,v);
  check(group,[...stateChecks(cpu,st,expected,start+bytes.length,cost),read()===v,fixed===null||cpu.m[prev]===0x37,fixed===null||cpu.m[after]===0xc2],{reg,mode,page,op,v,cc,st,expected,p});
 }
 if(bits===8){for(let v=0;v<256;v++)for(let cc=0;cc<256;cc++)test(v,cc);}
 else{for(let v=0;v<65536;v++)for(const cc of [0,255])test(v,cc);for(const v of edges)for(let cc=0;cc<256;cc++)test(v,cc);}
}
for(const [reg,bits,base] of [['a',8,0x86],['b',8,0xc6],['d',16,0xcc],['sp',16,0x8e],['x',16,0xce],['y',16,0xce]])for(const store of [false,true])for(const mode of ['imm','dir','ext','x','y']){
 if(store&&mode==='imm')continue;
 const page=reg==='y'?(mode==='x'?0x1a:0x18):mode==='y'?(reg==='x'?0xcd:0x18):0;
 const op=base+({imm:0,dir:0x10,ext:0x30,x:0x20,y:0x20}[mode])+(store?1:0);
 const cost=({imm:2,dir:3,ext:4,x:4,y:4}[mode])+(bits===16?1:0)+(page?1:0);
 memoryInstruction(reg,bits,store,mode,page,op,cost);
}
function transfer(name,bytes,cost,generate,oracle){
 totals.transfer.encodings++;const start=0x8000,cpu=machine({cpuOnly:true,chunks:[{start,bytes}]});
 generate((a,b,cc)=>{const init={...initial,cc},expected={...init};oracle(init,expected,a,b,cc);cpu.start(start,init);const st=cpu.tick();check('transfer',stateChecks(cpu,st,expected,start+bytes.length,cost),{name,a,b,cc,st,expected});});
}
const byteCases=fn=>{for(let a=0;a<256;a++)for(let cc=0;cc<256;cc++)fn(a,0,cc);};
const wordCases=fn=>{for(let a=0;a<65536;a++)for(const cc of [0,255])fn(a,0,cc);for(const a of edges)for(let cc=0;cc<256;cc++)fn(a,0,cc);};
const pairCases=fn=>{for(let a=0;a<65536;a++){fn(a,0xa55a,0);fn(0x5aa5,a,255);}for(const a of edges)for(const b of edges)for(let cc=0;cc<256;cc++)fn(a,b,cc);};
for(const [name,src,dst,op] of [['TAB','a','b',0x16],['TBA','b','a',0x17]])transfer(name,[op],2,byteCases,(i,e,a,b,cc)=>{i[src]=e[src]=a;e[dst]=a;e.cc=nz(cc,a,8);});
transfer('TAP',[6],2,byteCases,(i,e,a,b,cc)=>{i.a=e.a=a;e.cc=(a&0xbf)|(a&cc&0x40);});
transfer('TPA',[7],2,byteCases,(i,e,a,b,cc)=>{i.a=a;e.a=cc;});
for(const [reg,page] of [['x',0],['y',0x18]]){
 const op=n=>page?[page,n]:[n],cost=page?4:3;
 transfer('TS'+reg.toUpperCase(),op(0x30),cost,wordCases,(i,e,a)=>{i.sp=e.sp=a;e[reg]=(a+1)&65535;});
 transfer('T'+reg.toUpperCase()+'S',op(0x35),cost,wordCases,(i,e,a)=>{i[reg]=e[reg]=a;e.sp=(a-1)&65535;});
 transfer('XGD'+reg.toUpperCase(),op(0x8f),cost,pairCases,(i,e,a,b)=>{set(i,'d',a);i[reg]=b;set(e,'d',b);e[reg]=a;});
}
console.log(JSON.stringify(totals));
