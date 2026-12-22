# G06 | E9 response timing through the next Link request

Use the [parent evidence](https://github.com/DDex89/ECU-Test-Bench/tree/1cac2d547c80598de520a829e7975f2757ff4c51/validation/hc11_group06_2026-12-20/link_bounded_e9_01). Run `python timing.py PATH_TO_UNPACKED_JSON_DIRECTORY` and compare stdout with timing.txt. The script checks duplicate logs and analyzes 4 × 10 supplied second replies per pass with first reply 00. Synthetic inputs only. No runtime changes. S01 OPEN, integration HOLD.

The first 55/AA COP service pair following E9 moves 8 E cycles later for odd replies. The last interrupt (vector FFE8) precedes the refused $0402 strobe at PC $12BD by 131 E cycles in every measured case. The handler sets TOC1 = TCNT + $03B9 (953 timer ticks) in all cases. This is an observed interval in this fixture.

| ROM | Interrupted PC even / odd | Stop E even / odd | TOC1 even / odd |
|---|---|---|---|
|4874154|FADE / FAD9|81500 / 81500|5343 / 5343|
|5007033|92C2 / 92C2|73811 / 73812|4BC1 / 4BC1|
|5269646|92DE / E68B|81486 / 81486|5340 / 5340|
|5269709|6FDB / 6FD8|81478 / 81481|533E / 533F|

5007033 reads $100E 192 vs 191 times after E9. On 5269646 the stop SP changes from 04F4 to 04F2 despite equal stop times. On 5269709 TCNT changes from 4F85 to 4F86. The only different post-E9 MMIO write value across the paired logs is TOC1 low at $1017 on 5269709. Preserve interrupt timing, stack and timer state when comparing paths. An equal stop address alone cannot justify a default hardware reply.
