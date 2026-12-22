import {machine} from './verify_fcc_binary_isr.mjs';
const totals={byte:{cases:0,checks:0,encodings:0},word:{cases:0,checks:0,encodings:0},inherent:{cases:0,checks:0,encodings:0}};
const modes=['imm','dir','ext','x','y'];
const offset={imm:0,dir:0x10,ext:0x30,x:0x20,y:0x20};
const costs={imm:2,dir:3,ext:4,x:4,y:5};
const signed=(n,bits)=>n>=2**(bits-1)?n-2**bits:n;
function run(group,reg,kind,bits,mode,page,op,cost){
 const header=page?[page,op]:[op];
 const operand=mode==='inh'?[]:mode==='ext'?[0x60,0]:mode==='imm'&&bits===16?[0,0]:[0x80];
 const bytes=[...header,...operand],start=0x8000;
 const cpu=machine({cpuOnly:true,chunks:[{start,bytes}]});
 const max=2**bits-1,sign=2**(bits-1),add=kind==='add',cmp=kind==='cmp',half=add&&bits===8;
 const t=totals[group];t.encodings++;
 function test(l,r,cc){
  const init={a:0x5a,b:0xa5,x:0x4000,y:0x5000,sp:0x4ff,cc};
  if(reg==='d'){init.a=l>>>8;init.b=l&255;}else init[reg]=l;
  if(mode==='inh')init.b=r;
  const address=mode==='imm'?start+header.length:mode==='dir'?0x80:mode==='ext'?0x6000:mode==='x'?(init.x+0x80)&65535:mode==='y'?(init.y+0x80)&65535:null;
  if(address!==null){
   if(address>=start&&address<start+bytes.length&&mode!=='imm')throw Error('fixture collision');
   if(bits===16){cpu.m[address]=r>>>8;cpu.m[(address+1)&65535]=r&255;}else cpu.m[address]=r;
  }
  cpu.start(start,init);const st=cpu.tick();
  const raw=add?l+r:l-r,res=raw&max,sv=add?signed(l,bits)+signed(r,bits):signed(l,bits)-signed(r,bits);
  const flags=(cc&(half?0xd0:0xf0))|(res>=sign?8:0)|(res===0?4:0)|(sv< -sign||sv>=sign?2:0)|(raw<0||raw>max?1:0)|(half&&(l%16+r%16>=16)?32:0);
  const expected={...init};if(!cmp){if(reg==='d'){expected.a=res>>>8;expected.b=res&255;}else expected[reg]=res;}
  const checks=[st.a===expected.a,st.b===expected.b,st.x===expected.x,st.y===expected.y,st.sp===expected.sp,st.cc===flags,st.pc===start+bytes.length,st.steps===1,cpu.clock()===cost,address===null||(bits===16?(cpu.m[address]*256+cpu.m[(address+1)&65535]===r):cpu.m[address]===r)];
  t.cases++;t.checks+=checks.length;
  if(checks.some(x=>!x))throw Error(JSON.stringify({group,reg,kind,bits,mode,page,op,l,r,cc,flags,expected,st,checks}));
 }
 if(bits===8&&(mode==='imm'||mode==='inh'))for(let l=0;l<=max;l++)for(let r=0;r<=max;r++)test(l,r,(l^r)&255);
 if(bits===16&&mode==='imm')for(let v=0;v<=max;v++)for(const e of [0,1,0x7fff,0x8000,0xffff]){test(v,e,(v^e)&255);test(e,v,(v+e)&255);}
 const edges=bits===8?[0,1,15,16,127,128,255]:[0,1,0xff,0x100,0x7fff,0x8000,0xff00,0xfffe,0xffff];
 for(const l of edges)for(const r of edges)for(let cc=0;cc<256;cc++)test(l,r,cc);
}
for(const reg of ['a','b'])for(const kind of ['add','sub','cmp'])for(const mode of modes)run('byte',reg,kind,8,mode,mode==='y'?0x18:0,(reg==='a'?0x80:0xc0)+({add:11,sub:0,cmp:1}[kind])+offset[mode],costs[mode]);
for(const kind of ['add','sub','cmp'])run('inherent','a',kind,8,'inh',0,{add:0x1b,sub:0x10,cmp:0x11}[kind],2);
for(const [reg,kind,base] of [['d','add',0xc3],['d','sub',0x83],['d','cmp',0x83],['x','cmp',0x8c],['y','cmp',0x8c]])for(const mode of modes){
 let page=0;if(reg==='d'&&kind==='cmp')page=mode==='y'?0xcd:0x1a;else if(reg==='x')page=mode==='y'?0xcd:0;else if(reg==='y')page=mode==='x'?0x1a:0x18;else page=mode==='y'?0x18:0;
 const cost=({imm:4,dir:5,ext:6,x:6,y:6}[mode])+(page?1:0);
 run('word',reg,kind,16,mode,page,base+offset[mode],cost);
}
console.log(JSON.stringify(totals));
