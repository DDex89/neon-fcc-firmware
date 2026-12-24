# Документация прошивки FCC Neon 1995 года

[English version](../en/README.md) · [Страница проекта: цели, состояние, план, правила](project.md)

## С чего начать

| Что нужно | Что читать |
|---|---|
| понять, как работает блок | [data_flow.md](data_flow.md), затем [engine_control.md](engine_control.md) |
| узнать, что делает таблица и как её менять | [calibration_guide.md](calibration_guide.md), [calibration_maps.md](calibration_maps.md), затем запись в [calibration_tables.md](calibration_tables.md) |
| изменить калибровку | [tunerpro.md](tunerpro.md), [отредактированные калибровки](../../edited/README.ru.md) |
| найти подпрограмму, читать код | [code_map.md](code_map.md), затем `src/code/` |
| узнать, что лежит по адресу ОЗУ | [ram_map.md](ram_map.md) |
| подключить сканер, понять код ошибки | [diagnostics.md](diagnostics.md), [fault_codes.md](fault_codes.md) |
| проверить настоящий контроллер, сделать стенд или эмулятор датчиков | [bench_test.md](bench_test.md), [io_map.md](io_map.md), [pcm_connector.md](pcm_connector.md), [ccd_and_link.md](ccd_and_link.md) |
| менять прошивку | [building.md](building.md), [free_space.md](free_space.md), [stock_findings.md](stock_findings.md), [isr_races.md](isr_races.md) |
| проверить образ без машины | [emulator/README.ru.md](../../emulator/README.ru.md) |

## Все страницы

| Страница | Содержание | Как получается |
|---|---|---|
| [project.md](project.md) | Цели, состояние, план, кто что делает, правила правок | вручную |
| [architecture.md](architecture.md) | Процессор, карта памяти, прерывания, запуск, главный цикл, форматы таблиц, контрольная сумма | вручную |
| [data_flow.md](data_flow.md) | От датчиков к выходам, порядок подпрограмм | вручную |
| [engine_control.md](engine_control.md) | Алгоритмы: положение, топливо, зажигание, детонация, холостой ход, обратная связь, пределы, круиз | вручную |
| [calibration_guide.md](calibration_guide.md) | Таблицы по задачам, побочные действия | вручную |
| [calibration_tables.md](calibration_tables.md) | Все 1039 элементов калибровки: назначение, единица, значение, кто читает | генерируется |
| [calibration_maps.md](calibration_maps.md) | Все 18 карт с настоящими осями, четыре образа рядом | генерируется |
| [mopar_changes.md](mopar_changes.md) | Что изменил Mopar: 5269709 против 5007033 | генерируется |
| [tunerpro.md](tunerpro.md) | Файлы XDF, наклоны и контрольная сумма, пределы ввода | вручную |
| [calibration_variants.md](calibration_variants.md) | Отличия 5269718 и 5007033 | генерируется |
| [ram_map.md](ram_map.md) | Все 615 переменных и адресов ввода-вывода: смысл, масштаб, биты, кто читает и пишет | генерируется |
| [code_map.md](code_map.md) | 37 модулей, 615 подпрограмм, где какая выполняется; код, который не выполняется | генерируется |
| [io_map.md](io_map.md) | Выводы процессора, каналы АЦП, регистры внешнего устройства, драйвер выходов | вручную |
| [pcm_connector.md](pcm_connector.md) | Разъём на 60 контактов | вручную |
| [ccd_and_link.md](ccd_and_link.md) | Обмен со вспомогательной микросхемой, сообщения CCD | вручную |
| [diagnostics.md](diagnostics.md) | Команды DRB, тесты механизмов, ISO 9141 / J1979, мониторы | вручную |
| [fault_codes.md](fault_codes.md) | 160 описателей ошибок с мигающими кодами и P-кодами | генерируется |
| [obd_monitors.md](obd_monitors.md) | Мониторы OBD-II: какой образ какие запускает, ездовой цикл, что их блокирует | генерируется |
| [code_bases.md](code_bases.md) | Версии программы и все известные номера | вручную |
| [stock_findings.md](stock_findings.md) | Ошибки, остатки и неожиданности оригинала | вручную |
| [bench_test.md](bench_test.md) | Проверка на настоящем контроллере в три уровня: подключение, порядок, ожидаемые значения | вручную, таблицы генерируются |
| [emulation_results.md](emulation_results.md) | 791 проверка 17 оригинальных образов в эмуляторе | генерируется |
| [isr_races.md](isr_races.md) | Главная программа против прерываний, все кандидаты с выводом | генерируется, выводы вручную |
| [free_space.md](free_space.md) | Свободные ПЗУ, ОЗУ, EEPROM и время процессора | вручную |
| [building.md](building.md) | Сборка, как получается исходник, порядок работы | вручную |

## Насколько это надёжно

| Пометка | Значение |
|---|---|
| [код] | Прямо следует из команд |
| [эмулятор] | Видно в [эмуляторе](../../emulator/README.ru.md) на неизменённом образе; его модели двигателя и микросхем без документации приняты, а не измерены |
| [вывод] | Лучшее объяснение, не доказано |
| [reviewed] в `routines.md` | Описание сверено с кодом; «partially» и «data flow» говорят, насколько |
| [from name] | Было известно только старое имя |

Адреса даны для кодовой базы B4CC (5007033, 5269718), если на странице не сказано другое. Числа с `$` шестнадцатеричные.
