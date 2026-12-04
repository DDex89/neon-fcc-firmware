// Post-trap temperature sentinel analysis, selected arithmetic only.
import {readFileSync} from 'node:fs';
function sentinel(m){
 const sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+p.toString(16));},word=p=>m[p]*256+m[p+1];
 sig(0x8d9d,"0f d7 f4 da 00 d7 00");sig(0x8e8f,"dc 03 1a 83 aa a5 27 3e 96 f4 97 00");sig(0x8ed5,"5f e7 00 08 8c 00 ff 23 f8 5f 18 e7 00 18 08 18 8c 02 ff 23 f5");
 sig(0x2480,"f6 01 fd c4 c0 54 54 ce 24 3c 3a 96 90 08 08 08 08 1a ee 00 18 a1 00 25 f4");
 sig(0xfa9d,"18 ce 00 00 e6 00 18 3a 08 c6 04 a1 00 22 04 5f 20 1c 3a 18 09 27 f8 a1 04 24 f7");
 function temp(p,a){let n=m[p],x=p+1;if(a<=m[x])return m[x+1];while(--n){if(a<m[x+4]){let delta=a-m[x];return (m[x+1]+delta*m[x+2]+((delta*m[x+3]+128)>>8))&255;}x+=4;}return m[x+1];}
 function scan(g,t,cause,low=0){let start=0x2440+g*16,x=start,steps=0;while(x<0x2480){let ptr=word(x),v=ptr===0?cause:m[ptr];steps++;if(t>=v)return {x,steps,flag:low|m[x+3],cross:x>=start+16,code:false};x+=4;}let ptr=word(x);if(ptr!==0xf601)throw Error("code pointer");steps++;if(t>=m[ptr])return {x,steps,flag:low|m[x+3],cross:true,code:true};return {x,steps,cross:true,code:true,unresolved:true};}
 let ranges=[],stats=[],witnesses=[],tests=0,allMasks={tests:0,cross:0,code:0,unresolved:0};
 for(let p of [0xe1ff,0xe21a]){let vals=Array.from({length:256},(_,a)=>temp(p,a));ranges.push({p,min:Math.min(...vals),max:Math.max(...vals),validInputMin:Math.min(...vals.slice(26,254)),validInputMax:Math.max(...vals.slice(26,254))});}
 for(let c of [0,1,2,4,8,16,32,64,128]){let s={cause:c,tests:0,cross:0,code:0,unresolved:0,validCross:0,validStartupCross:0};for(let p of [0xe1ff,0xe21a])for(let a=0;a<256;a++)for(let g=0;g<4;g++){let t=temp(p,a),z=scan(g,t,c),ref=scan(g,t,0);tests++;s.tests++;if(z.cross){s.cross++;if(a>=26&&a<=253){s.validCross++;if(g===0)s.validStartupCross++;if(c===128&&g===0&&p===0xe1ff&&witnesses.length<3)witnesses.push({cause:c,adc:a,temp:t,group:g,actual:z,expected:ref});}}if(z.code)s.code++;if(z.unresolved)s.unresolved++;}
 stats.push(s);}
 for(let c=0;c<256;c++)for(let g=0;g<4;g++)for(let t=0;t<256;t++){let z=scan(g,t,c);allMasks.tests++;if(z.cross)allMasks.cross++;if(z.code)allMasks.code++;if(z.unresolved)allMasks.unresolved++;}
 return {ranges,stats,witnesses,tests,allMasks,scope:"Selected arithmetic + post-trap RAM/sensor state; not full reset/ADC/peripheral trace. Stop at first code entry if comparison fails, do not invent subsequent memory values."};
}
for(const path of process.argv.slice(2)){let b=readFileSync(path);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(sentinel(m),null,2));}
