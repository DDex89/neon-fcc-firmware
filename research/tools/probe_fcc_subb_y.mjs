import fs from 'node:fs';
import {machine} from './verify_fcc_binary_isr.mjs';
function opcodeTest(machine,fixture){let cpu=machine({...fixture,chunks:[...fixture.chunks,{start:0x1100,bytes:[0x18,0xe0,0x07]}]});let errors=0,cases=0;for(let b=0;b<256;b++)for(let v=0;v<256;v++)for(let cc of [0xd0,0xf1]){cpu.m[0x207]=v;cpu.m[0x107]=v^255;cpu.start(0x1100,{a:0x5a,b,x:0x100,y:0x200,cc});cpu.tick();const z=cpu.state(),r=(b-v)&255,expected=(cc&0xf0)|(b<v?1:0)|((b^v)&(b^r)&128?2:0)|(r===0?4:0)|(r&128?8:0);cases++;if(z.b!==r||z.a!==0x5a||z.x!==0x100||z.y!==0x200||z.cc!==expected||z.pc!==0x1103||cpu.clock()!==5)errors++;}return{cases,errors}}
const fixture=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_BINARY_ISR_FIXTURE.json',import.meta.url),'utf8'));
const r=opcodeTest(machine,fixture);if(r.errors||r.cases!==131072)throw Error(JSON.stringify(r));console.log(JSON.stringify(r));
