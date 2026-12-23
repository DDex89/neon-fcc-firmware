# O2 branch targets overwritten by Rev C: confirmation and repair (2026-12-23)

Affects Alpha Rev C, C1, C2, C3 and the C4 layers up to ISO-Y. The original firmware, the first Alpha and the two 255 kPa
bench images are not affected.

## Defect

Rev C replaced three-byte windows with `JMP` hooks. In two windows the last byte was itself a branch target of code that was
left unchanged.

| Window | Original | Rev C and later | Still branched to from |
|---|---|---|---|
| $4C66-$4C68 | `STAA $AF` / `RTS` | `JMP O2Write` | `BMI` at $4C43, `BHI` at $4C64, both to $4C68 |
| $4D2D-$4D2F | `STAA 0,X` / `CLI` | `JMP AdaptiveWrite` | `BCS` at $4D06, to $4D2F |

`$4D06` is the ordinary path: the adaptive-fuel routine takes it on every main-loop pass until its timer reaches the update
interval. It runs after `SEI`, so skipping the `CLI` returns to the main loop with interrupts masked. In C1 the byte at $4D2F
is `$79`, which executes as `ROL $A600`, a write to ROM. The `$4C68` branches are taken when an O2 update is rejected.

First reported in the research notes as O2-ADAPTIVE-02 and O2-LIVE-TARGETS-03; the pages of the published images did not
mention it until now.

## Repair

`build_o2_targets_experiment.py` is a new top layer over C4+DTC+sentinel+ISO-Y. It changes 22 bytes including the checksum
byte at $FF50, and no calibration, vector, RAM or stack use.

- `$4C43` and `$4C64` now branch to the untouched `RTS` at `$4C1E`.
- `$4D06-$4D1C` is rewritten in place: one `CLI` serves both timer outcomes and a second `BCS` skips the arithmetic. The
  three bytes come from using the result sign instead of reloading the cell when the addition overflows.

Result: SHA-256 `5a264d8427b8815a311e08375385076e68827976ef7a91518e443f7a26ea6cc1`. No BIN is published.

## Verification

`verify_o2_targets.mjs` uses the original 5007033 image as the oracle and compares A, B, X, Y, SP, condition codes and RAM
$0000-$03FF at return, in vacuum, where the Rev C pressure gate should be transparent.

| Image | Adaptive, 215,040 cases: differ | of these, returned or stopped with interrupts masked | O2 tail, 9,216 cases: differ |
|---|---:|---:|---:|
| Repaired C4 | 0 | 0 | 0 |
| Rev C | 107,520 | 107,520 | 4,590 |
| Rev C1 | 107,520 | 107,520 | 4,590 |
| Rev C2 | 107,520 | 107,520 | 4,590 |
| Rev C3 | 107,520 | 107,520 | 4,590 |

53,508 adaptive cases differ from the original in the carry flag alone, in every image: the pressure gate ends with `CLC`.
`MainSubLoop` is the only caller and the next routine does not read carry. The earlier in-memory test
(`research/tools/probe_fcc_o2_no_cave.mjs`) was also run from the command line for the first time: 324,896 checks passed.

## Check for the same defect elsewhere

`enhanced/tools/check_overlay_targets.py` decodes the original and a modified image from the vectors, entry points and annotated
code pointers and reports branches that enter the middle of an instruction and returns that disappeared under a live branch.

| Image | Findings |
|---|---|
| Original 5007033 and 5269718, first Alpha, both 255 kPa images | 0 |
| Rev C, Rev C1 | the two O2 windows |
| Rev C2, Rev C3 | the two O2 windows and the lost returns at $8058 and $8D03 |
| C4 up to ISO-Y | the two O2 windows |
| Repaired C4 | 0 |

It finds both known defects of this kind without being told where to look, and no others. Run it on every new image.

## Limits

- Emulator only, two routines, selected inputs; boost operation, a full main loop with interrupts and real hardware are not covered.
- The overlay check follows indexed jumps only through annotated pointer tables; computed addresses are not proven.
- C4 keeps the positive-pressure injector lockout. No engine approval.

## Кратко по-русски

Вставки Rev C затёрли `RTS` в `$4C68` и `CLI` в `$4D2F`, хотя на эти адреса по-прежнему переходит исходный код. Второй переход
обычный: он выполняется на каждом проходе, пока таймер адаптации не истёк, и возвращает управление с запрещёнными
прерываниями. Rev C, C1, C2 и C3 отозваны. Исправление на 22 байта внесено верхним слоем C4 и сверено с оригинальной
прошивкой: 224 256 случаев без расхождений, кроме флага переноса, который вызывающий код не читает. Новый BIN не выпущен.
