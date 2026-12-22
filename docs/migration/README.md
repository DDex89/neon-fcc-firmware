# Material moved from ECU-Test-Bench / Материалы, перенесённые из ECU-Test-Bench

## English

Since 2026-12-22 this repository also holds the research on the original FCC firmware and the HC11
emulator work that were kept in ECU-Test-Bench (owner decision, restructuring directive of
2026-12-21). The bench keeps its hardware, firmware, Studio, measurements, coordination and the
research register.

### From ECU-Test-Bench (private) at `de384a0f`

[ETB_20261222.json](ETB_20261222.json) lists each of the 889 files: destination, source path, source
Git blob, SHA-256, size and owner group. Files were copied without the history of the private
repository; every copied blob is identical to the source blob, and `research/.gitattributes` keeps
the bytes unchanged on any checkout.

| Content | Files | Group |
|---|---|---|
| HC11 emulator: core `research/tools/verify_fcc_binary_isr.mjs`, ISA, peripheral and timing contracts, `HC11_*` notes, `validation/hc11_group06_*` runs, group 06 recovered evidence | 419 | 06 |
| FCC stock research: `FCC_*` notes (S01, C4 experiment, timing, ignition, injector, ADC), FCC tools and probes, FCC nominal runs | 469 | 02 |
| `profiles/NEON_420A_CANDIDATE_01.json`, loaded by 48 FCC tools | 1 | dependency |

The whole set stays under [research/](../../research/) with the ECU-Test-Bench layout (`tools/`,
`profiles/`, `validation/`): the HC11 and FCC files link to each other 158 times, so splitting them
into separate folders would break those links and change the copied evidence. The split into
`emulator/core`, `peripherals` and `tests` is left to group 06 after a dependency check.

Four generic offline helpers that the FCC tools import (`generic_spi_*`, `host_snapshot_fixture`,
`synthetic_host_*`) and their tests and the two `nominal_*_observe_20261205` runners were copied
with them. `NEON_420A_CANDIDATE_01.json` is the shared FCC–SBEC3 crank/cam candidate; its original
and the other shared FCC–SBEC3 notes stay in ECU-Test-Bench.

Not copied, so the following relative links inside the copied files point to ECU-Test-Bench, not
to this repository: the bench qualification documents (`validation/REV_A_*.md`, `FCC_bench_adc/dac_nominal_*` and their
C++ tests, `measurement_evidence_*`) and `RESEARCH_REGISTER.md` (14 links in all).

The 297 scripts were run in both places (Node.js 22, 120 s limit each): see the last section.

The owner accepted this transfer on 2026-12-22 and the branch was fast-forwarded into main. The originals stay in ECU-Test-Bench as historical copies; new work goes here.

### Check of the copy (2026-12-22, local)

Every script of `research/tools/` (298) was run from ECU-Test-Bench and from `research/` with
Node.js 22 and the outputs compared after replacing the folder path: identical in all runs.

| Run | Scripts | Exit 0 | Same output in both places |
|---|---:|---:|---:|
| without arguments | 298 | 187 | 298 |
| scripts that need images, with the images whose SHA-256 or blob they pin (built `5007033`/`5269718` and the binaries under `enhanced/`) | 65 | 30 | 65 |

The other scripts need image combinations or arguments that were not rebuilt for this check; they
fail the same way in both places. `tools/build.py` rebuilds 5007033 and 5269718 byte-identical.

## Русский

С 22.12.2026 в этом репозитории также находятся исследования оригинальной прошивки FCC и работа по
эмулятору HC11, которые лежали в ECU-Test-Bench (решение владельца, директива о реструктуризации от
21.12.2026). На стенде остаются аппаратная часть, прошивка, Studio, измерения, координация и реестр
исследований.

### Из ECU-Test-Bench (приватный), коммит `de384a0f`

В [ETB_20261222.json](ETB_20261222.json) для каждого из 889 файлов указаны: куда скопирован, исходный
путь, Git blob источника, SHA-256, размер и группа-владелец. Файлы скопированы без истории приватного
репозитория; каждый blob совпадает с исходным, `research/.gitattributes` не даёт менять байты при
любом checkout.

| Содержимое | Файлов | Группа |
|---|---|---|
| Эмулятор HC11: ядро `research/tools/verify_fcc_binary_isr.mjs`, контракты ISA, периферии и таймингов, заметки `HC11_*`, прогоны `validation/hc11_group06_*`, восстановленные доказательства группы 06 | 419 | 06 |
| Исследования стокового FCC: заметки `FCC_*` (S01, эксперимент C4, тайминги, зажигание, форсунки, АЦП), инструменты и зонды FCC, номинальные прогоны FCC | 469 | 02 |
| `profiles/NEON_420A_CANDIDATE_01.json`, его читают 48 инструментов FCC | 1 | зависимость |

Весь набор лежит в [research/](../../research/) с раскладкой ECU-Test-Bench (`tools/`, `profiles/`,
`validation/`): файлы HC11 и FCC ссылаются друг на друга 158 раз, и разнос по разным папкам сломал бы
эти ссылки и изменил скопированные доказательства. Разделение на `emulator/core`, `peripherals` и
`tests` остаётся группе 06 после проверки зависимостей.

Вместе с ними скопированы четыре общих офлайн-помощника, которые импортируют инструменты FCC
(`generic_spi_*`, `host_snapshot_fixture`, `synthetic_host_*`), их тесты и два прогона
`nominal_*_observe_20261205`. `NEON_420A_CANDIDATE_01.json` — общий для FCC и SBEC3 кандидат по
коленвалу и распредвалу; его оригинал и другие общие заметки FCC–SBEC3 остаются в ECU-Test-Bench.

Не скопированы, поэтому относительные ссылки на них внутри скопированных файлов ведут в
ECU-Test-Bench, а не в этот репозиторий: документы квалификации стенда (`validation/REV_A_*.md`,
`FCC_bench_adc/dac_nominal_*` и их тесты на C++, `measurement_evidence_*`) и `RESEARCH_REGISTER.md`
(всего 14 ссылок).

Все 297 скриптов прогнаны в обоих местах (Node.js 22, лимит 120 с на скрипт): см. последний раздел.

Владелец принял перенос 22.12.2026, ветка слита в main перемоткой. Оригиналы остаются в ECU-Test-Bench как исторические копии; новая работа ведётся здесь.

### Проверка копии (22.12.2026, локально)

Каждый скрипт из `research/tools/` (298) запущен из ECU-Test-Bench и из `research/` в Node.js 22; вывод
сравнивался после замены пути к папке и совпал во всех прогонах.

| Прогон | Скриптов | Код 0 | Тот же вывод в обоих местах |
|---|---:|---:|---:|
| без аргументов | 298 | 187 | 298 |
| скрипты, которым нужны образы, с образами, чей SHA-256 или blob в них закреплён (собранные `5007033`/`5269718` и бинарники из `enhanced/`) | 65 | 30 | 65 |

Остальным скриптам нужны сочетания образов или аргументы, которые для этой проверки не собирались;
они одинаково завершаются ошибкой в обоих местах. `tools/build.py` собирает 5007033 и 5269718 побайтово.
