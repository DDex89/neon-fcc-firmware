# FCC Stock S01 — reset cause and heater admission producers (F04)

2026-12-04 · FCC-stock/S01/RESET-ADMISSION-10. Source pin 27b9729283605993335a95dfd3ee51c71b589505 (reset audit; relevant ASM unchanged in reviewed later documentation commits). Central preflight 000f2205fbca991dfc9d3453ddefcab2dd2a2e65. Both B4CC stock images 5007033/5269718 restored in memory from the same previously independently hash-verified Enhanced-255 inputs; no fresh full SHA calculation in this session. No firmware/calibration/CI/hardware changes.

## Reset vectors and diagnostic cause

Per ROM 11 vectors x 3 marker states (AAA5, exact sum, 5555) x 2 prior cause bytes (00,51) x 2 entry stack pointers (04FF,04E0) =132 cases. Actual ordinary vector entries via emulator enterInterrupt from PC1234 with adjacent byte56; COP/clock/RESET entered via read vector target with no fabricated IRQ frame. For reset-type entries supplied bytes at SP+9/10 =78/9A; not electrical reset frame or physical stack contents. Fixed ADC, instruction-count TCNT, no automatic IRQ after entry. Exact stock bytes, strict instruction execution; EEPROM window seeded from dump. Run to first Main9280, inspect at common init8E47 and first Main. 264 final cases, 2904 grouped predicates, zero mismatch. 88 warm/176 cold; 192 ordinary vector entries, 72 reset-type entries. Initial exploratory marker oracle incorrectly assumed generic cold marker5555; corrected from actual DECB/STAB Temp4 at trap tail, excluded exploratory counts.

| Vector | Target | Cause |
|---|---|---|
|FFD6/FFD8/FFF0|8D7F|01|
|FFE6|8D97|40|
|FFF2|8D9B|80|
|FFF4|8D83|02|
|FFF6|8D93|20|
|FFF8|8D8F|10|
|FFFA|8D87|04|
|FFFC|8D8B|08|
|FFFE|8DEB|ordinary checksum|

Trap ORs cause into BYTE00 before common init. Warm trap with AAA5 retains accumulated cause and 13 adaptive bytes70..7C. Cold trap with non-AAA5 replaces accumulated cause with current cause via Temp0 cold copy; adaptive cells zero; marker becomes original high byte plus A4 low (sum seed ->05A4, invalid5555->55A4). Temp4 aliases low byte of Temp3, DECB from A5 to A4. Ordinary RESET with valid checksum keeps prior cause/context and cells, marks AAA5; otherwise cold marker0 and clears cause/context/cells. All first Main SP04FF/I=0. Ordinary accepted-vector PC1234 is recorded as3456, because TSX+8 reads PCL and following byte, not PCH/PCL. COP/clock model records supplied789A; not a real PC or physical frame claim. Ordinary IRQ/SWI/illegal/XIRQ entry tests use explicit emulator frame injection, not proof of actual hardware priority/mask or native opcode exception generation. This extends prior source-only trap analysis and checks actual cause byte00 absent from HEATER-LINK-COP-08; not a rerun of Enhanced. Physical watchdog reset selection and cause lifetime under real power events remain HIL gates.

## Heater admission using actual producers

Per ROM 6 initial runtime values (00,6F,70,71,FE,FF) x 3 MainCounter values (00,FE,FF) x 2 initial stopped bits (0,80) x 2 supplied cam overflow counts (0,2) x 3 supplied battery ADC bytes (A1,A2,A3) x 2 key inputs =432 cases. Actual E8EA OBD init on zero RAM ->80/80; seed runtime/counter/stopped/cam and countdown1; actual F88C increment/stall procedure; actual E229 ADC acquisition with supplied ADR2/3 (battery selected, O2=100); actual FB10 until return1200 (key on), admission94CA, or reject97D8. No heater execution beyond admission; no full engine waveform, no time-compression claim beyond selected predecessor. Producer composition is prior Main counter update followed by next ADC/key-off check, with intervening calls omitted; not a continuous Main trace.

Both images have same CC95=A2/CC96=70. Independent oracle increments runtime only at counterFF wrap when initial stopped clear, saturates FF; subsequently cam>=2 sets stopped. ADC store is actual; supplied voltage conversion not physical. Key on clears countdown and returns. Key off with countdown1 enters heater gate if enabled and post-producer runtime>=70 and battery>=A2. All 864 cases,6048 grouped checks zero mismatch. Per ROM 100 admit/116 reject/216 cancel; 4 cross from 6F to70 and admit, 74 admitted with stopped bit set after producer. Example initial runtime6F, counterFF, stopped0, cam2, ADC A3, key-off -> runtime70, stopped80, admission94CA. Runtime increment precedes stall detection; no new claim of bug or natural engine reachability. This does not repeat previous heater-duration or compressed timeout matrices. Initial missing peripheral write callback failed before execution; excluded.

## Remaining F04 and S01

1128 final selected fixtures,8952 grouped checks. No standalone regression file saved; functions actually executed in session. Reset cause/marker semantics and composed actual admission producers now qualified in selected stock B4CC conditions. F04 remains open for natural Main/engine-to-heater trajectory, competing DTC and EEPROM request lifetime, scheduled-family EMR witness (F01/F02 prerequisite). F03 long natural heat/cool timeout unchanged; F01 exact active-family images still not built here. Preserve parallel Family C/854/C4 work. S01 stays open; no global stage advance, firmware, XDF, calibration, CI or hardware changes.
