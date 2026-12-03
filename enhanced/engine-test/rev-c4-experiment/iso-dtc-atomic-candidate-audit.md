# DTC atomic publication candidate — 2026-12-03

Status: source-level design and abstract model only. No firmware patch, ROM,
calibration, original src/, workflow or BIN/XDF changes. No CI requested.
Baseline: publication audit 579593312b3240b2b3408ae44c6a910901c5233b and
TODO e7997393996d9fe7c7b89aaade88268734d19ab9. Source checked:
src/code/15_fault_monitors.asm, L5B83..L5BB3. OEM ROM fetch via connector
returned 404; no new opcode/ROM verification was possible in this turn.

## Critical section
Begin before LDD $04,Y / ABX / BITA $00,X and end after STAA $00,X.
Masking only STAB 010D and STAA bitmap does not protect the earlier
test-and-set or ORAA read/STA write if a competing producer is possible.
Competing producer nesting is an injected condition, not a demonstrated
normal ECU trajectory. Do not conflate this with the earlier selected
TOC1 service03 reader witness.

Important ABI detail: INCB does not change HC11 C. The adjacent BCC
must be modeled using the incoming carry (not an inferred overflow from
INCB). Preserve existing behavior, including artificial carry/count
combinations; no change to saturation policy proposed.

## Proposed source-only design
Use an I-dependent dispatch to a shared copy of the OEM block. Entry
TPA / BITA #$10 / BNE masked; clear-I route SEI / BSR update / CLI /
JMP continuation; set-I route BSR update / JMP continuation.
The update subroutine copies LDD $04,Y through STAA $00,X, then RTS.
LDD overwrites A and B and sets NZV; the entry BITA preserves C and H.
CLI is used only on the path that entered with I=0, never unconditionally
from an IRQ-callable path. Assumes ordinary IRQ preserves interrupted
registers/CCR and no XIRQ/reset inside this critical section.

Estimated original block length 28 bytes, candidate 46 bytes plus
3-byte hook, +2 stack bytes during BSR. Estimate only: hook address,
all incoming relative/indexed/indirect edges, code-cave ownership,
branch encodings, flags (including full CCR), actual stack watermark and
timer latency must be checked on current C4 bytes before integration.
Nominal cycle estimate using LDD Y=6, ABX=3, BITA X=4, branch=3,
BRCLR Y=8, LDAB extended=4, INCB=2, LDAB immediate=2, STAB=4,
ORAA=4, STAA=4, BSR=6, RTS=5, CLI=2:
longest copied block 47 E cycles, from SEI completion to CLI completion
60 E cycles (~30 us at assumed 2 MHz), plus any hardware interrupt
recognition delay; overhead 28 E cycles clear-I or 24 set-I, including
hook JMP and return JMP. Not a validated timing or stack bound.

## Executed abstract model
8 one-hot masks x 256 bitmap bytes x 256 count bytes x emission flag
x incoming carry x incoming I = 4,194,304 cases.
Data-path A/B/count/bitmap/I expected-result disagreements: 0.
Count-changed mixed publication snapshots eligible with incoming I=0:
523,264 original, 0 proposed. This counts one abstract snapshot per
eligible case, not physical arrival times.
Injected stale ORAA/STA two-producer model: 3,584 lost distinct-bit
updates original, 0 serialized. Same-bit count and complete IRQ/producer
reachability not proved. Full CCR and machine stack not executed.

Reproduction (JavaScript, abstract model):
```js
let total=0,fail=0,oldMixed=0,newMixed=0,oldLost=0,newLost=0;
for(let mask=1;mask<256;mask*=2)
for(let bits=0;bits<256;bits++)
for(let count=0;count<256;count++)
for(let e=0;e<2;e++)
for(let c=0;c<2;c++)
for(let i=0;i<2;i++){
 let fresh=!(bits&mask)&&e;
 let b=fresh?(c?255:(count+1)&255):0x13;
 let expectedCount=fresh?b:count, expectedBits=bits|mask;
 let a=mask,bb=0x13,ram=count,bitmap=bits,I=i;
 let savedI=I;if(!I)I=1;
 if(!(a&bitmap)&&e){bb=ram;bb=(bb+1)&255;if(c)bb=255;ram=bb}
 if(fresh&&ram!==count&&!I)newMixed++;
 a|=bitmap;bitmap=a;if(!savedI)I=0;
 if(a!==expectedBits||bb!==b||ram!==expectedCount||
    bitmap!==expectedBits||I!==i)fail++;
 if(!i&&fresh&&expectedCount!==count)oldMixed++;
 total++;
}
for(let a=1;a<256;a*=2)
for(let b=1;b<256;b*=2)
for(let initial=0;initial<256;initial++){
 if(initial&a||initial&b)continue;
 let expected=initial|a|b;
 if((initial|a)!==expected)oldLost++;
 if(((initial|a)|b)!==expected)newLost++;
}
console.log({total,fail,oldMixed,newMixed,oldLost,newLost});
```

## Remaining gates
Atomic publication does not prevent arbitrary insertions/erasures between
ISO pages. Independently prove pagination bounds or cancellation/snapshot
semantics. Check actual complete TOC1 traces including DTC path, deadlines,
timer wrap and nested stack; do not add the estimated masked cost to an
unrelated conditional TOC1 bound as if it were WCET. Preserve C4 positive
gauge guard, keep AIS and RPM rounding separate. 05293190AC AttributeError
remains separate. No engine release.
