// Standalone ordinary SPI reference exercise; no ECU, MMIO, or device I/O.
import assert from 'node:assert/strict';

// One ideal synchronous, MSB-first, full-duplex byte exchange.
function exchange(a, b) {
  const history = [];
  for (let i = 0; i < 8; i++) {
    const outA = (a >>> 7) & 1;
    const outB = (b >>> 7) & 1;
    a = ((a << 1) | outB) & 255;
    b = ((b << 1) | outA) & 255;
    history.push([outA, outB, a, b]);
  }
  return history;
}
const bits = n => n.toString(2).padStart(8, '0');
let pairs = 0, clocks = 0, checks = 0;
for (let a = 0; a < 256; a++) {
  for (let b = 0; b < 256; b++) {
    const A = bits(a), B = bits(b);
    const history = exchange(a,b);
    for (let k = 1; k <= 8; k++) {
      // Independent string-prefix/suffix oracle; eighth state is byte swap.
      const expected = [Number(A[k-1]), Number(B[k-1]),
        parseInt(A.slice(k) + B.slice(0,k),2),
        parseInt(B.slice(k) + A.slice(0,k),2)];
      assert.deepStrictEqual(history[k-1], expected);
      clocks++; checks++;
    }
    pairs++;
  }
}
console.log(JSON.stringify({pairs,clocks,checks}));
