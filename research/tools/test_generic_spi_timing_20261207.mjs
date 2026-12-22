// Standalone ideal SPI clock reference; no ECU/controller integration.
import assert from 'node:assert/strict';
const modes = [[0,0],[0,1],[1,0],[1,1]];
const divisors = [2,4,16,32];
function simulate(cpol,cpha,d,start,parts) {
  let elapsed=0, next=d/2, sck=cpol, edges=0;
  const trace=[];
  for (const dt of parts) {
    elapsed+=dt;
    while (edges<16 && next<=elapsed) {
      sck=1-sck;
      const leading=sck!==cpol;
      trace.push([start+next,sck,cpha===0?leading:!leading]);
      edges++; next+=d/2;
    }
  }
  return {trace,sck,elapsed};
}
let configurations=0,histories=0,checks=0;
const eq=(a,b)=>{assert.deepStrictEqual(a,b);checks++;};
for (let mode=0;mode<modes.length;mode++) {
  const [cpol,cpha]=modes[mode];
  for (const d of divisors) for (const start of [0,1,17,65535]) {
    const duration=8*d;
    const expected=Array.from({length:16},(_,i)=>[start+(i+1)*d/2,[1,0,1,0][(i%2)+2*cpol]^(cpol===1?1:0),i%2===cpha]);
    // Reference explicit physical edge levels: modes 0/1 alternate 1,0; 2/3 alternate 0,1.
    const variants=[[duration],Array(duration).fill(1),[1,duration-1],[duration/2,0,duration/2],[duration+3]];
    for (const parts of variants) {
      const actual=simulate(cpol,cpha,d,start,parts);
      eq(actual.trace,expected);
      eq(actual.trace.filter(e=>e[2]).length,8);
      eq(actual.trace.length,16);
      eq(actual.sck,cpol);
      eq(actual.trace.at(-1)[0],start+duration);
      histories++;
    }
    configurations++;
  }
}
console.log(JSON.stringify({configurations,histories,checks}));
