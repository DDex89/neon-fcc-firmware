import {machine} from './verify_fcc_binary_isr.mjs';
const totals={logical:{encodings:0,cases:0,checks:0},unary:{encodings:0,cases:0,checks:0},shift:{encodings:0,cases:0,checks:0},wordShift:{encodings:0,cases:0,checks:0},mask:{encodings:0,cases:0,checks:0}};
const start=0x8000,edges=[0,1,15,16,127,128,254,255];
const nz=(v,sign)=>(v>=sign?8:0)|(v===0?4:0);
function fixture(group,kind,reg,mode,page,op,bits,cost){
 const header=page?[page,op]:[op],binary=group==='logical'||group==='mask';
 const args=mode==='inh'?[]:mode==='ext'?[0x60,0]:[0x80];
 if(group==='mask')args.push(0);
 const bytes=[...header,...args],cpu=machine({cpuOnly:true,chunks:[{start,bytes}]});
 const addr=mode==='imm'?start+header.length:mode==='dir'?0x80:mode==='ext'?0x6000:mode==='x'?0x4080:mode==='y'?0x5080:null;
 const t=totals[group];t.encodings++;
 const sign=2**(bits-1),max=sign*2-1,mem=reg==='m';
 function test(l,r,cc){
  const init={a:0x5a,b:0xa5,x:0x4000,y:0x5000,sp:0x4ff,cc};
  if(reg==='d'){init.a=l>>>8;init.b=l&255;}else if(!mem)init[reg]=l;
  if(addr!==null)cpu.m[addr]=mem?l:r;
  if(group==='mask')cpu.m[start+bytes.length-1]=r;
  const neighbor=addr!==null&&mode!=='imm'?addr+1:null;
  if(neighbor!==null)cpu.m[neighbor]=0x6b;
  cpu.start(start,init);const st=cpu.tick();
  let v=l,c=cc&1,ov=0;
  switch(kind){
   case 'and':case 'bit':v=l&r;break;
   case 'or':case 'set':v=l|r;break;
   case 'xor':v=l^r;break;
   case 'clearBits':v=l&(255-r);break;
   case 'neg':v=(max+1-l)&max;c=+(l!==0);ov=+(l===sign);break;
   case 'com':v=max-l;c=1;break;
   case 'inc':v=(l+1)&max;ov=+(l===sign-1);break;
   case 'dec':v=(l+max)&max;ov=+(l===sign);break;
   case 'clr':v=0;c=0;break;
   case 'tst':c=0;break;
   case 'asl':case 'rol':v=(l*2+(kind==='rol'?(cc%2):0))%(max+1);c=+(l>=sign);ov=+(+(v>=sign)!==c);break;
   case 'asr':case 'lsr':case 'ror':v=Math.floor(l/2)+(kind==='asr'&&l>=sign||kind==='ror'&&cc%2?sign:0);c=l%2;ov=+(+(v>=sign)!==c);break;
   default:throw Error('unknown oracle kind');
  }
  const flags=(cc&0xf0)|nz(v,sign)|(ov*2)|c;
  const dst=kind==='bit'||kind==='tst'?l:v,expected={...init};
  if(reg==='d'){expected.a=dst>>>8;expected.b=dst&255;}else if(!mem)expected[reg]=dst;
  const checks=[st.a===expected.a,st.b===expected.b,st.x===expected.x,st.y===expected.y,st.sp===expected.sp,st.cc===flags,st.pc===start+bytes.length,st.steps===1,cpu.clock()===cost,addr===null||cpu.m[addr]===(mem?dst:r),neighbor===null||cpu.m[neighbor]===0x6b];
  t.cases++;t.checks+=checks.length;
  if(checks.some(x=>!x))throw Error(JSON.stringify({group,kind,reg,mode,page,op,l,r,cc,flags,expected,st,checks}));
 }
 if(binary){
  for(let l=0;l<256;l++)for(let r=0;r<256;r++)test(l,r,(l^r)&255);
  for(const l of edges)for(const r of edges)for(let cc=0;cc<256;cc++)test(l,r,cc);
 }else if(bits===8){for(let l=0;l<256;l++)for(let cc=0;cc<256;cc++)test(l,0,cc);}
 else{
  for(let l=0;l<65536;l++)for(const cc of [0,1,254,255])test(l,0,cc);
  for(const l of [0,1,0xff,0x100,0x7fff,0x8000,0xff00,0xfffe,0xffff])for(let cc=0;cc<256;cc++)test(l,0,cc);
 }
}
for(const [kind,low] of [['and',4],['bit',5],['xor',8],['or',10]])for(const reg of ['a','b'])for(const mode of ['imm','dir','ext','x','y'])fixture('logical',kind,reg,mode,mode==='y'?0x18:0,(reg==='a'?0x80:0xc0)+low+({imm:0,dir:0x10,ext:0x30,x:0x20,y:0x20}[mode]),8,({imm:2,dir:3,ext:4,x:4,y:5}[mode]));
for(const [group,kind,low] of [['unary','neg',0],['unary','com',3],['unary','dec',10],['unary','inc',12],['unary','tst',13],['unary','clr',15],['shift','lsr',4],['shift','ror',6],['shift','asr',7],['shift','asl',8],['shift','rol',9]]){
 for(const reg of ['a','b'])fixture(group,kind,reg,'inh',0,(reg==='a'?0x40:0x50)+low,8,2);
 for(const mode of ['ext','x','y'])fixture(group,kind,'m',mode,mode==='y'?0x18:0,(mode==='ext'?0x70:0x60)+low,8,mode==='y'?7:6);
}
for(const [kind,op] of [['lsr',4],['asl',5]])fixture('wordShift',kind,'d','inh',0,op,16,3);
for(const [kind,lo] of [['set',0],['clearBits',1]])for(const mode of ['dir','x','y'])fixture('mask',kind,'m',mode,mode==='y'?0x18:0,(mode==='dir'?0x14:0x1c)+lo,8,mode==='dir'?6:mode==='x'?7:8);
console.log(JSON.stringify(totals));
