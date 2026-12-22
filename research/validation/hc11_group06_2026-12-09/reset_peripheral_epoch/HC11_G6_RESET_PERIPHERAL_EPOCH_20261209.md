# HC11_G6_RESET_PERIPHERAL_EPOCH_20261209 — scoped NATIVE PASS

Дата: 2026-12-09. Группа 06, ECU-Test-Bench. Нормальный режим синтетического HC11E, фиксированная база регистров 0x1000. Не конкретный FCC ROM и не аппаратный RESET.

## Цель и источники

Исходный remote main `246a0a8aa927f2cdce9d70451a3419b50165c09f`; поиск ветки `ecu/06-hc11-emulator` не вернул remote branch. Локальная изолированная копия наследует локальный `cf3bbbbb0742a79f8a9f83c9f2dde7c9c8fdabcb`; это цепочка восстановленных исходников, не полноценный checkout upstream. Сверены 12 опубликованных blob из прежнего manifest на неизменной upstream ревизии, адресный SPI-адаптер из предыдущей локальной квалификации; все 13 зависимостей совпадают с родительским и новым локальными коммитами и SHA-256 ранее проверенного пакета. Существующие файлы неизменны.

- [RESET-CONTRACT-55](https://github.com/DDex89/ECU-Test-Bench/blob/246a0a8aa927f2cdce9d70451a3419b50165c09f/profiles/FCC_STOCK_S01_RESET_CONTRACT.md), blob `0793432598709e7e5155d5fc46ce60f3695fd122`.
- [RESET-INTEGRATION-56 / RESET-EVIDENCE-57](https://github.com/DDex89/ECU-Test-Bench/blob/246a0a8aa927f2cdce9d70451a3419b50165c09f/profiles/FCC_STOCK_S01_RESET_INTEGRATION.md), blob `c2e9bcb3d3f8956393945f7dbdfe3bc8901f13e5`.
- [SPI register fixture](https://github.com/DDex89/ECU-Test-Bench/blob/246a0a8aa927f2cdce9d70451a3419b50165c09f/profiles/HC11_G7_SPI_REGISTER_FIXTURE_20261207.md), blob `fca1094f06fb09687f42245f39d219fb3bff7227`.
- [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), изображения печатных страниц 83–85, 113, 123, 125 проверены. §§5.3.1–5.3.10, Fig.7-7, 8-3, 8-5. BAUD: два явных варианта (04h либо сохранение SCR), не классификация по физическим причинам RESET. ADC: ADPU сброшен, ADCTL/CCF неопределённы; SPDR неопределён, SPCR[7:2] определены, SPR сохраняются. TCNT стартует с нуля, OC compare FFFF, timer masks/flags сброшены.

Предыдущие COP/WAIT, IRQ/RTI, SPI/ADC/SCI/Timer и fresh-instance reset отчёты переиспользованы как контракты, не перезапущены. Новый блок — переход от уже активного/завершившегося состояния к новой эпохе с тем же CPU, а не ещё одна матрица чистого запуска.

## Модель и исполнение

Новое opt-in устройство `tools/hc11e_reset_peripheral_epoch.mjs`: fresh Timer/ADC, SCI и SPI; явные prior BAUD/SPR и политика BAUD; ограничение на неопределённые чтения SPDR, ADC, IC и SCI RX; INIT/OPTION writes отклоняются. ADC readiness поставляется хостом отдельно, не имитация ADPU MMIO или времени стабилизации. Неподдерживаемые состояния не объявляются аппаратными значениями. Общий clock callback и существующие модели без изменений. Backing bytes диапазона 1000h–103Fh обнуляются как явная политика fixture, а не доказательство сброса всех физических регистров. Старые экземпляры выведены из маршрута событий; это не модель аппаратного abort или сохранения истории внутри кремния.

`tools/test_hc11e_reset_peripheral_epoch_20261209.mjs`: 4 обозначения причины (external, por, clockMonitor, cop) x 2 BAUD политики x 4 prior SPR x 3 момента перехода = 96 сценариев. External/POR используют общий вектор FFFE; clockMonitor FFFC; COP FFFA. Причины передаёт хост, нет новой реализации арбитража или watchdog. Старые ADC/SCI/SPI транзакции запускаются инструкциями; OC1 mask и flag действительно ненулевые. После reset CPU считывает 11 байтов определённых выбранных регистров; TCNT на новом E=3 равен 3. Новые независимые ADC/SCI/SPI транзакции выполняются на том же CPU и новом устройстве; ADC raw 85 до reset, 177 после, SPI/SCI новые байты отличаются от старых. В 64 active/pending случаях продолжаем моделирование через WAI за старый горизонт завершения; ни старой конверсии, ни старого SCI TX, ни SPI события в новой эпохе нет. Проверки отклонения неопределённых чтений — консервативное поведение тестовой обвязки, не исключения реального HC11.

| Показатель | Значение |
|---|---:|
| Сценарии | 96 |
| Изолированные guards | 6 |
| Старые active / pending / settled | 32 / 32 / 32 |
| Поздний горизонт | 64 |
| Инструкции (обе эпохи) | 138800 |
| E-clock до reset | 240800 |
| E-clock после reset, включая WAIT | 470016 |
| Callbacks | 138960 |
| Transition assertions | 143798 |
| В т.ч. проверка абсолютной координаты каждого callback | 138960 |
| Остальные transition assertions (включая 6 guards) | 4838 |
| Reused contract assertions | 139536 |
| Всего успешных assertion executions | 283334 |

Не суммировать 283334 с историческим агрегатом как независимое покрытие. Повторных исторических suite runs: 0. Предварительный запуск завершился ошибкой из-за перекрытия синтетических ROM-участков; исправлен только тест (перенос START и проверка непересечения). Промежуточный успешный прогон до расширения также не входит в итог. Финальный нативный запуск Node v22.16.0 exit 0, stderr пуст, 22/22 syntax checks. Все исходники сохранены и сверены с локальным коммитом. В stdout указаны SHA-256 каждой синтетической fixture; заводской ROM отсутствует, ROM SHA-256 неприменим.

## Артефакты и передача 01

Ветка `ecu/06-hc11-emulator`, локальный commit `8d69b057e7aa7840618affcf4b254b02f343a259`. Публикации GitHub, CI, аппаратных действий нет. Shared MD/JSON register, S01, TODO не менялись.

- Test SHA-256 `e9353b475447381ea5a03b5d391ba64b84e3ef591ce4425e73f384233e87f876`
- Epoch module SHA-256 `ca043efe06d6855aad67ce9978f7209fdf3504b5de3fb1e9f56d0775ab7c77eb`
- stdout SHA-256 `f6ae2cd1a7f418a652e6c394c1bd48a138a652ea0e50fdf56876e793d420ef87`
- stderr SHA-256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` (пустой файл)
- Запуск из распакованного пакета: `node tools/test_hc11e_reset_peripheral_epoch_20261209.mjs`
- Отчёт, полный stdout, stderr, manifest и журнал приложены.

**Статус:** selected peripheral reset epoch and stale-event isolation — NATIVE PASS scoped. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Полный device reset, actual OPTION/INIT and register relocation, ADC power stabilization, COP registers/enable/service and physical retention остаются OPEN/PARTIAL. Не установлено фактическое состояние CONFIG или конкретного FCC. Следующий отдельный шаг — доказательный контракт RAM/EEPROM retention на границе reset, с явным выбором политики и без предположения о реальной долговечности. Группа 02: точный вариант FCC MCU и ROM SHA-256, один общий эталонный сценарий F02–F04, без дублирования заводских lifecycle прогонов.
