import {machine} from './verify_fcc_binary_isr.mjs';

export function qualification(machine) {
 const missing="00:0a 00:0b 00:34 00:35 00:60 00:63 00:64 00:66 00:67 00:68 00:69 00:6a 00:70 00:73 00:77 00:78 00:9d 00:9e 00:9f 00:ae 00:af 00:be 00:bf 18:35 18:60 18:63 18:64 18:66 18:67 18:68 18:69 18:6a 18:6c 18:6d 18:6e 18:6f 18:a0 18:a2 18:a5 18:a8 18:a9 18:aa 18:ae 18:af 18:e2 18:e4 18:e5 18:e8 18:e9 18:ea 18:eb 1a:ac 1a:ef cd:a3 cd:ac cd:ef".split(" ");
 let cases=0,checks=0;const ck=(ok,msg)=>{checks++;if(!ok)throw Error(msg);};
 function cpuFor(p,o,operands=[0x20,0x20]) {
  return machine({chunks:[{start:0xffee,bytes:[0x90,0]},{start:0x9000,bytes:[0x18,0xce,0x91,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},{start:0x9100,bytes:Array(8).fill(0)},{start:0x8000,bytes:[...(p?[p]:[]),o,...operands,0,0]}]});
 }
 const decode=s=>s.split(":").map(x=>parseInt(x,16));
 const init={a:0x12,b:0x34,x:0x4000,y:0x4100,cc:0x80,sp:0x4ff};
 for(const key of missing){const [p,o]=decode(key),cpu=cpuFor(p,o);cpu.start(0x8000,init);cpu.tick();cases++;ck(cpu.state().steps===1,key+" step");ck(cpu.clock()>0,key+" cycles");}
 const unary=missing.filter(k=>{const [p,o]=decode(k);return (p===0||p===0x18)&&o>=0x60&&o<=0x7f&&(o&15)!==14});
 for(const key of unary){const [p,o]=decode(key),cpu=cpuFor(p,o);const address=o>=0x70?0x2020:p?0x4120:0x4020;
  for(let a=0;a<256;a++)for(const cin of [0,1]){
   cpu.m[address]=a;cpu.start(0x8000,{...init,cc:0xf0|cin|14});const kind=o&15;let v=a,c=cin,ov=0;
   if(kind===0){v=(-a)&255;c=+(a!==0);ov=+(a===128);}
   if(kind===3){v=255-a;c=1;}
   if(kind===4||kind===6||kind===7){v=(a>>1)+(kind===6?128*cin:kind===7?a&128:0);c=a%2;ov=+(+(v>=128)!==c);}
   if(kind===8||kind===9){v=(2*a+(kind===9?cin:0))%256;c=+(a>=128);ov=+(+(v>=128)!==c);}
   if(kind===10){v=(a+255)%256;ov=+(a===128);}
   if(kind===12){v=(a+1)%256;ov=+(a===127);}
   if(kind===13)c=0;
   if(kind===15){v=0;c=0;}
   cpu.tick();cases++;const st=cpu.state();const label=key+" "+a+" "+cin;
   ck(cpu.m[address]===(kind===13?a:v),label+" memory");ck(st.cc===(0xf0|(v>=128?8:0)|(v===0?4:0)|(ov?2:0)|c),label+" CCR");ck(st.pc===0x8000+(p?1:0)+1+(o>=0x70?2:1),label+" PC");ck(cpu.clock()===(p?7:6),label+" E cycles");ck(st.a===init.a&&st.b===init.b&&st.x===init.x&&st.y===init.y&&st.sp===init.sp,label+" register preservation");
  }
 }
 const byte=missing.filter(k=>{const [p,o]=decode(k);return p===0x18&&o>=0xa0&&![0xe,0xf].includes(o&15)});
 const signed=v=>v>=128?v-256:v;
 for(const key of byte){const [p,o]=decode(key),cpu=cpuFor(p,o),isB=o>=0xc0,kind=o&15;
  for(const a of [0,1,15,16,63,64,126,127,128,129,191,254,255])for(let b=0;b<256;b++)for(const ci of [0,1]){
   cpu.m[0x4120]=b;cpu.start(0x8000,{...init,a:isB?init.a:a,b:isB?a:init.b,cc:0xf0|ci});let v,c=ci,h=1,ov=0;
   if(kind===0||kind===2){const n=kind===2?ci:0,raw=a-b-n,sg=signed(a)-signed(b)-n;v=raw&255;c=+(raw<0);ov=+(sg< -128||sg>127);}
   else if(kind===9||kind===11){const n=kind===9?ci:0,raw=a+b+n,sg=signed(a)+signed(b)+n;v=raw&255;c=+(raw>255);ov=+(sg< -128||sg>127);h=+((a%16+b%16+n)>15);}
   else v=kind===4||kind===5?a&b:kind===8?a^b:a|b;
   cpu.tick();cases++;const st=cpu.state(),label=key+" "+a+" "+b+" "+ci;
   ck((isB?st.b:st.a)===(kind===5?a:v),label+" accumulator");ck((isB?st.a:st.b)===(isB?init.a:init.b),label+" other accumulator");ck(st.cc===(0xd0|(h?32:0)|(v>=128?8:0)|(v===0?4:0)|(ov?2:0)|c),label+" CCR");ck(cpu.m[0x4120]===b,label+" read only");ck(st.pc===0x8003&&cpu.clock()===5,label+" PC/cycles");
  }
 }
 return {cases,checks,encodings:missing.length,unary:unary.length,byte:byte.length};
}

console.log(JSON.stringify(qualification(machine),null,2));
