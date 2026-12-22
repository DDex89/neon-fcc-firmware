// Verify reusable generic reset fixture against the existing contract and fresh-instance isolation.
import assert from 'node:assert/strict';
import {resetFixtureContract,createSyntheticResetFixture} from './fcc_synthetic_reset_fixture.mjs';
let checks=0,contractCases=0,fixtureCases=0;
const eq=(a,b,s)=>{checks++;assert.deepEqual(a,b,s)};
const reject=fn=>{checks++;assert.throws(fn)};
for(let p=0;p<4;p++)for(let r=0;r<8;r++)for(let spr=0;spr<4;spr++)
for(const baudPolicy of ['summary','retain'])for(let ccSeed=0;ccSeed<256;ccSeed++){
 const priorBaud=p*16+r,priorSpcr=252|spr,c=resetFixtureContract({baudPolicy,priorBaud,priorSpcr,ccSeed});
 eq(c,{cc:ccSeed|208,ccKnownMask:208,init:1,spcr:4+spr,spcrResetMask:252,baud:baudPolicy==='summary'?4:r,baudPolicy},'explicit initialization contract');
 contractCases++;
}
for(const timerOrder of ['clearWins','setWins'])for(const wordBus of [false,true])
for(const priorBaud of [0,18,55])for(const baudPolicy of ['summary','retain'])
for(const priorSpcr of [0,1,2,3]){
 const opt={timerOrder,wordBus,priorBaud,baudPolicy,priorSpcr,ccSeed:85,nops:3};
 const a=createSyntheticResetFixture(opt),b=createSyntheticResetFixture(opt),initial=b.snapshot();
 eq(a.snapshot(),initial,'identical fresh instances');
 eq(initial.clocks,[0,0,0],'fresh local clocks');
 eq(initial.cpu.cc,213,'explicit CCR seed');
 eq(initial.compare,[65535,65535,65535,65535,65535],'timer compare reset values');
 eq([initial.init,initial.spcr,initial.sci.baud],[1,4+priorSpcr,baudPolicy==='summary'?4:priorBaud&7],'explicit register snapshot');
 for(let i=1;i<=3;i++){
  const s=a.step();eq(s.clocks,[2*i,2*i,2*i],'shared clocks');
  eq(s.executed,i,'step count');eq(b.snapshot(),initial,'independent fresh instance');
 }
 const last=a.snapshot();reject(()=>a.step());eq(a.snapshot(),last,'exhausted fixture unchanged');
 eq(b.step().clocks,[2,2,2],'second fixture advances independently');fixtureCases++;
}
const valid={timerOrder:'clearWins',wordBus:false,priorBaud:0,baudPolicy:'retain',priorSpcr:0,ccSeed:0,nops:1};
for(const bad of [{nops:0},{nops:1025},{wordBus:1},{timerOrder:'unknown'},{ccSeed:256},{priorSpcr:-1},{priorBaud:128},{baudPolicy:'unknown'}])reject(()=>createSyntheticResetFixture({...valid,...bad}));
console.log(JSON.stringify({checks,contractCases,fixtureCases},null,2));
