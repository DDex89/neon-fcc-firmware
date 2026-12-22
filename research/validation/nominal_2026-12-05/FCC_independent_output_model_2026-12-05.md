# FCC — независимая квалификация моделей команд зажигания и впрыска
Дата: 05.12.2026.

## Фактическое исполнение
Из `ECU-Test-Bench-main(1).zip` извлечена неизменённая копия во временный каталог. Node.js v22.16.0. Выполнены существующие изолированные бинарные тесты; физические выходы и оборудование не подключались.

| Тест | Сценарии | Assertions | Код выхода | Время, с |
|---|---:|---:|---:|---:|
| verify_fcc_ignition_binary.mjs | 60 | 1884 | 0 | 0,13 |
| verify_fcc_injector_binary.mjs | 3024 | 28514 | 0 | 0,11 |
| Всего | 3084 | 30398 | | 0,24 |

Сводка совпадает с историческими значениями в FCC_IGNITION_BINARY.md и FCC_INJECTOR_BINARY.md. Для зажигания: 20 измерений длительности в модели. Для впрыска: 1200 сценариев с командой, 1824 без команды. Нового уникального покрытия нет; это независимое исполнение сохранённых тестов в Node CLI.

## SHA-256

| Артефакт | SHA-256 |
|---|---|
| verify_fcc_ignition_binary.mjs | e9f990763b345f956cfec228d6d5a700e34811fb2530ea7b3bfe0b7c5b86e7f9 |
| verify_fcc_injector_binary.mjs | 9ca8af56feafb31c5a6ff0d4c054eab3e6827884c74e86a0d5315de94ef198d4 |
| verify_fcc_binary_isr.mjs | 3d91e30e90256bd857557bf139efa4cc43a1286d1c8be4478a9201cd666ff2a8 |
| FCC_IGNITION_BINARY_FIXTURE.json | f21457d2f0dc3097d2f8b1ee35cba77ba0df9626a70b985ee3b212407b188868 |
| FCC_INJECTOR_BINARY_FIXTURE.json | dc5748d9538dd22195496afeaf8fcf9751b5b52f93a1563862c6abe4569ee628 |
| stdout JSON ignition | fe778586c4080222c1ab5edecf4316ebe53206aa11cc64d308f675a47333b684 |
| stdout JSON injector | e6f4347b52625652f3a8dd4e528cc2975e7227194ecd70f2fbf19f9e49ffb9f0 |

## Ограничения и статусы
Фикстуры содержат изолированные фрагменты Enhanced-255, не полные проверенные stock ROM. Время на физическом выходе, полярность, абсолютная фаза ВМТ и весь цикл расчёта топлива/зажигания не квалифицированы этим прогоном. Измерения в модели не являются аппаратными измерениями.

Independent FCC Qualification — OPEN_UNBLOCKED; isolated output model — PASS. RAM-OWNERSHIP-49 — BLOCKED_PRIMARY_EVIDENCE; S01 — OPEN. Новых строк исторического анализа нет. Целевой анализатор не запускался. Исходники, образы, CI и центральные реестры не изменены. Повторное исполнение тех же тестов без новых входных данных не требуется.
