# FCC nominal ADC consumer calibration catalogue reconciliation — 2026-12-05

Status: DOCUMENTARY ONLY; stock consumer runtime and physical qualification OPEN. Evidence owner: ECU-Test-Bench. FCC source snapshot 69cebe5d65e113567a6f4571d387de5dc44c3cce. Read-only comparison of [catalogue](https://github.com/DDex89/neon-fcc-firmware/blob/69cebe5d65e113567a6f4571d387de5dc44c3cce/docs/en/calibration_tables.md) (blob ebb8be5c60d94109eb39d7c2db84c05d75255eea) and [variant differences](https://github.com/DDex89/neon-fcc-firmware/blob/69cebe5d65e113567a6f4571d387de5dc44c3cce/docs/en/calibration_variants.md) (blob 5f6e7c49d9c114c301f389c7d225befad1ea01b4). The catalogue identifies 5269718 as factory DOHC manual Racing and 5007033 as Mopar Performance SOHC manual, with identical program code according to the published comparison.

An explicitly selected 19-table set spans cranking, injector voltage offset, load/temperature, BARO, air temperature and AIS compensation. A JavaScript join of table names against the pinned changed-byte list found 13 listed differences and six not listed. Absence from the list is documentary evidence only, not independently verified byte equality. This selection is independent of the earlier conversation's unspecified 11/19 set; do not merge or replace that count.

| Group | Listed as changed (number of bytes in published comparison) | Not listed as changed |
|---|---|---|
| Cranking and supply | STRTFL 10; EPPMUL 5; BATOFF 12 | STFBAR; STFTMP; MAPFAC |
| Warm-up/load | CURV3D 69; CLDLDP 68; CLDLDI 68 | BAROCP |
| BARO | BARENR 8; BARMAP 5 | BARRPM |
| Charge temperature | AIRTMP 8; AIRMAP 10; AIRRPM 6; BASCHG 12 | — |
| AIS | BARAIS 12 | BARFLR |

The published engine-control documentation identifies BATOFF as the battery-voltage injector latency compensation, not a measured voltage transfer characteristic. Separate variant-specific expected results are required. No raw table reconstruction, physical unit conversion, or executable firmware qualification claimed.

## Reuse
- [Stock ADC observation](../stock_adc_observe/README.md): 12 historical runs, 12608 completed conversions; 20 interrupted conversions remain unresolved. No new runs counted.
- [Bench ADC numerical qualification](https://github.com/DDex89/ECU-Test-Bench/blob/de384a0f42a68e70b8b201516dc3386949d81500/validation/nominal_2026-12-05/FCC_bench_adc_nominal_qualification.md) (private bench repository): 4872 historical checks for scaling/calibration arithmetic, not stock consumer correctness.
- [Sensor electrical study](../sensor_electrical/README.md): physical sensor transfer remains open.

## Remaining evidence
Verify actual table contents and independent nominal reference results per variant; establish physical sensor transfer with measurements before attributing physical accuracy. No new firmware execution, physical data, ROM hash verification, CI, calibration, stock source, model or hardware modifications. No S01 closure.

## Follow-up correction (2026-12-05)
The [named byte-span comparison](../adc_consumer_bytes/README.md) refines the documentary grouping: 12/19 named spans differ and seven match. BARAIS itself is identical; the 12 changes listed under BARAIS in the source catalogue belong to adjacent TABLEc690. The original 13/19 catalogue grouping count is retained above as historical documentary evidence, not the count of changed named declarations.
