# Карта кода

Генерируется `tools/gen_code_map.py`; не редактируйте вручную. Тексты модулей берутся из `annotations/modules.json`,
тексты подпрограмм — из `annotations/routines.md`, там же полные описания. Адреса даны для кодовой базы B4CC.

Одна строка о каждой подпрограмме дана на английском, как в комментариях исходника; модули описаны по-русски.

**Где работает** показывает, откуда подпрограмма достижима по графу вызовов:

| Метка | Значение |
|---|---|
| `TIC1`, `TOC1`, `PAI` ... | прерывание с этим вектором |
| `loop` | каждый проход главного цикла, 10,75 мс |
| `A`-`H` | подцикл, который её вызывает: A каждые 21,5 мс, B 43 мс, C 86 мс, D 172 мс, E 344 мс, F 0,69 с, G 1,38 с, H 2,75 с |
| `scan` | команда сканера DRB |
| `trap` | обработчик неиспользуемого прерывания |
| `reset` | только запуск |
| никогда | в этой кодовой базе её ничто не вызывает |

## Модули

| Модуль | Адрес | Байт | Не выполняется | Содержание |
|---|---|---|---|---|
| [Прерывание OC1 и данные запуска](#m1200) | `$1200` | 286 |  | Периодический такт (1,9 мс). Ведёт возбуждение генератора, обработчики ISO 9141 и быстрого логгинга, мотор РХХ и обмен со вспомогательной микросхемой. По адресу $1200 лежат байты фаз мотора. |
| [Генератор и быстрое чтение ОЗУ](#m131e) | `$131E` | 581 | 143 | Блок сам служит регулятором напряжения: возбуждение включается по целевому и измеренному напряжению. Здесь же режим сканера, который отдаёт байт ОЗУ на каждый запрос на 62500 бод. |
| [Драйвер шагового мотора РХХ](#m1563) | `$1563` | 549 |  | Один шаг мотора за вызов в темпе, зависящем от напряжения батареи, затем один кадр вспомогательной микросхеме и конец прерывания OC1. |
| [Обмен CCD, регистры микросхемы, проверка зарядки](#m1788) | `$1788` | 663 |  | Побайтный обмен со вспомогательной микросхемой: сообщения CCD, 16-битные регистры, ошибки и повторы. Затем проверка напряжения зарядки и целевое напряжение. |
| [Реле ASD и бензонасоса](#m1a1f) | `$1A1F` | 155 |  | Реле включены, пока идут события коленвала, и короткое время после включения зажигания. |
| [ISO 9141 и J1979](#m1aba) | `$1ABA` | 2218 |  | Медленная инициализация на 5 бод, автомат из 18 состояний, проверка запроса, ответы для режимов 1, 2, 3, 4 и 5. |
| [Муфта кондиционера](#m2364) | `$2364` | 1671 | 19 | Автомат из 16 состояний с зонами по температуре, скорости и давлению. В начале модуля — PID стоп-кадра. |
| [Вентилятор радиатора](#m29eb) | `$29EB` | 1389 | 19 | Автомат из 32 состояний, отдельно для остановленного и работающего двигателя. Каждое включение ждёт, пока регулятор холостого хода добавит воздух. |
| [Монитор вторичного воздуха](#m2f58) | `$2F58` | 905 | 905 | Проверка системы вторичного воздуха OBD-II в 15 шагов. В B4CC не выполняется. |
| [Холостой ход](#m32e1) | `$32E1` | 4542 | 534 | Целевые обороты, положение РХХ для каждого состояния двигателя, шаги на кондиционер, вентилятор, передачу и ГУР, обучение холостого воздуха и воздух при торможении двигателем. |
| [Сообщения CCD](#m449f) | `$449F` | 1096 |  | Расписание из 128 мест для сообщений приборной панели и кузовному компьютеру, приём сообщений контроллера коробки и сигнализации. |
| [Лямбда-регулирование и адаптация](#m48e7) | `$48E7` | 1429 |  | Вход в обратную связь, регулятор кратковременной коррекции с двумя наклонами, тринадцать ячеек долговременной коррекции. |
| [Протокол DRB и тесты](#m4e7c) | `$4E7C` | 2155 |  | Команды $10-$25 сканера Chrysler: ошибки, текущие данные, память, тесты исполнительных механизмов, сбросы, программы в ОЗУ. |
| [Контрольная сумма ПЗУ](#m56e7) | `$56E7` | 90 |  | Суммирует ПЗУ при остановленном двигателе и при несовпадении выдаёт код 53. |
| [Ошибки и проверки датчиков](#m5741) | `$5741` | 4138 | 880 | Созревание, запись и стирание ошибок, лампа Check Engine, обратная связь драйверов выходов, проверки правдоподобия всех датчиков. |
| [Служебные функции](#m676b) | `$676B` | 1564 | 668 | Быстрый последовательный режим разработки, загрузка кода в ОЗУ, запись EEPROM, напоминание об обслуживании, монитор EGR. |
| [Переходное и пусковое топливо](#m6d87) | `$6D87` | 709 |  | Добавка топлива при росте MAP или дросселя, обеднение при падении, топливо на шаги РХХ, длительность при прокрутке. |
| [Отсечки топлива](#m704c) | `$704C` | 684 |  | Ограничения скорости и оборотов, отсечка по высокому MAP, при торможении двигателем и закрытом дросселе; порядок возврата цилиндров. |
| [Поправки топлива](#m72f8) | `$72F8` | 1508 |  | Обогащение на частичном и полном дросселе с нарастанием, время срабатывания форсунки, фаза впрыска, произведение всех поправок. |
| [События коленвала: искра и впрыск](#m78dc) | `$78DC` | 5283 | 3 | Сердце программы: фронты коленвала и распредвала, синхронизация, расписание катушек, обороты, базовая длительность из карты наполнения, пусковое топливо, запись регистров форсунок, уменьшение угла при рывке трансмиссии. |
| [Ловушки](#m8d7f) | `$8D7F` | 108 |  | Обработчики неиспользуемых прерываний: записывают причину и перезапускают программу. |
| [Сброс и инициализация](#m8deb) | `$8DEB` | 1173 |  | Настройка регистров, проверка сохранённого ОЗУ, значения по умолчанию, первые измерения АЦП, настройка устройства ввода-вывода. |
| [Главный цикл и мониторы O2](#m9280) | `$9280` | 2347 | 860 | Цикл 10,75 мс, подциклы A-H, затем проверка подогрева O2 после выключения и монитор отклика O2. |
| [Продувка и мониторы](#m9bab) | `$9BAB` | 2764 | 2507 | Продувка адсорбера, коррекции по цилиндрам, монитор продувки, мониторы топливной системы. В B4CC в основном не выполняется. |
| [Блокировка гидротрансформатора](#ma677) | `$A677` | 212 |  | Окна по скорости и дросселю, изменение MAP и температура для соленоида блокировки. |
| [Угол опережения](#ma74b) | `$A74B` | 1238 |  | Угол холостого хода с регулятором оборотов, основная карта, поправки по температуре, MAP и скорости, уменьшение при рывке, пределы, разброс. |
| [Детонация и накопление](#mac21) | `$AC21` | 985 | 364 | Подбор времени накопления и прерывания катушек, порог детонации, уменьшение угла и возврат, монитор пропусков. |
| [Скорость автомобиля](#maffa) | `$AFFA` | 461 |  | Прерывание датчика скорости, одометр, спад скорости без импульсов, таймер перехода от пуска к работе. |
| [EGR, вторичный воздух, 3D-карты](#mb1c7) | `$B1C7` | 737 |  | Управление EGR и выходом вторичного воздуха по принципу «вкл/выкл», билинейное чтение карт. |
| [Пересчёт координат](#mb4a8) | `$B4A8` | 344 |  | Постоянные функции и перевод оборотов и MAP в координаты карт. |
| [АЦП и фильтры датчиков](#me229) | `$E229` | 718 |  | Выбор каналов, таблицы преобразования, два диапазона подтяжки, фильтрация, заменяющие значения при отказе датчиков. |
| [Дроссель, передача, барометр](#me4f7) | `$E4F7` | 1000 | 8 | Обучение закрытого положения (MINTHR), антидребезг передачи и выключателей, чтение барометра при включении и в движении. |
| [MAP и логика OBD-II](#me8df) | `$E8DF` | 1823 | 1473 | Преобразование MAP, затем планировщик, логика поездок, готовность и стоп-кадр OBD-II. В B4CC в основном не выполняется. |
| [Круиз-контроль](#meffe) | `$EFFE` | 2190 |  | Опрос кнопок, установка, накат, возобновление, разгон, регулятор скорости с импульсами вакуума и сброса, обучение начальной скважности. |
| [Служебная арифметика](#mf88c) | `$F88C` | 989 | 77 | Счётчики цикла, умножение и чтение кривых, расчёт периода, обслуживание COP, заводской режим обкатки. |
| [Переменный ограничитель оборотов](#mfc69) | `$FC69` | 877 | 369 | Предел оборотов по дросселю, скорости и барометру. В B4CC не выполняется. |
| [Векторы](#mffd6) | `$FFD6` | 42 |  | Векторы прерываний. |
| Всего | | 49623 | 8829 | |

## Подпрограммы

### <a id="m1200"></a>Прерывание OC1 и данные запуска

`code/01_isr_toc1.asm`. Периодический такт (1,9 мс). Ведёт возбуждение генератора, обработчики ISO 9141 и быстрого логгинга, мотор РХХ и обмен со вспомогательной микросхемой. По адресу $1200 лежат байты фаз мотора.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$1219` | `Isr_TOC1_Periodic` | 76 | TOC1 | Output compare 1 interrupt: periodic tick every $03B9 timer counts (about 1.9 ms). |
| `$1265` | `LinkSendInitFrame` | 185 | TOC1 | Sends the start-up configuration frame to the companion link chip. |

### <a id="m131e"></a>Генератор и быстрое чтение ОЗУ

`code/02_charging_drb_ram.asm`. Блок сам служит регулятором напряжения: возбуждение включается по целевому и измеренному напряжению. Здесь же режим сканера, который отдаёт байт ОЗУ на каждый запрос на 62500 бод.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$131E` | `ControlAlternator` | 138 | TOC1 | Alternator field control (the controller regulates charging voltage directly). |
| `$13A8` | `TurnAlternatorOn` | 12 | TOC1 | Alternator field on: writes PORTA-side bit 2 of $0400, latches it with a pulse on $0402 bit 2, remembers the state in BitFlags72 bit 2 and counts the "on" ticks in AlternatorOnCount. |
| `$13B4` | `TurnAlternatorOff` | 151 | TOC1 | Alternator field off, with the same latch pulse. |
| `$144B` | `XmitRequestedRamLocation_DRBII` | 137 | TOC1 | DRB II fast logging inside the TOC1 interrupt: the scan tool sends an address byte and the ECU answers with the RAM byte at that address, at 62500 baud. |
| `$14D4` | `XmitRequestedRamLocation_DRBIII` | 143 | **никогда** | DRB III variant of the fast logging. |

### <a id="m1563"></a>Драйвер шагового мотора РХХ

`code/03_ais_driver.asm`. Один шаг мотора за вызов в темпе, зависящем от напряжения батареи, затем один кадр вспомогательной микросхеме и конец прерывания OC1.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$1563` | `AisDriveRoutine` | 340 | TOC1 | Tail of Isr_TOC1_Periodic: one AIS stepper step and one frame on the SPI link to the I/O companion chip, then RTI. |
| `$16B7` | `LinkSendFrameC` | 209 | TOC1 | Third long frame type: header LinkFrameCHeader, data LinkFrameCData1/2; reply into LinkFrameCReply1/2. |

### <a id="m1788"></a>Обмен CCD, регистры микросхемы, проверка зарядки

`code/04_ccd_bus_battery.asm`. Побайтный обмен со вспомогательной микросхемой: сообщения CCD, 16-битные регистры, ошибки и повторы. Затем проверка напряжения зарядки и целевое напряжение.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$1788` | `CCDBusComs` | 247 | TOC1 | Sends the prepared CCD message (CcdTxHeader, CcdTxId, CcdTxData1/2) to the link chip and reads the received CCD message back. |
| `$187F` | `LinkSendRegisterFrame` | 226 | TOC1 | Writes a 16-bit register of the link chip and reads one back: header LinkRegAddress ($48, $50 or $58), data LinkRegDataOut. |
| `$1961` | `LinkError` | 35 | TOC1 | Error exit of the link exchange: flushes the SPI, raises PD5 and counts LinkRetryCount down. |
| `$1984` | `Load05Into0167_SM` | 6 | E | Loads 5 into the byte at $0167 (a short countdown that the link code uses). |
| `$1990` | `VerifyOperationOfBatteryVoltage_MM` | 8 | loop | Battery charging check, entry. Skips the test when the charge fault is already set or the test is suspended (BitFlags72 bit 5, IPL1 bit 5). |
| `$1998` | `BatteryVoltage_LowChargeTest` | 100 | loop | Low charging voltage test: battery below target by more than BTVLMT, with the engine above BTLRPM. |
| `$19FC` | `DetermineTargetBatteryVoltage_MM` | 35 | loop | Target charging voltage from battery temperature (table LE00E), corrected by the learned BatteryVoltsTrim. |

### <a id="m1a1f"></a>Реле ASD и бензонасоса

`code/05_asd_relay.asm`. Реле включены, пока идут события коленвала, и короткое время после включения зажигания.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$1A1F` | `ControlAsdRelay_MM` | 155 | loop | ASD and fuel pump relays (OutputDriverBits bits 2 and 4, switched together). |

### <a id="m1aba"></a>ISO 9141 и J1979

`code/06_iso_diagnostics.asm`. Медленная инициализация на 5 бод, автомат из 18 состояний, проверка запроса, ответы для режимов 1, 2, 3, 4 и 5.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$1ABA` | `HanldeISODiagnosticComs` | 12 | TOC1 | ISO 9141 state machine dispatcher: runs the state in ISODiagTestOffset from the TOC1 interrupt, once per tick. |
| `$1B32` | `IsoState00_WaitBreak` | 69 | TOC1 | ISO state 0: waits for the start of the 5-baud address on the K line (SCI switched off, line read as a port bit). |
| `$1B77` | `IsoState01` | 56 | TOC1 | ISO state 1: confirms the start bit by sampling the line several times. |
| `$1BAF` | `IsoState02` | 66 | TOC1 | ISO state 2: finishes the start bit and clears the receive variables. |
| `$1BF1` | `IsoState03` | 99 | TOC1 | ISO state 3: samples the eight address bits at 5 baud, three samples per bit with a majority vote, and accepts only address $33. |
| `$1C54` | `IsoState04_Wait` | 9 | TOC1 | ISO state 4: pause before the reply. |
| `$1C5D` | `IsoState05_SendSync55` | 46 | TOC1 | ISO state 5: sets the SCI to 10400 baud and sends the sync byte $55. |
| `$1C8B` | `IsoState06_Wait` | 9 | TOC1 | ISO state 6: pause. |
| `$1C94` | `IsoState07_SendKey08` | 20 | TOC1 | ISO state 7: sends the first key byte $08. |
| `$1CA8` | `IsoState08_Wait` | 9 | TOC1 | ISO state 8: pause. |
| `$1CB1` | `IsoState09_SendKey08` | 20 | TOC1 | ISO state 9: sends the second key byte $08. |
| `$1CC5` | `IsoState10_WaitKeyReply` | 20 | TOC1 | ISO state 10: drops the echo of the ECU's own byte and waits. |
| `$1CD9` | `IsoState11_CheckKeyReply` | 45 | TOC1 | ISO state 11: expects the inverted second key byte ($F7) from the tester. |
| `$1D06` | `IsoState12_Wait` | 9 | TOC1 | ISO state 12: pause. |
| `$1D0F` | `IsoState13_SendAddressCC` | 21 | TOC1 | ISO state 13: sends the inverted address $CC. |
| `$1D24` | `IsoState14_Listen` | 20 | TOC1 | ISO state 14: idle. Leaves when the session timer IsoSessionTimer runs out or a byte arrives. |
| `$1D38` | `IsoState15_FirstByte` | 46 | TOC1 | ISO state 15: checks the first byte of a request. |
| `$1D66` | `IsoState16_ReceiveRequest` | 93 | TOC1 | ISO state 16: collects the request up to the gap that ends it, then calls IsoValidateRequest. |
| `$1DC3` | `IsoState17_SendResponse` | 75 | TOC1 | ISO state 17: sends the reply bytes from IsoTxPtr_HB to IsoTxEndPtr_HB, one per tick slot, and drops the echo. |
| `$1E0E` | `UpdateIsoSessionTimer_SM` | 10 | B | Counts the ISO session timer. When it runs out (about 4.9 s without a request) the session is closed. |
| `$1E18` | `IsoValidateRequest` | 211 | TOC1 | Checks a received SAE J1979 request in the buffer at $048E: header $68 $6A $Fx, sum checksum, service and length. |
| `$1EEB` | `IsoBuildResponse` | 44 | TOC1 | Builds the J1979 response (header $48 $6B $40) for the service in the request and runs the PID handler. |
| `$1F17` | `IsoFinishResponse` | 696 | A, TOC1 | Finishes an ISO reply: X points behind the last data byte. |
| `$21CF` | `ObdPid00_Supported` | 37 | TOC1 | Service 1 PID $00: supported PIDs $BE $3E $B8 $00 (PID $12 added with CONFIG2 bit 5). |
| `$21F4` | `ObdPid01_MonitorStatus` | 45 | TOC1 | Service 1 PID $01: DTC count with the MIL bit (ObdStatusFlags bit 7), monitor support from calibration bytes $B81F/$B820 and completion from $0100. |
| `$2221` | `ObdPid03_FuelSystem` | 17 | TOC1 | Service 1 PID $03: FuelSystemStatus. |
| `$2232` | `ObdPid04_Load` | 12 | TOC1 | Service 1 PID $04: MaxRPMxMaxMAPFraction. |
| `$223E` | `ObdPid05_Coolant` | 17 | TOC1 | Service 1 PID $05: coolant temperature (CoolantTempUnfiltered - $58). |
| `$224F` | `ObdPid06_ShortTermTrim` | 18 | TOC1 | Service 1 PID $06: short-term fuel trim from the O2 feedback counter. |
| `$2261` | `ObdPid07_LongTermTrim` | 18 | TOC1 | Service 1 PID $07: long-term fuel trim (ValueFromAdaptiveMemory). |
| `$2273` | `ObdPid0B_Map` | 17 | TOC1 | Service 1 PID $0B: MAP ($0219 × $69 / 256). |
| `$2284` | `ObdPid0C_Rpm` | 12 | TOC1 | Service 1 PID $0C: engine RPM. |
| `$2290` | `ObdPid0D_Speed` | 23 | TOC1 | Service 1 PID $0D: vehicle speed. |
| `$22A7` | `ObdPid0E_Advance` | 14 | TOC1 | Service 1 PID $0E: spark advance (AdvanceTemporary + $80). |
| `$22B5` | `ObdPid0F_IntakeAirTemp` | 17 | TOC1 | Service 1 PID $0F: charge air temperature (ChargeTempUnfiltered - $58). |
| `$22C6` | `ObdPid11_Throttle` | 12 | TOC1 | Service 1 PID $11: LastTpsVolts. |
| `$22D2` | `ObdPid12_SecondaryAir` | 19 | TOC1 | Service 1 PID $12: secondary air status from OutputDriverBits bit 5 (1 or 4). |
| `$22E5` | `ObdPid13_O2Present` | 11 | TOC1 | Service 1 PID $13: O2 sensors present, fixed $03 (bank 1 sensors 1 and 2). |
| `$22F0` | `ObdPid14_O2Sensor1` | 45 | TOC1 | Service 1 PID $14: upstream O2 voltage. |
| `$231D` | `ObdPid15_O2Sensor2` | 45 | TOC1 | Service 1 PID $15: downstream O2 voltage. |
| `$234A` | `ObdFfPid00_Supported` | 26 | TOC1 | Service 2 PID $00: supported freeze frame PIDs. |

### <a id="m2364"></a>Муфта кондиционера

`code/07_air_conditioning.asm`. Автомат из 16 состояний с зонами по температуре, скорости и давлению. В начале модуля — PID стоп-кадра.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$2364` | `ObdFfPid02_StoredCode` | 49 | TOC1 | Freeze frame PID $02: the code that stored the frame. |
| `$2395` | `ObdFfPid03_FuelSystem` | 17 | TOC1 | Freeze frame PID $03: stored fuel system status. |
| `$23A6` | `ObdFfPid04_Load` | 12 | TOC1 | Freeze frame PID $04: stored calculated load. |
| `$23B2` | `ObdFfPid05_Coolant` | 17 | TOC1 | Freeze frame PID $05: stored coolant temperature, minus $58, not below zero. |
| `$23C3` | `ObdFfPid06_ShortTermTrim` | 19 | TOC1 | Freeze frame PID $06: stored short-term trim, rescaled to the J1979 format. |
| `$23D6` | `ObdFfPid07_LongTermTrim` | 19 | TOC1 | Freeze frame PID $07: stored long-term trim, rescaled to the J1979 format. |
| `$23E9` | `ObdFfPid0B_Map` | 17 | TOC1 | Freeze frame PID $0B: stored MAP times $69/256 (kPa). |
| `$23FA` | `ObdFfPid0C_Rpm` | 14 | TOC1 | Freeze frame PID $0C: stored engine speed divided by two. |
| `$2408` | `ObdFfPid0D_Speed` | 24 | TOC1 | Freeze frame PID $0D: stored vehicle speed, scaled to km/h with factor $CE/256. |
| `$2480` | `UpdateAcCoolantBand_SM` | 36 | loop, G | A/C control: coolant temperature band for the compressor, with hysteresis LC8A5-LC8AA, kept in CoolingDemandFlags bits 6-7. |
| `$24E4` | `UpdateAcPressureBand_SM` | 42 | G | A/C control: refrigerant pressure band with hysteresis LC8AB-LC8B0, kept in CoolingDemandFlags bits 4-5. |
| `$250E` | `ControlAirConditioning_MM` | 47 | loop | A/C compressor clutch relay control, including cut-out at wide open throttle. |
| `$253D` | `AcState0_4_WaitLoadReleased` | 14 | loop | A/C states 0 and 4: the clutch stays on until the idle control has released the A/C load step (AisLoadFlagsApplied bit 5), then the next state. |
| `$254B` | `AcState1_ClutchOff` | 12 | loop | A/C state 1: clutch off. Starts the minimum off time AcMinOffTimer from LC8C0. |
| `$2557` | `AcState2_MinimumOffTime` | 42 | loop | A/C state 2: waits for the minimum off time. |
| `$2581` | `AcState3_7_Off` | 68 | loop | A/C states 3 and 7: compressor off. |
| `$25E5` | `AcState5_ThrottleCutout` | 11 | loop | A/C state 5: clutch off for wide-open-throttle cut-out. |
| `$25F0` | `AcState6_ThrottleCutoutHold` | 25 | loop | A/C state 6: keeps the clutch off during the wide-open-throttle cut-out. |
| `$2609` | `AcState6_CutoutTimeout` | 69 | loop | Rest of A/C state 6: compares AcTimer with its limits, sets or clears the cut-out bit (AcState bit 4) and steps to the next state. |
| `$264E` | `AcState8_WaitLoadAdded` | 23 | loop | A/C state 8: waits until the idle control has added the A/C load step, then the next state. |
| `$2665` | `AcState9_13_ClutchOn` | 21 | loop | A/C states 9 and 13: clutch on. Loads the settling time LC8B1 into the countdown (AcState bits 5-7). |
| `$267A` | `AcState10_14_SettleOn` | 62 | loop | A/C states 10 and 14: clutch on, waits for the settling time. |
| `$26B8` | `AcState11_On_LowDemand` | 53 | loop | A/C state 11: compressor running, low fan demand. |
| `$26ED` | `AcSelectNextState` | 126 | loop | A/C: starts the wide-open-throttle cut-out (state 5) when the throttle is above LC8C3 with coolant above LC8C2, speed below LC8C4 and rpm below LC8CA. |
| `$278B` | `AcState12_WaitLoadAdded` | 16 | loop | A/C state 12: waits for the added load step before the high fan demand starts. |
| `$279B` | `AcState15_On_HighDemand` | 168 | loop | A/C state 15: compressor running, high fan demand. |
| `$2863` | `AcRequest_OnLowDemand` | 19 | loop | A/C request: go to state 8 (switch on, low fan demand). |
| `$2876` | `AcRequest_OnHighDemand` | 19 | loop | A/C request: go to state 12 (switch on, high fan demand). |
| `$2889` | `AcRequest_Off` | 19 | loop | A/C request: go to state 0 (switch off). |
| `$289C` | `AcRequest_Off4_Unused` | 19 | **никогда** | A/C request: go to state 4. No table entry points here. |
| `$28AF` | `AcRequest_BackToLowDemand` | 19 | loop | A/C request: back from high to low fan demand (state 8). |
| `$28C2` | `AcRequest_RaiseToHighDemand` | 19 | loop | A/C request: from low to high fan demand (state 12). |
| `$28D5` | `UpdateAcTimer_SM` | 20 | loop | Counts AcTimer down while the engine runs. |
| `$28E9` | `AcRequest_NoChange` | 1 | loop | A/C request: no change. |
| `$28EA` | `AcStateCountdown_SM` | 25 | H | Counts AcState bits 5-7 down. When they reach zero in state 1, 5, 9 or 13 the state steps by one. |
| `$2903` | `UpdateAcClutchOnDelay_SM` | 14 | loop | Counts AcClutchOnDelay down while the engine speed is in the deceleration window (BitFlags6A bit 1). |
| `$2911` | `UpdateFanCoolantBand_SM` | 69 | loop, G | Fan control: coolant temperature band with hysteresis LC893-LC898, kept in CoolingDemandFlags bits 2-3. |
| `$2976` | `UpdateFanSpeedBand_SM` | 85 | G | Fan control: vehicle speed band with hysteresis LC899-LC8A0, kept in CoolingDemandFlags bits 0-1. |

### <a id="m29eb"></a>Вентилятор радиатора

`code/08_radiator_fan.asm`. Автомат из 32 состояний, отдельно для остановленного и работающего двигателя. Каждое включение ждёт, пока регулятор холостого хода добавит воздух.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$29EB` | `ControlFan_MM` | 58 | loop | Radiator fan relay control from coolant temperature, vehicle speed and A/C state. |
| `$2A65` | `FanState0_16_WaitLoadReleased` | 49 | loop | Fan states 0 and 16: waits until the idle control has released the fan load step, then the next state. |
| `$2A96` | `FanState1_17_Off` | 13 | loop | Fan states 1 and 17: both relays off. |
| `$2AA3` | `FanState_Settle` | 15 | loop | Fan states 2, 6, 14, 18, 22 and 30: wait for the settling time. |
| `$2AB2` | `FanState3_OffStopped` | 57 | loop | Fan state 3: fans off, engine stopped. |
| `$2AEB` | `FanState3_RequestAB` | 21 | **никогда** | Tail of fan state 3: requests both relays, or relay A when the car stands and coolant is at or above $D2. |
| `$2B00` | `FanState19_OffRunning` | 136 | loop | Fan state 19: fans off, engine running. |
| `$2B88` | `FanSelectByDemandFlags` | 12 | loop | Jumps through the request table that belongs to the current CoolingDemandFlags value. |
| `$2BB4` | `FanState4_20_WaitLoadAdded` | 22 | loop | Fan states 4 and 20: waits until the idle control has added the load step for the first fan stage. |
| `$2BCA` | `FanState5_21_RelayA` | 13 | loop | Fan states 5 and 21: relay A on. Loads the settling time LC8A1. |
| `$2BD7` | `FanState7_RelayA_Stopped` | 54 | loop | Fan state 7: relay A on, engine stopped. |
| `$2C0D` | `FanState23_RelayA_Running` | 110 | loop | Fan state 23: relay A on, engine running. |
| `$2CBB` | `FanState9_25_RelayAB` | 13 | loop | Fan states 9 and 25: relays A and B on. |
| `$2CC8` | `FanState11_RelayAB_Stopped` | 29 | loop | Fan state 11: both relays on, engine stopped. |
| `$2CE5` | `FanState27_RelayAB_Running` | 76 | loop | Fan state 27: both relays on, engine running. |
| `$2D51` | `FanState13_29_RelayB` | 13 | loop | Fan states 13 and 29: relay B on, relay A off. |
| `$2D5E` | `FanState15_RelayB_Stopped` | 29 | loop | Fan state 15: relay B on, engine stopped. |
| `$2D7B` | `FanState31_RelayB_Running` | 59 | loop | Fan state 31: relay B on, engine running. |
| `$2DD6` | `FanState10_26_Settle` | 28 | loop | Fan states 10 and 26: wait for the settling time with both relays on. |
| `$2DF2` | `FanState_WaitHighLoadAdded` | 22 | loop | Fan states 8, 12, 24 and 28: wait until the idle control has added the load step for the second fan stage. |
| `$2E08` | `FanRelays_Off` | 5 | loop | Fan relays: both off (OutputDriverBits bit 3 set, relay B output off). |
| `$2E0D` | `FanRelays_A` | 23 | loop | Fan relays: A on, B off. |
| `$2E24` | `FanRelays_AB` | 23 | loop | Fan relays: A and B on. |
| `$2E3B` | `FanRelays_B` | 14 | loop | Fan relays: B on, A off. |
| `$2E49` | `FanGoTo4_Stopped` | 14 | loop | Fan request, engine stopped: go to state 4 (relay A). |
| `$2E57` | `FanGoTo8_Stopped` | 14 | loop | Fan request, engine stopped: go to state 8 (relays A and B). |
| `$2E65` | `FanGoTo12_Stopped` | 14 | loop | Fan request, engine stopped: go to state 12 (relay B). |
| `$2E73` | `FanGoTo8_StoppedB` | 14 | loop | Fan request, engine stopped, from relay B: go to state 8 (relays A and B). |
| `$2E81` | `FanGoTo4_StoppedB_Unused` | 14 | **никогда** | Fan request, engine stopped, from relay B: go to state 4. |
| `$2E8F` | `FanGoTo0_Stopped` | 14 | loop | Fan request, engine stopped: go to state 0 (off). |
| `$2E9D` | `FanGoTo20_Running` | 14 | loop | Fan request, engine running: go to state 20 (relay A). |
| `$2EAB` | `FanGoTo24_Running` | 14 | loop | Fan request, engine running: go to state 24 (relays A and B). |
| `$2EB9` | `FanGoTo28_Running` | 14 | loop | Fan request, engine running: go to state 28 (relay B). |
| `$2EC7` | `FanGoTo24_RunningB` | 14 | loop | Fan request, engine running, from relay B: go to state 24 (relays A and B). |
| `$2ED5` | `FanGoTo20_RunningB` | 14 | loop | Fan request, engine running, from relay B: go to state 20 (relay A). |
| `$2EE3` | `FanGoTo16_Running` | 14 | loop | Fan request, engine running: go to state 16 (off). |
| `$2EF1` | `FanDemand_High` | 16 | loop | Highest fan demand: relay B alone when CONFIG2 bit 6 is set (state 28), otherwise both relays (state 24). |
| `$2F01` | `FanDemand_LowIfAc` | 18 | loop | Low fan when the A/C runs, otherwise off. |
| `$2F13` | `FanDemand_OffUnlessAc` | 13 | loop | Fan off unless the A/C state asks for it. |
| `$2F20` | `FanStateCountdown_MM` | 25 | H | Counts FanState bits 5-7 down. When they reach zero in a settling state the state steps by one. |
| `$2F39` | `ControlFan_Return` | 1 | loop | Common return of the fan control. |

### <a id="m2f58"></a>Монитор вторичного воздуха

`code/09_misc_2f58.asm`. Проверка системы вторичного воздуха OBD-II в 15 шагов. В B4CC не выполняется.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$2F58` | `MonitorSecondaryAir` | 117 | **никогда** | OBD-II monitor. Secondary air (P0411). |
| `$2FCD` | `SecAirTest_CheckFuelSteady` | 59 | **никогда** | Secondary air test: the test goes on only while no transient fuel, deceleration leaning or asynchronous pulse is active and the pulse width rises by less than LCCF4. |
| `$3008` | `SecAirTest0_Start` | 4 | **никогда** | Secondary air test, state 0: start. |
| `$300C` | `SecAirTest1_WaitPumpOn` | 25 | **никогда** | Secondary air test, state 1: waits until the pump run time SecAirRunTimer is at or below LCCEE, then stores the current pulse width. |
| `$3025` | `SecAirTest2_WaitLeanA` | 34 | **никогда** | Secondary air test, state 2: the downstream O2 voltage must stay at or below LCCD3 (lean) for LCCDD passes. |
| `$3047` | `SecAirTest3_WaitPumpOff` | 15 | **никогда** | Secondary air test, state 3: waits for the end of the pump run. |
| `$3056` | `SecAirTest4_WaitLeanB` | 43 | **никогда** | Secondary air test, state 4, pump off: the downstream O2 voltage must rise above LCCD3 within LCCDD passes. |
| `$3081` | `SecAirTest5_Retry` | 9 | **никогда** | Secondary air test, state 5: counts a failed attempt and goes to state 6. |
| `$308A` | `SecAirTest_CheckConditions` | 81 | **никогда** | Secondary air test conditions: closed loop, closed throttle, speed up to MPHREF, rpm at least LCCD4, no gear engaged, idle feedback active, coolant above CLTEMP. |
| `$30DB` | `SecAirTest6_Begin` | 29 | **никогда** | Secondary air test, state 6: starts the active test, clears its counters. |
| `$30F8` | `SecAirTest7_Delay` | 17 | **никогда** | Secondary air test, state 7: delay LCCD5. |
| `$3109` | `SecAirTest8_SetTrim` | 63 | **никогда** | Secondary air test, state 8: sets the test value of the fuel trim (DiagCounter_DSO2SensorSigned) from the short-term trim minus LCCDF. |
| `$3148` | `SecAirTest9_Delay` | 17 | **никогда** | Secondary air test, state 9: delay LCCD7. |
| `$3159` | `SecAirTest10_WaitRich` | 53 | **никогда** | Secondary air test, state 10: holds the test trim. |
| `$318E` | `SecAirTest11_NextStep` | 42 | **никогда** | Secondary air test, state 11: next, richer trim step. |
| `$31B8` | `SecAirTest12_HoldRich` | 81 | **никогда** | Secondary air test, state 12: waits LCCD7. |
| `$3209` | `SecAirTest13_PumpOnWaitLean` | 56 | **никогда** | Secondary air test, state 13: switches the pump on and expects a lean downstream sensor within LCCD9 passes. |
| `$3241` | `SecAirTest14_Pass` | 111 | **никогда** | Secondary air test, state 14: passed. |
| `$32B0` | `DecrementDSO2SensorDiagnosticCounter_MM` | 49 | **никогда** | Downstream O2 sensor diagnostic counter (rich-signal timing). |

### <a id="m32e1"></a>Холостой ход

`code/10_idle_speed.asm`. Целевые обороты, положение РХХ для каждого состояния двигателя, шаги на кондиционер, вентилятор, передачу и ГУР, обучение холостого воздуха и воздух при торможении двигателем.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$32E1` | `CalculateTargetIdleSpeed_MM` | 544 | loop | Target idle speed. |
| `$3501` | `CountIdleLoadTimes_MM` | 19 | loop | Counts the times since the last A/C switch-off (TimeSinceAcOff) and since the last power steering load (TimeSincePowerSteeringLoad), both saturating. |
| `$3514` | `ControlAIS_MM` | 95 | loop | Idle air control dispatcher: runs the AIS state in the low nibble of AISSubIndex. |
| `$3593` | `AisState_Unused` | 7 | loop | States 2, 3 and 7-11: not used; clear the state nibble back to state 0. |
| `$359A` | `AisState0_EngineStopped` | 19 | loop | State 0, key on with the engine stopped: holds BYTEc580 + CALPOS (with BaroAISComp); moves to state 1 once RPM reaches BYTEc581. |
| `$35AD` | `AisState1_Cranking` | 30 | loop | State 1, cranking / start: AISTRT (coolant temperature) + CALPOS with baro compensation; hands over to the running states through SelectAisStateA when the motor has reached its target. |
| `$35CB` | `AisPosition_ScaleAndStore` | 32 | loop | Scales the idle valve position in A with the altitude factor BaroAISComp, limits it to AISHLM, stores it as DesiredNewAisPosition and clears the load flags. |
| `$35EB` | `AisState15_MapLimpIn` | 19 | loop | State 15, MAP sensor failure (b58_IPL1 bit 5 or 7, set by VerifyOperationOfMapSensor_MM): fixed position of $20 steps, load flags cleared. |
| `$35FE` | `AisState4_ThrottleOpen` | 127 | loop | State 4, throttle open: position from CalculateAisOpenThrottlePosition (speed MPHPOS, RPM RPMPOS, 3D table, cold CLDPOS, throttle THRPOS). |
| `$367D` | `AisState12_ThrottleOpen` | 158 | loop | State 12: as state 4, and applies the load-step records (AdjustAISPosition_A/B). |
| `$371B` | `AIS_Init00DF` | 10 | loop | Loads the delay AisMapFollowDelay before the idle valve follows MAP during deceleration. |
| `$3725` | `CalculateAisOpenThrottlePosition` | 140 | loop | Idle valve position with the throttle open: 3D table LC690 over speed and rpm, not below the coolant (LC64C) and throttle (LC663) values, plus alternator load (LC7A0), A/C (LC6AC) and run time (LC639). |
| `$37B1` | `AisOpenThrottle_ScaleAndStore` | 45 | loop | Scales the open-throttle position with the altitude factor, limits it to AISHLM and stores it. |
| `$382E` | `AisLoadStep_FanA_On` | 4 | loop | AIS load step getter: fan relay A switches on, throttle open (LC773). |
| `$3832` | `AisLoadStep_FanAB_On` | 4 | loop | AIS load step getter: both fan relays switch on, throttle open (LC775). |
| `$3836` | `AisLoadStep_FanB_On` | 4 | loop | AIS load step getter: fan relay B switches on, throttle open (LC774). |
| `$383A` | `AisLoadStep_Zero` | 2 | loop | AIS load step getter: zero steps. |
| `$383C` | `AisLoadStep_BySpeed` | 13 | loop | AIS load step getter: value by vehicle speed from table LC6AC, scaled with LC6C0 and altitude. |
| `$3849` | `MultiplyTempvar1ByA_Pos` | 15 | loop | Scales a signed step count with the altitude factor BaroAISComp, limited to +127. |
| `$3858` | `AisLoadStep_FanOff_C778` | 4 | loop | AIS load step getter: fans switch off, throttle open (LC778). |
| `$385C` | `AisLoadStep_FanOff_C777` | 4 | loop | AIS load step getter: fans switch off, throttle open (LC777). |
| `$3860` | `AisLoadStep_FanDown_C776` | 4 | loop | AIS load step getter: fan goes from the high to the low stage, throttle open (LC776). |
| `$3864` | `AisState5_ClosedThrottle` | 106 | loop | State 5, throttle closed: closed-loop idle speed control (CalculateAisPosition1), A/C compensation, decel fuel cut decision, load steps. |
| `$38CE` | `AisState13_ClosedThrottle` | 201 | loop | State 13: as state 5, with the load-step records. |
| `$3997` | `DecideToUseDecelFuelCut` | 72 | loop | Decides whether deceleration fuel cut-off is allowed. |
| `$39DF` | `CalculateAisPosition1` | 41 | loop | Reference MAP for closed-throttle control: the learned idle air value (IdleAirLearned / 4 + DANOM) times the crank period, plus the alternator load steps. |
| `$3A08` | `IncDecAISACCompensationCounter` | 24 | loop | Counts in Counter_AISACCompensation how long the A/C load has been applied (one count per 32 loops). |
| `$3A20` | `IdleAirLearning_ClosedThrottle` | 216 | loop | Idle air learning, warm engine at a stable idle: adapts the A/C step AISACCompensation with the compressor on, otherwise the learned idle air value IdleAirLearned from MAP, and moves both valve position counters step by step towards the calibrated position CALPOS. |
| `$3AF8` | `AisZeroPositionGuard` | 33 | loop | Idle valve zero guard: with position and target both at zero, every 128 loops it calls the position 2 steps so that the valve is driven closed again. |
| `$3B19` | `UpdateIdleRpmDelta` | 636 | loop | Once per cylinder event computes the engine speed change for the idle control: IdleRpmDelta_HB, scaled by the crank period, filtered into IdleRpmChangeFiltered_HB. |
| `$3D95` | `MultiplyTempvar1ByA_Unsign_C` | 20 | loop | Multiplies A by the altitude factor and adds the result, limited to $FF (third copy of the same helper). |
| `$3E22` | `AisLoadStep_PowerSteeringOn` | 4 | loop | AIS load step getter: power steering load on, throttle closed (LC77A). |
| `$3E26` | `AisLoadStep_PowerSteeringOff` | 4 | loop | AIS load step getter: power steering load off, throttle closed (LC77B). |
| `$3E2A` | `AisLoadStep_FanA_On_Closed` | 4 | loop | AIS load step getter: fan relay A switches on, throttle closed (LC76D). |
| `$3E2E` | `AisLoadStep_FanAB_On_Closed` | 4 | loop | AIS load step getter: both fan relays switch on, throttle closed (LC76F). |
| `$3E32` | `AisLoadStep_FanB_On_Closed` | 4 | loop | AIS load step getter: fan relay B switches on, throttle closed (LC76E). |
| `$3E36` | `AisLoadStep_AcOn` | 24 | loop | AIS load step getter: A/C clutch on, throttle closed. |
| `$3E4E` | `AisLoadStep_AcOff` | 38 | loop | AIS load step getter: A/C clutch off, throttle closed. |
| `$3E74` | `AisLoadStep_FanOff_C772` | 4 | loop | AIS load step getter: fans switch off, throttle closed (LC772). |
| `$3E78` | `AisLoadStep_FanOff_C771` | 4 | loop | AIS load step getter: fans switch off, throttle closed (LC771). |
| `$3E7C` | `AisLoadStep_FanDown_C770` | 4 | loop | AIS load step getter: fan goes from the high to the low stage, throttle closed (LC770). |
| `$3E80` | `AisLoadStep_GearOn` | 24 | loop | AIS load step getter: gear engaged, table LC628 over coolant with altitude correction. |
| `$3E98` | `AisLoadStep_GearOff` | 25 | loop | AIS load step getter: park or neutral, table LC619 over coolant as a negative value. |
| `$3EB1` | `AisState6_SpeedControl` | 100 | loop | State 6, speed control active (BitFlags66 bit 6, set by ControlCruiseServo1_MM). |
| `$3F15` | `Dead_3F15` | 1 | **никогда** | Lone RTS just before AisState14_SpeedControl; nothing references it (dead). |
| `$3F16` | `AisState14_SpeedControl` | 170 | loop | State 14: as state 6, with the load-step records. |
| `$3FC0` | `CalculateDecelMapReference` | 163 | loop | Reference MAP for deceleration with the throttle closed and the car moving: sum of the DACAL term, run time (LC7DE), coolant (LC7ED), A/C (LC7CB) and power steering (LC7DA), scaled by the crank period, plus rpm, coolant and altitude terms and the alternator load. |
| `$4063` | `CalculateAisPosition2` | 103 | loop | Lowest allowed MAP during deceleration (DecelMapLimit): the same calculation without the accessory loads, with rpm table LCBE8. |
| `$40CA` | `AdjustAisToDecelMapReference` | 200 | loop | Deceleration: moves the idle valve so that MAP follows MAPReferenceValueAIS. |
| `$4192` | `SelectAisStateA` | 50 | loop | Picks the running AIS state from the set 12-14 and stores it in the low nibble of AISSubIndex. |
| `$41C4` | `SelectAisStateB` | 50 | loop | Same as SelectAisStateA, but picks from the set 4-6. |
| `$41F6` | `AdjustAISPosition_A` | 75 | loop | Applies one AIS load-step record (X): adds the step returned by the record's getter. |
| `$4241` | `AdjustAISPosition_B` | 73 | loop | Same as AdjustAISPosition_A but removes the step and clears the +3 bits in AisLoadFlagsRequested. |
| `$428A` | `MonitorCatalyst` | 533 | **никогда** | OBD-II monitor. Catalyst efficiency (P0422). |

### <a id="m449f"></a>Сообщения CCD

`code/11_ccd_data.asm`. Расписание из 128 мест для сообщений приборной панели и кузовному компьютеру, приём сообщений контроллера коробки и сигнализации.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$45D2` | `PrepareCCDDataForXmit_MM_1` | 48 | B | Builds the next CCD message from the 128-slot schedule CCDDataStream_1 (index CcdTxSlot). |
| `$4602` | `PrepareCCDDataForXmit_MM_2` | 39 | loop | Handles a received CCD message: calls CCDDataStream_2[CcdRxId & $0F]. |
| `$4629` | `CCD_HandleAlarm` | 218 | loop | Vehicle theft alarm logic over CCD, kept in EEPROM4 bits 0-1. |
| `$4703` | `CcdRx1_TheftAlarm` | 10 | loop | Received CCD message with ID low nibble 1: sets CCDFlags5 bit 6 (and CCDFlags4 bit 4 unless CCDFlags6 bit 7). |
| `$470D` | `CCD_Return_A` | 1 | loop | Empty CCD receive handler. |
| `$470E` | `CCD_Return_B` | 1 | loop | Empty CCD receive handler. |
| `$470F` | `CCD_Return_C` | 1 | loop | Empty CCD receive handler. |
| `$4710` | `CcdRx4_TcmLoad` | 23 | loop | Received CCD message with ID low nibble 4: stores data byte 1 in TcmLoadByte and restarts the CCD time-out (TcmMessageTimeout). |
| `$4727` | `CCD_Return_D` | 1 | loop | Empty CCD receive handler. |
| `$4728` | `CcdRx8_TcmGear` | 7 | loop | Received CCD message with ID low nibble 8: stores data byte 1 in TcmGearByte. |
| `$472F` | `CheckTcmMessages_MM` | 56 | D | Automatic transmission: watches for CCD messages from the transmission controller. |
| `$4767` | `CCD_Blank` | 7 | B | CCD message $D8 header: nothing (empty slot). |
| `$476E` | `CCD_EngineRPM` | 12 | B | CCD message $E4: EngineRpm_HB, MapValue. |
| `$477A` | `CCD_ConfigConst1` | 11 | B | CCD message $AC: calibration word CCDCFG. |
| `$4785` | `CCD_CoolantTemp` | 12 | B | CCD message $8C: CoolantTemp, AmbientAirTemp. |
| `$4791` | `CCD_BatVolts` | 18 | B | CCD message $D4: battery volts and target battery volts (scaled). |
| `$47A3` | `CcdTx_ScaleBatteryVolts` | 27 | B | Scales the battery voltage for the CCD message, with the learned BatteryVoltsTrim. |
| `$47BE` | `CCD_ThrottlePos` | 13 | B | CCD message $42: TPSOverMINTHR, cruise set speed / 2. |
| `$47CB` | `CCD_Baro` | 12 | B | CCD message $54: BaroPressure, ChargeTemp. |
| `$47D7` | `CCD_VehicleSpeed` | 30 | B | CCD message $24: vehicle speed in two scalings. |
| `$47F5` | `CCD_ToggleFlags` | 65 | B | CCD message $EC: fault and warning flags (from b58_IPL1, IPL1, CCDFlags4) and CCDCF3 bits. |
| `$4836` | `CCD_SwitchState` | 133 | B | CCD message $A4: cruise, P/N, A/C clutch, check-engine lamp state and cruise status bits. |
| `$48C7` | `CCD_EEPromData` | 32 | B | CCD message $CC: EEPROM1 and TargetIdleSpeedHB, both scaled by 4. |

### <a id="m48e7"></a>Лямбда-регулирование и адаптация

`code/12_o2_closed_loop.asm`. Вход в обратную связь, регулятор кратковременной коррекции с двумя наклонами, тринадцать ячеек долговременной коррекции.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$48E7` | `HandleO2Processing_MM` | 98 | loop | Narrow-band O2 feedback: open/closed loop decision and the rich/lean ramp controller. |
| `$4949` | `O2_ValidSignal_OutsideMiddleRange` | 10 | loop | O2 sensor signal outside the middle range: closed loop starts, unless the ECU tests the sensor heater circuit at that moment (OutputBits2 bit 0). |
| `$4953` | `O2_InvalidSignal_InMiddleRange` | 31 | loop | O2 sensor signal inside the middle range before closed loop: delays the start of closed loop with the limits O2TLMH and O2TLML and the time O2TIME. |
| `$4972` | `O2_StopUsingFeedback` | 10 | loop | Open loop: clears the short-term trim and its ramp counter. |
| `$497C` | `O2_UsingFeedback` | 281 | loop | Closed loop. Goes back to open loop when the signal stays in the middle range too long (FuelSystemStatus 8). |
| `$4A95` | `SwitchOrStayOpenLoop` | 146 | loop | Sets FuelSystemStatus: 2 closed loop, 4 open loop because of the driving condition. |
| `$4B27` | `O2HasNotToggled` | 84 | loop | The upstream O2 sensor has not switched since the last pass: continues the ramp. |
| `$4B7B` | `WorkWithPrimaryRamp` | 48 | loop | First ramp of the short-term trim: picks the ramp cell by rpm and MAP and steps the trim by the ramp value. |
| `$4BAB` | `ModifyO2FeedbackCountVarToMaintainStoich_MM` | 89 | loop | Selects the closed-loop ramp step for the current O2 side. |
| `$4C04` | `WorkWithSecondaryRamp` | 23 | loop | Second ramp: larger steps when the sensor stays on one side longer. |
| `$4C1B` | `O2_FullThrottle` | 4 | loop | Second ramp timer not yet expired: no change. |
| `$4C1F` | `O2_SensorStuckOnOneSideTooLong` | 5 | loop | O2 sensor on one side for too long: restarts the ramp timer and takes the step value. |
| `$4C24` | `O2StoreFeedbackLimited` | 16 | loop | Adds the step to the short-term trim and limits it to O2LIMH and O2LIML. |
| `$4C34` | `DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1` | 52 | loop | Limit check of the short-term trim for the case without overflow. |
| `$4C68` | `DontUpdateO2FeedbackCount` | 1 | loop | Common return without a trim change. |
| `$4C69` | `DetermineRampCellFromRPMandMAP` | 64 | loop | Selects the O2 ramp cell: 3 RPM bands x 3 MAP bands, or the idle cell. |
| `$4CA9` | `AdaptiveMemory_UpdateCellIfRequired` | 226 | loop | Adaptive (learned) fuel correction: updates the current RPM/MAP cell (AutoCalCell0-12). |
| `$4D8B` | `AdaptiveMemory_DetermineWhichCellApplies_MM` | 51 | loop | Selects the adaptive memory cell for the current operating point. |
| `$4DBE` | `AdaptiveCell_SelectNotIdle` | 69 | loop | Selects the adaptive fuel cell when the engine is not at idle: MAP column (limits up to LC4E3 with hysteresis DLTMAP) and rpm row (R1 with DLTRPM). |
| `$4E03` | `ClearO2SensorFeedbackCounterSigned_MM` | 57 | loop | Resets the closed-loop feedback counter in a defined condition. |
| `$4E3C` | `HandleAmTimer_MM` | 32 | loop | Key-on set-up of the closed-loop timers. |
| `$4E5C` | `AMTimer_EngineRunning` | 32 | loop | Engine running: counts the timer that holds back closed loop and learning down every 256 loops, once coolant is above AMTEMP. |

### <a id="m4e7c"></a>Протокол DRB и тесты

`code/13_drb_sci_diag.asm`. Команды $10-$25 сканера Chrysler: ошибки, текущие данные, память, тесты исполнительных механизмов, сбросы, программы в ОЗУ.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$4FDB` | `DRBIISerialCommunications_MM` | 134 | loop | Receives DRB / SCI command bytes (7812.5 baud, BAUD = $22) and echoes each byte back. |
| `$5061` | `DRBIIOuput_MM` | 25 | loop | Dispatches the received DRB command: handler = DRBFunctionTable[command - $10]. |
| `$507A` | `OutputErrorCodes` | 43 | scan | DRB command $10: sends the stored fault list, one byte per call, then $FE and the checksum. |
| `$50A5` | `OutputErrorBits` | 17 | scan | DRB command $11: sends the two faults that are maturing (FaultMaturingSlot0, then FaultMaturingSlot1). |
| `$50B6` | `SetupHiSpeedDataTransfer` | 18 | scan | DRB command $12: answers and switches the SCI to 62500 baud for fast logging. |
| `$50C8` | `DRB_Return` | 1 | scan | DRB command without function. |
| `$50C9` | `SetupATM` | 46 | scan | DRB command $13: starts actuator test number n (parameter up to $40). |
| `$50F7` | `ATM_SerialOut` | 6 | loop, scan | Actuator test number without an output: clears the test number and answers zero. |
| `$50FD` | `SendDiagnosticDataToSCI` | 34 | scan | DRB command $14: sends one live data value by ID. |
| `$511F` | `DrbStream_Stop` | 39 | scan | Ends the current DRB command. The code after it looks up a live data ID. |
| `$5146` | `SCI_ReadAdcPE0` | 17 | scan | Live data $40: starts an A/D conversion of channel PE0 (MAP) and sends the raw result. |
| `$5157` | `SCI_Speed` | 12 | scan | Live data $41: vehicle speed. |
| `$5163` | `SCI_O2SensorVolts` | 20 | scan | Live data $42: O2 sensor state, $FF rich, middle value or low value by O2HIGH and O2LOW. |
| `$5177` | `SCI_DSO2SensorVolts` | 21 | scan | Live data $4A: downstream O2 sensor state, same format. |
| `$518C` | `SCI_ManifoldVacuum` | 7 | scan | Live data $45: manifold vacuum (barometric pressure minus MAP). |
| `$5193` | `SCI_TPSOverMin` | 14 | scan | Live data $46: throttle above the lowest value of this session. |
| `$51A1` | `SCI_Advance` | 12 | scan | Live data $47: spark advance. |
| `$51AD` | `SendECUIDToSCI` | 31 | scan | DRB command $15: sends the byte at a 16-bit address. |
| `$51CC` | `SendConstValues` | 114 | scan | DRB command $16: sends a constant from the identification block or the EEPROM. |
| `$525F` | `SerialOutputZero` | 1 | loop, scan | Sends a zero byte on the SCI. |
| `$5260` | `SerialOutput1a` | 9 | loop, scan | Waits for the SCI transmitter and sends A. |
| `$5269` | `ClearErrorCodes` | 42 | scan | DRB command $17: clears the fault codes. |
| `$5293` | `SwitchTest` | 20 | scan | DRB command $1A: sends one of six input or output bytes by number. |
| `$52A7` | `SwitchTest1_SwitchInputs` | 4 | scan | Switch test 1: SwitchInputs. |
| `$52AB` | `SwitchTest2_OutputDrivers` | 4 | scan | Switch test 2: OutputDriverBits. |
| `$52AF` | `SwitchTest3_OutputBits2` | 4 | scan | Switch test 3: OutputBits2. |
| `$52B3` | `SwitchTest4_Port400` | 5 | scan | Switch test 4: the port at $0400. |
| `$52B8` | `SwitchTest5_CruiseSwitches` | 4 | scan | Switch test 6: CruiseSwitchFlags. |
| `$52BC` | `InitByteModeDownload` | 7 | scan | DRB command $1B: switches the SCI handler to code download. |
| `$52C3` | `DRB_ResetEMR` | 28 | scan | DRB command $1C: queues one EEPROM write (offset, value) in DRBOffsetStored_HB/LB. |
| `$52DF` | `DRB_UseRAMForSpecialProgramRoutine` | 5 | scan | DRB command $1D: writes a byte into RAM at $0000 plus offset. |
| `$52E4` | `DRB_UseRAM2ForSpecialProgramRoutine` | 5 | scan | DRB command $1E: writes a byte into RAM at $0438 plus offset. |
| `$52E9` | `DRB_WriteProgramBuffer` | 41 | scan | DRB command $1F: writes a byte of a RAM program into DrbRamBuffer. |
| `$5312` | `DRB_RunProgramBuffer` | 72 | scan | DRB command $20: checks length and sum of the RAM program in DrbRamBuffer (the last byte must be $39, RTS) and starts it. |
| `$535C` | `DRB_SetTimingMode` | 34 | scan | DRB command $21: parameter 0 ends and any other value starts the basic timing mode (BitFlags6B bit 5). |
| `$537E` | `DRB_SendWordValue` | 45 | scan | DRB command $22: sends a 16-bit value, high byte then low byte: 1 engine speed, 2 injector pulse width, 3 target idle speed. |
| `$53AB` | `DRB_ResetLearnedValues` | 129 | scan | DRB command $23, engine stopped only: 1 clears the fault codes, 2 clears the adaptive fuel cells and cylinder trims, 3 resets the idle valve position counter, 4 resets the lowest throttle value to MTHRMX, $0B clears the learned camshaft offset in EEPROM ($B61D). |
| `$542C` | `EraseErrorCodes` | 184 | loop, scan, TOC1 | Clears all stored fault codes. |
| `$54E4` | `DRB_OverrideOutput` | 53 | scan | DRB command with output override: parameter 1 selects the output (1 purge, 3 secondary air, 4 EGR), parameter 2 the state (0 normal, 1 on, 2 off). |
| `$5519` | `DrbOverrideTimeout_MM` | 20 | E | Counts DrbOverrideTimer. After $AE steps without a new command the output override ends. |
| `$552D` | `ActuatorTestMode_MM` | 34 | loop | Runs the DRB actuator test selected by ATMOffset (set by DRB command $13). |
| `$554F` | `ATM_FanRelay` | 11 | loop | Actuator test 8: radiator fan relay A on and off. |
| `$555A` | `ATM_FanRelayA_Only` | 13 | loop | Actuator test $2E: radiator fan relay A on and off. |
| `$5567` | `ATM_FanRelaysAB` | 25 | loop | Actuator test $2F: both radiator fan relays on and off. |
| `$5580` | `ATM_TccSolenoid` | 11 | loop | Actuator tests $0F and $17: torque converter clutch output (OutputBits2 bit 5). |
| `$558B` | `ATM_ASDRelay` | 21 | loop | Actuator test $0A: ASD relay on and off, coil outputs forced off. |
| `$55A0` | `ATM_AsdRelayOn` | 5 | loop | Actuator test $40: ASD relay on without cycling. |
| `$55A5` | `ATM_FuelPumpRelay` | 21 | loop | Actuator test $33: fuel pump relay on and off, coil outputs forced off. |
| `$55BA` | `ATM_FuelPumpRelayOn` | 5 | loop | Actuator test $1C: fuel pump relay on without cycling. |
| `$55BF` | `ATM_SecondaryAir` | 11 | loop | Actuator test $15: secondary air pump output (OutputDriverBits bit 5). |
| `$55CA` | `ATM_EgrSolenoid` | 11 | loop | Actuator test $10: EGR solenoid. |
| `$55D5` | `ATM_ACClutchRelay` | 23 | loop | Actuator test 9: A/C clutch relay. |
| `$55EC` | `ATM_SCServoSolenoid` | 19 | loop | Actuator test $0C: both speed control solenoids in a vacuum, hold, vent sequence. |
| `$55FF` | `ATM_SCSolenoid_Bit6` | 13 | loop | Actuator test $1A: speed control solenoid on OutputDriverBits bit 6. |
| `$560C` | `ATM_SCSolenoid_Bit7` | 10 | loop | Actuator test $1B: speed control solenoid on OutputDriverBits bit 7. |
| `$5616` | `ATM_SetOutputBits_PIA_B` | 3 | loop | Stores A in OutputDriverBits. |
| `$5619` | `ATM_PurgeSolenoid_Dummy` | 1 | loop | Actuator test $0B: empty here. The purge routine ControlPurgeSolenoid_MM sees the test number and gives 50 % duty. |
| `$561A` | `ATM_AllSolenoidsRelays` | 57 | loop | Actuator test $14 (and $18): all solenoids and relays together, including the idle valve and the alternator field. |
| `$5653` | `ATM_GeneratorField` | 38 | loop | Actuator test $0D: alternator field on and off ($0400 bit 2 with the latch pulse on $0402 bit 2). |
| `$5679` | `ATM_Tachometer` | 9 | loop | Actuator test $0E: toggles the tachometer output. |
| `$5682` | `ATM_AISMotorOpenClose` | 11 | loop | Actuator test 7: idle valve between positions $10 and $70. |
| `$568D` | `ATM_IgnitionCoil1` | 29 | loop | Actuator test 1: ignition coil on OC5, one spark every 128 loops, 7 ms dwell. |
| `$56AA` | `ATM_IgnitionCoil2` | 29 | loop | Actuator test 2: ignition coil on OC3, one spark every 128 loops, 7 ms dwell. |
| `$56C7` | `ATM_InjBank1` | 5 | loop | Actuator test 4: injector with the pulse register at $0430. |
| `$56CC` | `ATM_InjBank2` | 5 | loop | Actuator test 5: injector with the pulse register at $042C. |
| `$56D1` | `ATM_InjBank3` | 5 | loop | Actuator test 6: injector with the pulse register at $0428. |
| `$56D6` | `ATM_InjBank4` | 17 | loop | Actuator test $1D: injector with the pulse register at $0424. |

### <a id="m56e7"></a>Контрольная сумма ПЗУ

`code/14_rom_checksum.asm`. Суммирует ПЗУ при остановленном двигателе и при несовпадении выдаёт код 53.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$56E7` | `CaculateChecksum` | 90 | loop | ROM self test: 8-bit sum of $1200-$B5FF and $B800-$FFFF must equal the byte at $B805. |

### <a id="m5741"></a>Ошибки и проверки датчиков

`code/15_fault_monitors.asm`. Созревание, запись и стирание ошибок, лампа Check Engine, обратная связь драйверов выходов, проверки правдоподобия всех датчиков.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$5741` | `FlashFaultCodes_MM` | 182 | loop | Flash codes on the warning lamp at key-on: shows the stored codes as two-digit blink groups, with its own state byte. |
| `$58A1` | `LinkRegisterUpdate` | 164 | loop | Processes the reply of a register frame and prepares the next one. |
| `$5945` | `CheckLinkReply_HighByte` | 57 | loop | Checks the high byte of the link chip reply, one output bit per loop (table $5861/$5871). |
| `$597E` | `CheckLinkReply_LowByte` | 59 | loop | Checks the low byte of the link chip reply (tables $5881 and $5891). |
| `$59B9` | `CheckLinkReply_FanRelayB2` | 9 | loop | Link reply check: second radiator fan relay of the hardware variant with CONFIG2 bit 5 (code 35). |
| `$59C2` | `CheckLinkReply_Stepper` | 24 | loop | Link reply check: idle valve driver, bits 0-3. |
| `$59DA` | `CheckLinkReply_FanRelayB` | 16 | loop | Link reply check: fan relay B, only with CONFIG2 bit 6. |
| `$59EA` | `CheckLinkReply_TccSolenoid` | 19 | loop | Link reply check: torque converter clutch solenoid. |
| `$59FD` | `CheckLinkReply_Purge` | 15 | loop | Link reply check: purge solenoid (code 31, P0443). |
| `$5A0C` | `CheckCompanionChip_Unused` | 29 | **никогда** | Companion chip check: when LinkStatusFlags bit 2 is set, reports $D703 (code 53, P0605) and pulses $0409 bit 3. |
| `$5A29` | `SendOutputDriverByte` | 93 | loop | Sends the relay/solenoid command byte to the SPI output driver and reads back its status. |
| `$5A86` | `CheckOutputDriver_AcClutch` | 51 | loop | Output driver check: A/C clutch relay. |
| `$5AB9` | `CheckOutputDriver_Return` | 1 | loop | Output driver check: common return. |
| `$5ABA` | `CheckOutputDriver_Egr` | 14 | loop | Output driver check: EGR solenoid. |
| `$5AC8` | `CheckOutputDriver_FuelPumpRelay` | 7 | loop | Output driver check: fuel pump relay. |
| `$5ACF` | `CheckOutputDriver_AsdRelay` | 7 | loop | Output driver check: ASD relay. |
| `$5AD6` | `CheckOutputDriver_SecondaryAir` | 14 | loop | Output driver check: secondary air pump output (code 36, P0412). |
| `$5AE4` | `CheckOutputDriver_FanRelayA` | 25 | loop | Output driver check: radiator fan relay A. |
| `$5B01` | `Dead_5B01` | 9 | **никогда** | Short delay loop (Y = 7); nothing references it (dead). |
| `$5B0A` | `ThrowNonCriticalError` | 211 | loop, B, C, D, G | Reports a failed test for the fault descriptor at 0,Y; stores the fault when it has matured. |
| `$5BDD` | `StoreFlashCodeInList` | 82 | loop, B, C, D, G | Puts a new flash code at the front of the stored fault list ($001B-$0022), removes an older copy and shifts the key-on counters. |
| `$5C2F` | `ProcessErrorBits_WorkWithData_MM` | 79 | loop | Reports the faults that the interrupts left in CrankFaultRequests: for each set bit, takes the descriptor from the table at $57F6 and sets the matching flag in IPL1 storage. |
| `$5C7E` | `SimulateMapReadingFromTps` | 38 | TIC1 | Substitute MAP value from throttle and engine speed, used when the MAP sensor has failed. |
| `$5CA4` | `CheckForBadMAP` | 28 | TIC1, TOC1 | Returns the default MAP voltage during the first passes after a start while the MAP signal is not trusted. |
| `$5CC0` | `IncrementBadMAPCounter_MM` | 29 | loop | Counts BadMAPCounter up every 16 loops while the engine runs. |
| `$5CDD` | `CheckForErrorsAndSetCodes_MM` | 49 | loop | Charging fault, voltage too high: battery more than $10 above target reports $D513. |
| `$5D0E` | `IncrementBatteryVoltsOKCounter_MM` | 55 | E | Counts BatteryVoltsOKCounter while the battery voltage is in the low window. |
| `$5D45` | `CheckIfCheckEngineLightShouldBeOn_MM` | 66 | loop | Decides the malfunction lamp: lamp test at key-on, flash code display, the misfire flasher, and the stored OBD-II lamp request (ObdStatusFlags bit 7). |
| `$5D87` | `CheckIfCheckEngineLightShouldBeOn_A_MM` | 48 | **никогда** | Charge-warning lamp control when CONFIG2 bit 5 is clear (OutputBits2 bit 4). |
| `$5DB7` | `CheckIfCheckEngineLightShouldBeOn_B_MM` | 57 | **никогда** | Charge-warning lamp control when CONFIG2 bit 5 is set (OutputBits2 bit 4). |
| `$5DF0` | `UpdateErrorTimersAndPossiblyClearErrors_MM` | 84 | loop | Counts the maturing faults and the fault clear timer every 256 loops. |
| `$5E44` | `CheckVehicleSpeedSensor_MM` | 73 | loop | Vehicle speed sensor check (code 15). |
| `$5E95` | `VerifyOperationOfFuelInjectorDrivers_MM` | 109 | loop | Checks the injector drivers after each pulse: waits until all injectors are off ($0401 bits 4-7), then expects the "turn-off seen" event ($0410 bit 2). |
| `$5F02` | `VerifyOperationOfAmbientTempSensor_MM` | 57 | **никогда** | Plausibility check of the air temperature sensors at key-on (fault code 23, descriptor ErrBytes_CODE23_b). |
| `$5F3B` | `VerifyOperationOfMapSensor_MM` | 136 | loop | MAP sensor checks: no change from barometric pressure while running (code 13), and voltage above MAPHIG or below MAPLOW (code 14). |
| `$5FC3` | `ResetErrorCodeIfTimerExpired` | 20 | loop, D, TIC1 | Counts FaultClearTimer for the fault number in A. |
| `$5FD7` | `SELECT_ERROR_BIT_POSITION_ROUT` | 24 | loop, D, TIC1 | Turns the fault number in A into a bit mask and clears that bit in the IPL1 storage byte. |
| `$5FEF` | `CountRamValuesFrom05to38` | 31 | loop | 16-bit sum of RAM $0005-$0036 and $0100-$014D, used to validate RAM on a warm start. |
| `$600E` | `CheckHighAsdVoltsCondition_SM` | 109 | D | ASD voltage check: a high voltage with the engine running latches VssPulseCheck bit 2. |
| `$607B` | `DetectHighAsdVolts_SM` | 95 | G | ASD voltage check: reports $D99B when the filtered value moves too much or stays above LCEA4 for LCEA5 speed pulses. |
| `$60DA` | `CheckAnalog0170Limits_SM` | 72 | G | ASD output voltage too low for the battery voltage (tables LCEAA, LCEB8): reports $D98B. |
| `$6122` | `CheckAnalog0170Limits2_SM` | 64 | G | ASD output voltage too high for the battery voltage (tables LCEB1, LCEBF): reports $D993. |
| `$6162` | `CalculateMaxRPMxMaxMAPFraction_MM` | 30 | D | Calculated load for OBD-II: engine speed relative to REVLMT6 times MAP relative to barometric pressure. |
| `$6180` | `CheckErrorMaskingAndSetCodes_MM` | 463 | **никогда** | Torque converter clutch system monitor (code 37, P0740, descriptor $D983). |
| `$634F` | `Set_ErrorBits_16_MM` | 54 | D | Coolant did not reach LC474 within LC475 after the start: reports $D8E3 (closed-loop temperature not reached). |
| `$6385` | `IncrementOrClearDiagFaultCounter_SM` | 140 | D | Idle valve check: with the car standing and a warm engine, an engine speed that stays away from the target by more than LE000 counts up to a fault. |
| `$6411` | `FurtherMAPAndBaroDiagnostics2_SM` | 168 | **никогда** | MAP sensor rationality check against TPS (fault code 24, the ErrBytes_CODE24_b descriptor). |
| `$64B9` | `IncrementOrClearKnockDiagCounter_SM` | 49 | **никогда** | Knock sensor signal check (fault code 16). |
| `$64EA` | `CheckGeneratorFieldFeedback_SM` | 107 | G | Alternator field output check: toggles the field output, reads it back on $0400 bit 2 and compares it with the command. |
| `$6555` | `CheckParkNeutralSwitch_MM` | 36 | B | Park/neutral switch check, first part: counts engine events out of gear and reports $D873. |
| `$6579` | `IncrementOrClearNormalOpCounter_SM` | 84 | G | Park/neutral switch check: the car drives under load above LCDA9 while the switch still says park. |
| `$65CD` | `CheckPowerSteeringSwitch_SM` | 46 | G | Power steering pressure switch check: switch closed while the car drives fast reports $D87B (P0551). |
| `$65FB` | `VerifyOperationOfThermostat_MM` | 55 | loop | Thermostat check: coolant stays below TDAGTP after HOTIME of driving, reports code 17. |
| `$6632` | `VerifyOperationOfASDRelayAndO2Sensor_MM` | 249 | loop | ASD relay check (code 42, no supply sensed) and O2 sensor checks: signal in the middle too long (code 21) and shorted high (codes at $D6D3 and $D8D3). |
| `$672B` | `InitPeripheralRegisters` | 64 | loop | Initialises HC11 peripherals and the I/O device registers. |

### <a id="m676b"></a>Служебные функции

`code/16_misc_services.asm`. Быстрый последовательный режим разработки, загрузка кода в ОЗУ, запись EEPROM, напоминание об обслуживании, монитор EGR.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$676B` | `AltSerialComsRoutine` | 250 | loop | Serial link of the development calibration mode, only with LD03E set. |
| `$6865` | `DebugMode_EnterFastSerial` | 34 | loop | Development mode: starts the fast serial link. |
| `$6887` | `DebugMode_SparkOverride` | 20 | TIC1 | Development mode: replaces the spark advance with DebugTemp0 when DebugRAM bit 1 is set. |
| `$689B` | `DebugMode_InjectorOverride` | 34 | loop, TIC1 | Diagnostic override of the injector pulse width. |
| `$68BD` | `Dead_68BD` | 1 | **никогда** | Lone RTS; nothing references it (dead). |
| `$68BE` | `OdometerInitAndEmrCheck_MM` | 221 | **никогда** | Emission maintenance reminder (EMR): keeps a mileage record in the internal EEPROM. |
| `$699B` | `ReadPreviousOdometerEntry` | 20 | **никогда** | Reads the odometer entry before the one with offset B in the EEPROM ring at $B600 and returns it plus one. |
| `$69AF` | `EepromWriteStep_MM` | 115 | loop | Writes one byte to the internal EEPROM. |
| `$6A22` | `MonitorEgrFlow` | 197 | **никогда** | OBD-II monitor. EGR flow (P0401). Needs engine time LCB44, coolant LCB5E, speed above LCB5F/LCB60, closed loop, steady state, vacuum EgrMonVacuumMin and MAP / TPS / RPM windows (first phase $CB46-$CB4B, EGR18 / EGR9 / EGR15; second phase $CB50-$CB55, EGR16 / EGR19A / EGR17A, each a low/high pair checked by EGR_CheckHiLoLimits). |
| `$6AE7` | `EGR_CheckHiLoLimits` | 35 | **никогда** | Checks A against the low/high limit pair at 0,X and 1,X; aborts the caller (PULX) if outside. |
| `$6B0A` | `EGR_ResetEGRVars` | 19 | **никогда** | EGR monitor: starts a test, copies the filtered trim. |
| `$6B1D` | `EgrMon_Accumulate` | 116 | **никогда** | EGR monitor: accumulates MAP, throttle, rpm and trim limits during the test and decides pass or fail at the end. |
| `$6B91` | `EgrMon_FailedPass` | 50 | **никогда** | EGR monitor: counts a failed test. |
| `$6BC3` | `ByteModeDownload_SM` | 115 | loop | Code download, SCI handler: a five-byte key sequence ($F8 $F9 $FB ...) opens the block and byte modes. |
| `$6C36` | `DownloadHandler_Start` | 142 | **никогда** | Code download, byte mode: collects the address and data bytes. |
| `$6CC4` | `ExternalFlashWriteByte` | 146 | loop | Flash byte program sequence ($D555/$AAAA unlock, $A0) that is copied to RAM and run there. |
| `$6D56` | `Download_ResetState` | 6 | loop | Code download: clears the state and leaves download mode. |
| `$6D5C` | `EchoSerialData` | 10 | loop | Echoes the received SCI byte. |
| `$6D66` | `Download_CheckAddress` | 33 | loop | Code download: checks the address. |

### <a id="m6d87"></a>Переходное и пусковое топливо

`code/17_transient_start_fuel.asm`. Добавка топлива при росте MAP или дросселя, обеднение при падении, топливо на шаги РХХ, длительность при прокрутке.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$6D87` | `CalculatePartThrottleTransientFuel` | 48 | loop | Transient fuel: accelerator-pump style enrichment and deceleration lean-out. |
| `$6DB7` | `TransFuel_CalculateIncreasingMAPTransientFuel` | 33 | loop | Transient fuel, MAP rising: enrichment from the MAP change above MAPTRG times the coolant factor LC307. |
| `$6DD8` | `TransFuel_CalculateDecreasingMAPTransientFuel` | 129 | loop | Transient fuel, MAP falling: lean-out factor for deceleration by coolant (LC328). |
| `$6E59` | `TransFuel_IncludeTPSTransients` | 70 | loop | Transient fuel, throttle opening: adds the throttle change above POSTRG times the coolant factor LC2F5. |
| `$6E9F` | `TransFuel_CalculateDecreasingTPSTransientFuel` | 57 | loop | Transient fuel, throttle closing: lean-out factor by coolant (LC316) with hysteresis. |
| `$6ED8` | `TransFuel_ClearLeanOutFactor` | 1 | loop | Transient fuel: no throttle lean-out. |
| `$6ED9` | `TransFuel_StoreLeanOutFactor` | 166 | loop | Transient fuel: combines the MAP and throttle lean-out factors, updates the throttle average, stores the pulse width and calculates the extra fuel for idle valve moves. |
| `$6F7F` | `CalculateInjectorPulsewidthForStarting_MM` | 185 | loop | Cranking fuel: pulse width from coolant temperature, engine position pulses, RPM and baro. |
| `$7038` | `ThrottleFlooredWhileStarting_UnloadFuel` | 20 | loop | Clear flood: full throttle while cranking gives no fuel. |

### <a id="m704c"></a>Отсечки топлива

`code/18_fuel_cutoff_limiters.asm`. Ограничения скорости и оборотов, отсечка по высокому MAP, при торможении двигателем и закрытом дросселе; порядок возврата цилиндров.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$704C` | `ControlEngineCutout_MM` | 29 | loop | Fuel cut-off decisions: rev limiter, speed limiter, overboost/MAP and limp-mode limits. |
| `$7069` | `Cutout_SpeedIsBelow128Mph` | 41 | loop | Fuel cut: overboost, engine speed and vehicle speed limits. |
| `$7092` | `ShutOffEngineForThisRotation` | 10 | loop | Fuel cut: cuts the fuel for this pass. |
| `$709C` | `Cutout_BeginOverboostTimerCountdown` | 26 | loop | Overboost: MAP below barometric pressure plus MPSHFT, reloads the delay TRNTIM. |
| `$70B6` | `Cutout_SetOBCodeAndShutdown` | 26 | loop | Overboost lasted too long: reports $D51B (code 45) and cuts the fuel. |
| `$70D0` | `Cutout_CheckRevLimiters` | 32 | loop | Engine speed limit: chooses the limit from the fault state, throttle and MAP (REVLMT2, REVLMT4, REVLMT6). |
| `$70F0` | `Cutout_ThrottleSensorOK` | 17 | loop | Engine speed limit with a good throttle signal: above about 75% of barometric pressure REVLMT4 applies, otherwise REVLMT6. |
| `$7101` | `Cutout_CheckRevLimitingValues` | 39 | loop | Engine speed and vehicle speed limit check, above SPDRPM also SPDLMH. |
| `$7128` | `Cutout_CheckMPHLimitingValues` | 61 | loop | Deceleration fuel cut: needs rpm above DFRPM2, speed above DFS20M, warm engine, run time, low MAP and no sensor fault. |
| `$7165` | `Cutout_UseHysteresisToDetermineWhenToTurnFuelBackOn` | 90 | loop | Fuel is cut: decides when it comes back, with lower limits than for the cut. |
| `$71BF` | `Cutout_TurnFuelBackOn` | 12 | loop | Fuel comes back. |
| `$71CB` | `Cutout_BeginOverboostTimerCountdownAgain` | 33 | loop | Overboost while fuel is cut: reloads the delay. |
| `$71EC` | `Cutout_DetermineLimpModeCutoutRPM` | 86 | loop | Fuel is cut by a limiter: comes back when engine speed and vehicle speed are below the lower limits (REVLMT1, 3, 5, SPDLML). |
| `$7242` | `FilterAsdVolts_SM` | 182 | H | ASD supply voltage processing. |

### <a id="m72f8"></a>Поправки топлива

`code/19_fuel_modifiers.asm`. Обогащение на частичном и полном дросселе с нарастанием, время срабатывания форсунки, фаза впрыска, произведение всех поправок.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$72F8` | `CalculatePartThrottleEnrichmentAndLatency_MM` | 326 | loop | Throttle enrichment factor (part throttle / WOT) and injector latency. |
| `$743E` | `PTESaveFractionToThrottleFactor` | 1 | loop | Part throttle enrichment: takes B as the enrichment factor. |
| `$743F` | `PTEStoreThorttleFactor` | 11 | loop | Stores the enrichment factor and clears a lean short-term trim while it is active. |
| `$744A` | `PTELookupLatency` | 595 | loop | Injector dead time from battery voltage (LBEA5). |
| `$76A1` | `CalculateSumOfAllFuelModifiers_MM` | 401 | loop | Product of all slow fuel corrections, stored in SumOfFuelModifiers. |
| `$7832` | `AllowForHeatSoakAfterStall` | 9 | loop | Raises the effective coolant temperature after a short stall (RUNTMP vs time stopped, limited by RUNLMT). |
| `$783B` | `ColdStartTempCompensation` | 18 | loop | Adds a table value (LBE8A over A) to the coolant temperature, limited to RUNLMT. |
| `$784D` | `DealWithSpecialIdle_SetBasicTiming_MM` | 35 | loop | Open-loop enrichment for the DRB set-up modes at closed throttle. |
| `$7870` | `THROTTLE_PRESSED1` | 1 | loop | Throttle open: no DRB set-up enrichment. |
| `$7871` | `LOAD_FUELENRICHVAR` | 21 | loop | Stores the enrichment of the DRB set-up modes and clears the short-term trim. |
| `$7886` | `HotHighRpmTimer_Update` | 86 | loop | Hot engine timer: counts HotHighRpmTime_HB up while coolant is above LC0B5 and rpm above LC0B6, and down again after the hold time LC0B9. |

### <a id="m78dc"></a>События коленвала: искра и впрыск

`code/20_crank_cam_fuel.asm`. Сердце программы: фронты коленвала и распредвала, синхронизация, расписание катушек, обороты, базовая длительность из карты наполнения, пусковое топливо, запись регистров форсунок, уменьшение угла при рывке трансмиссии.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$78EC` | `Isr_PAI_CamPhase` | 106 | PAI | Pulse accumulator input (PA7) edge interrupt: cam sensor edge, used for cylinder identification. |
| `$7956` | `Isr_PAOV` | 15 | PAOV | Pulse accumulator overflow interrupt: counts overflows in $047B. |
| `$7965` | `Isr_TIC3` | 24 | TIC3 | Input capture 3 interrupt: restarts the timer-overflow count ($0478) used to measure long periods. |
| `$797D` | `Isr_TOF` | 17 | TOF | Timer overflow interrupt: increments the overflow counter $0478 used with input capture 3. |
| `$798E` | `Isr_TIC1_CrankEvent` | 314 | TIC1 | Input capture 1 (PA2) interrupt: crank sensor edge - the main engine position event. |
| `$7AC8` | `CrankInterrupt_FallingEdge` | 178 | TIC1 | Crank event handler, falling edge: period bookkeeping, rev limit, MAP checks, spark scatter, injector hand-off. |
| `$7B7A` | `ScheduleIgnitionCoils` | 569 | TIC1 | Arms the coil timers: writes TOC3/TOC5, sets the TCTL1 pin actions, enables OC3I/OC5I in TMSK1 and uses CFORC to force a pin state. |
| `$7DD3` | `CrankInterrupt_HandleCamSensorRisingEdgeA` | 646 | TIC1 | Crank event handler for event phase 1 (49 degree BTDC slot, probable): injector scheduling for the next cylinder group. |
| `$8059` | `CheckCamCrankAlignment_SM` | 464 | C | Compares the camshaft sensor with the crankshaft: measures the angle of the cam edge, learns the offset in EEPROM ($B61D) and reports P1390 (timing belt skipped), P1391, P0340 or P0335. |
| `$8275` | `CrankInterrupt_HandleCamSensorRisingEdgeB` | 96 | TIC1 | Crank event handler for event phase 2 (29 degree BTDC slot, probable): injector scheduling, adaptive retard index and running-time counters. |
| `$82D5` | `CrankFuel_ToCommonEnd` | 271 | **никогда** | Crank interrupt, coil part: the engine turns too slowly for scheduling, jumps to the common end. |
| `$83E4` | `CrankInterrupt_CalculateFuel` | 274 | TIC1 | Crank event handler for event phase 3 (9 degree BTDC slot, probable): the main crank-synchronous calculation. |
| `$84F6` | `CrankMapRpmUpdate` | 1072 | TIC1 | Crank-synchronous update: converts the MAP sample to MapValue and computes engine RPM from the period between edges. |
| `$8926` | `CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT` | 367 | TIC1 | Shared knock-retard accumulator update in the crank interrupt (phase 3). |
| `$8A95` | `CalculateInjectorPulsewidthForEngineRunning` | 160 | TIC1 | Running fuel: base injector pulse width from MAP and RPM, then all multiplicative corrections. |
| `$8B35` | `LOAD_MAX_INJ_PULSEWIDTH` | 3 | TIC1 | Limits the injector pulse width to the maximum. |
| `$8B38` | `HandleTransitionFromStartToRun` | 16 | TIC1 | Blends cranking fuel into running fuel after the engine starts. |
| `$8B48` | `TransitionFromStartToRunComplete` | 5 | TIC1 | End of the change from starting fuel to running fuel. |
| `$8B4D` | `IncludeInjectorLatency` | 439 | TIC1 | Final injector pulse width: fuel-pressure factor, injector latency, per-cylinder masks, hand-off to the injector driver. |
| `$8D0A` | `NextCylinderMask` | 21 | TIC1 | Points X at the injector clear mask for cylinder number B (1-4) in InjCylinderClearMasks. |
| `$8D1F` | `CylinderCutPattern` | 96 | TIC1 | Fuel return after a cut: gives the cylinder pattern (table LC55F) from the rpm error and FuelReturnEvents, so that the cylinders come back one after another. |

### <a id="m8d7f"></a>Ловушки

`code/21_isr_misc.asm`. Обработчики неиспользуемых прерываний: записывают причину и перезапускают программу.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$8D7F` | `Trap_SCI_SPI_RTI` | 4 | trap | Unexpected-interrupt trap for the SCI, SPI and real-time interrupt vectors (cause code $01). |
| `$8D83` | `Trap_XIRQ` | 4 | trap | Unexpected XIRQ trap (cause code $02). |
| `$8D87` | `Trap_COP` | 4 | trap | COP watchdog timeout trap (cause code $04): the main loop stopped kicking COPRST. |
| `$8D8B` | `Trap_ClockMonitor` | 4 | trap | Clock monitor failure trap (cause code $08). |
| `$8D8F` | `Trap_IllegalOpcode` | 4 | trap | Illegal opcode trap (cause code $10), for example after a jump into data. |
| `$8D93` | `Trap_SWI` | 4 | trap | Software interrupt trap (cause code $20). |
| `$8D97` | `Trap_TOC2` | 4 | trap | Output compare 2 interrupt trap (cause code $40). |
| `$8D9B` | `Trap_IRQ` | 80 | trap | Common trap handler; the IRQ pin itself enters here with cause code $80. |

### <a id="m8deb"></a>Сброс и инициализация

`code/22_reset_init.asm`. Настройка регистров, проверка сохранённого ОЗУ, значения по умолчанию, первые измерения АЦП, настройка устройства ввода-вывода.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$8DEB` | `ResetInterrupt` | 341 | loop | Power-on / reset entry point. |
| `$8F58` | `StoreMAPVoltsAndCalcMAPValue` | 808 | loop | MAP sensor sampling (synchronised with engine position) and conversion. |

### <a id="m9280"></a>Главный цикл и мониторы O2

`code/23_main_loop.asm`. Цикл 10,75 мс, подциклы A-H, затем проверка подогрева O2 после выключения и монитор отклика O2.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$9280` | `MainProgramLoop` | 73 | loop | Main program loop, paced to one pass every $1500 timer ticks (10.75 ms). |
| `$92D9` | `MainSubLoop` | 200 | loop | Work done on every main-loop pass (10.75 ms). |
| `$93A1` | `SubLoopA` | 16 | B | Sub-loop A of the round-robin scheduler, requested every 21.5 ms (at most one sub-loop per main-loop pass). |
| `$93B1` | `SubLoopB` | 16 | C | Sub-loop B of the round-robin scheduler, requested every 43 ms (at most one sub-loop per main-loop pass). |
| `$93C1` | `SubLoopC` | 35 | D | Sub-loop C of the round-robin scheduler, requested every 86 ms (at most one sub-loop per main-loop pass). |
| `$93E4` | `SubLoopD` | 13 | E | Sub-loop D of the round-robin scheduler, requested every 172 ms (at most one sub-loop per main-loop pass). |
| `$93F1` | `SubLoopE` | 7 | F | Sub-loop E of the round-robin scheduler, requested every 344 ms (at most one sub-loop per main-loop pass). |
| `$93F8` | `TempSensorSubLoop_F` | 49 | G | Sub-loop F of the round-robin scheduler, requested every 0.69 s (at most one sub-loop per main-loop pass). |
| `$9429` | `SubLoopG` | 16 | H | Sub-loop G of the round-robin scheduler, requested every 1.38 s (at most one sub-loop per main-loop pass). |
| `$9439` | `SubLoopH` | 16 | loop | Sub-loop H of the round-robin scheduler, requested every 2.75 s (at most one sub-loop per main-loop pass). |
| `$9449` | `MonitorO2HeaterUp` | 21 | **никогда** | OBD-II monitor. Upstream O2 heater (P0135). |
| `$945E` | `MonitorO2HeaterDown` | 29 | **никогда** | OBD-II monitor. Downstream O2 heater (P0141). |
| `$947B` | `KeyOffO2HeaterTest` | 862 | loop | After-key-off sequence, including the O2 heater test. |
| `$97D9` | `O2LoadTestSample` | 167 | loop | Samples both O2 sensors twice for the after-key-off O2 heater test: once with OutputBits2 bit 3 set and once with it cleared, waiting for the companion chip to confirm through LinkInputWordHi bit 3. |
| `$9881` | `MonitorO2Response` | 810 | **никогда** | OBD-II monitor. Upstream O2 response (P0133). |

### <a id="m9bab"></a>Продувка и мониторы

`code/24_emissions.asm`. Продувка адсорбера, коррекции по цилиндрам, монитор продувки, мониторы топливной системы. В B4CC в основном не выполняется.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$9BAB` | `VerifyOperationOfDownstreamO2Sensor_MM` | 191 | **никогда** | Downstream O2 sensor check (fault code 21, the ErrBytes_CODE21_f descriptor). |
| `$9C6A` | `ControlPurgeSolenoid_MM` | 766 | **никогда** | Canister purge duty: on/off times for the companion chip register frame $58. |
| `$9F68` | `DetermineIndividualInjectorTrims_MM` | 38 | **никогда** | Individual cylinder fuel trims (CL1PTR..CLTRP4). |
| `$9F8E` | `FindCyl1Trim` | 37 | **никогда** | Cylinder trim 1: compares the learned trim with its cell and sets the limit flag. |
| `$9FB3` | `FindCyl3Trim` | 40 | **никогда** | Cylinder trim 3: compares the learned trim with its cell and sets the limit flag. |
| `$9FDB` | `IncludeCylTrimWithAdaptiveCells` | 245 | loop | Key-on: combines the cylinder trims with the adaptive cells, limits the cells, and prepares the trim ramp for a cold engine (CylTrimRampA/B, LC4F6-LC4F8). |
| `$A0D0` | `LimitAdaptiveCell` | 11 | loop | Limits one adaptive cell (index B) to at most A. |
| `$A0DB` | `CalculatePurgeFlowFactors` | 61 | **никогда** | Purge: air flow index from pulse width and rpm (PurgeAirFlow), base duty from LC8F4 and a vacuum factor from LC907. |
| `$A118` | `MonitorEvapPurgeFlow` | 443 | **никогда** | OBD-II monitor. EVAP purge flow (P0441). |
| `$A2D3` | `EvapMon_Abort` | 47 | **никогда** | Purge flow monitor: conditions lost, ends the test without a result. |
| `$A302` | `EvapMon_FailedPass` | 52 | **никогда** | Purge flow monitor: no reaction to full purge duty. |
| `$A337` | `MonitorFuelSystemRich` | 552 | **никогда** | OBD-II monitor. Fuel system rich (P0172). |
| `$A55F` | `MonitorFuelSystemLean` | 189 | **никогда** | OBD-II monitor. Fuel system lean (P0171). |
| `$A61C` | `FuelSysLean_FailedPass` | 91 | **никогда** | Fuel system monitor, lean: counts a failed test, saves the engine conditions and sets the fault bits. |

### <a id="ma677"></a>Блокировка гидротрансформатора

`code/25_torque_converter.asm`. Окна по скорости и дросселю, изменение MAP и температура для соленоида блокировки.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$A677` | `ControlPTU_MM` | 14 | loop | Torque converter lock-up (part-throttle unlock, PTU) control for automatic transmissions. |
| `$A685` | `PTU_Main` | 17 | loop | Torque converter lock-up: remembers MAP for the change check. |
| `$A696` | `PTU_CheckThrottleForLock` | 44 | loop | Lock-up: needs an open throttle, warm engine, gear engaged and a minimum speed. |
| `$A6C2` | `PTU_CheckMAPThresholdsForLock` | 41 | loop | Lock-up: a fast MAP drop or rise releases the clutch. |
| `$A6EB` | `PTU_SetPTUBits` | 61 | loop | Lock-up released (OutputBits2 bit 5 set). |
| `$A728` | `PTU_LookupPTUParam` | 20 | loop | Lock-up: loads the hold counter by vehicle speed (PTUCNL or PTUCNH). |
| `$A73C` | `LookupTableFromVehSpdAndCompareToTPS` | 15 | loop | Lock-up: compares the throttle with a table over vehicle speed. |

### <a id="ma74b"></a>Угол опережения

`code/26_spark_advance.asm`. Угол холостого хода с регулятором оборотов, основная карта, поправки по температуре, MAP и скорости, уменьшение при рывке, пределы, разброс.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$A74B` | `CalculateSparkAdvance_MM` | 97 | loop | Spark advance calculation (main loop). |
| `$A7AC` | `CalculateIdleAdvance` | 192 | loop | Closed-throttle (idle) spark advance. |
| `$A86C` | `STORE_SPARK_ADV` | 4 | loop | Stores the idle spark advance. |
| `$A870` | `SparkAdvance_BadO2` | 46 | loop | Idle spark: no correction from the O2 trim. |
| `$A89E` | `ClearKnockVoltsAvgCounter` | 42 | loop | No spark correction from the engine speed change. |
| `$A8C8` | `LookupNormalAdvance` | 178 | loop | Off-idle advance: main map, vacuum adder, adaptive retard and the retard functions. |
| `$A97A` | `CheckForOtherRetardFactors` | 56 | loop | Spark: retard for a fast throttle opening when the knock learning is at zero (limits MAPLM1, RPMRT1, TPSLM1, table LBC18). |
| `$A9B2` | `CheckForTPSRetard_NoAR` | 46 | loop | Spark: the same retard when knock retard has been learned (limits MAPLM2, RPMRT2, TPSLM2, table LBC27). |
| `$A9E0` | `StoreRetardValue` | 2 | loop | Stores the sum of the retard terms. |
| `$A9E2` | `CheckRetardFromSpeed` | 51 | loop | Spark: retard at high load over vehicle speed (table LBD6A, only above MAP RTSPMP). |
| `$AA15` | `CheckConditionsForDeltaRPMRetard` | 339 | loop | Spark: smooths driveline shocks. A fast rise of engine speed for the current gear (SpeedToRpmRatio) starts a retard that depends on rpm, MAP and coolant, and then fades out. |
| `$AB68` | `StoreKnockVoltsAvgCounter` | 26 | loop | Adds the engine speed correction and, at idle, the rest of the idle valve step (IdleStepResidue) to the spark advance. |
| `$AB82` | `CheckAndSetMinSparkAdvance` | 17 | loop | Limits the spark advance and stores it in CalculatedSparkAdvance. |
| `$AB93` | `IncrementDeltaRPMCounter_SM` | 14 | C | Counts Counter_DeltaEngineRPM_1 up (saturating) while the throttle is closed. |
| `$ABA1` | `HandleSparkScatter` | 36 | TIC1 | Entry of the idle spark scatter (spark used to hold idle speed). |
| `$ABC5` | `CalculateSparkScatter` | 92 | TIC1 | Idle spark control: spark correction from the rpm error, one table for each sign and gear state. |

### <a id="mac21"></a>Детонация и накопление

`code/27_dwell_knock.asm`. Подбор времени накопления и прерывания катушек, порог детонации, уменьшение угла и возврат, монитор пропусков.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$AC21` | `Interrupt_DwellTimerA` | 78 | TOC3 | Output compare 3 (PA5) interrupt: ignition coil channel A. |
| `$AC6F` | `Interrupt_DwellTimerB` | 78 | TOC5 | Output compare 5 (PA3) interrupt: ignition coil channel B (see Interrupt_DwellTimerA). |
| `$ACBD` | `CoilDwellDecay_SM` | 28 | F | Lets the dwell time of one coil fall by 2 counts per pass, alternating between CoilDwellTime_A and CoilDwellTime_B. |
| `$ACD9` | `CalculateKnockRetard_MM` | 166 | loop | Knock detection: compares the knock sample with the background average (main loop). |
| `$AD7F` | `CalculateAverageKnockVolts_SM` | 145 | C | Running average of the knock sensor background level (window: KNAMAP, KNARPM, KNACLT ...). |
| `$AE10` | `DecrementAdaptiveRetardFactor` | 13 | loop | AdaptiveRetardIndex -= ARSUBC, not below zero (the adaptive knock retard decays). |
| `$AE1D` | `Isr_TOC4_KnockSample` | 34 | TOC4 | Output compare 4 interrupt: samples the knock sensor at the end of the knock window. |
| `$AE3F` | `MonitorMisfire` | 364 | **никогда** | OBD-II monitor. Misfire (P0300-P0304). |
| `$AFAB` | `LookupValueFor0476_SM` | 69 | C | Threshold MisfireRpmDropLimit for the per-event RPM and MAP change checks in CrankMapRpmUpdate. |
| `$AFF0` | `ReadVssPin` | 10 | TIC2 | Reads the vehicle speed sensor pin and compares it with the selected edge. |

### <a id="maffa"></a>Скорость автомобиля

`code/28_speedometer_cruise.asm`. Прерывание датчика скорости, одометр, спад скорости без импульсов, таймер перехода от пуска к работе.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$AFFA` | `Interrupt_SpeedometerSignal` | 308 | TIC2 | Input capture 2: vehicle speed sensor pulse. |
| `$B12E` | `DetermineNumberOfOverflowsBetweenSpeedoPulses_MM` | 28 | loop, TIC2 | Counts timer half-overflows between vehicle speed pulses. |
| `$B14A` | `ControlCruiseServo1_MM` | 125 | loop | Counts the idle feedback delay down. |

### <a id="mb1c7"></a>EGR, вторичный воздух, 3D-карты

`code/29_egr.asm`. Управление EGR и выходом вторичного воздуха по принципу «вкл/выкл», билинейное чтение карт.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$B1C7` | `ExhGasRecirc_MM` | 201 | loop | EGR solenoid control: enables EGR within RPM, MAP, coolant and time windows. |
| `$B290` | `ControlSecondaryAir_MM` | 314 | H | Secondary air pump output (OutputDriverBits bit 5): windows for coolant, MAP and rpm with hysteresis (LCAB6-LCAC5), run time from LCABB, LCABC or LCABD. |
| `$B3CA` | `Lookup3DTableRoutine` | 109 | loop | 3D table lookup with bilinear interpolation, variant with the column axis stored in the table. |
| `$B437` | `Lookup3DTableRoutine_2` | 113 | loop, C, TIC1 | 3D table lookup with bilinear interpolation. |

### <a id="mb4a8"></a>Пересчёт координат

`code/30_math_rpm.asm`. Постоянные функции и перевод оборотов и MAP в координаты карт.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$B4A8` | `InterpSigned` | 4 | loop, C, TIC1 | Interpolation step for signed cells: A = cell + (difference x fraction / 256). |
| `$B4AC` | `InterpUnsigned` | 15 | loop, C, TIC1 | Interpolation step for unsigned cells: A = cell + (difference x fraction / 256). |
| `$B4BB` | `RescaleEngineRPM_MM` | 18 | loop | Converts engine RPM to the 3D-table column coordinate RPMRescaledfor3D. |

### <a id="me229"></a>АЦП и фильтры датчиков

`code/31_sensor_inputs.asm`. Выбор каналов, таблицы преобразования, два диапазона подтяжки, фильтрация, заменяющие значения при отказе датчиков.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$E229` | `A2DAndStoreBatteryVolts_MM` | 19 | loop | Battery voltage A/D. |
| `$E23C` | `A2DAndStoreCoolantAndChargeTempVolts_SM` | 28 | D | A/D of the coolant and charge temperature sensors. |
| `$E258` | `A2DAndStoreTPS_and_CruiseVolts_MM` | 36 | loop | A/D of TPS and the cruise switches, plus multiplexer input 01. |
| `$E27C` | `A2DAndStoreAmbientTempVolts_SM` | 32 | G | A/D of multiplexer input 10: the ASD output voltage. |
| `$E29C` | `CheckAndFilterAmbientTempSensor_SM` | 27 | loop, G | A/D of multiplexer input 11: the ambient / battery temperature sensor. |
| `$E2B7` | `UpdateBatteryAndAmbientTemp_SM` | 199 | loop, G | Battery temperature and ambient temperature: range checks (code 44 at $D71B), conversion with table TMPAMB, steps of at most $10 per pass. |
| `$E37E` | `UseDefaultCoolantTempLimpIn_MM` | 69 | D | Coolant sensor out-of-range fault and limp-in value (code 22). |
| `$E3C3` | `CheckAndFilterCoolantTempSensor_SM` | 111 | G | Coolant temperature: conversion, pull-up range switching and filter. |
| `$E432` | `StoreCoolantTempValue` | 3 | G | Stores the filtered coolant temperature. |
| `$E435` | `UseDefaultChargeTempLimpIn_MM` | 66 | D | Charge (intake air) temperature sensor out-of-range fault and limp-in value (code 23). |
| `$E477` | `CheckAndFilterChargeTempSensor_SM` | 125 | G | Charge temperature: conversion, pull-up range switching and filter. |
| `$E4F4` | `StoreChargeTempValue` | 3 | G | Stores the filtered charge temperature. |

### <a id="me4f7"></a>Дроссель, передача, барометр

`code/32_throttle_baro.asm`. Обучение закрытого положения (MINTHR), антидребезг передачи и выключателей, чтение барометра при включении и в движении.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$E4F7` | `CheckThrottleRoutine_MM` | 53 | loop | Throttle position processing: minimum-throttle learning (MINTHR), idle / WOT detection, TPS faults. |
| `$E52C` | `CheckThrottle_BadTpsSignal` | 16 | loop | Throttle sensor out of range: reports code 24 (high or low). |
| `$E53C` | `CheckThrottle_ErrorAlreadyFlagged` | 68 | loop | Throttle sensor failed: substitute value from MAP and barometric pressure. |
| `$E580` | `CheckThrottle_AtFullThrottle` | 167 | loop | Wide open throttle flag. Then the lowest throttle value of the session is set at start and slowly corrected. |
| `$E627` | `CheckThrottle_AtIdle` | 38 | loop | Throttle just closed: loads the idle feedback delay. |
| `$E64D` | `CheckThrottle_VehicleSpeedStillAboveDecelIdle` | 65 | loop | Throttle closed with the car still moving: longer feedback delay. |
| `$E68E` | `UpdateGearSwitch_MM` | 156 | loop | Gear switch of the automatic transmission: SwitchInputs bit 5 set means a gear is engaged (BitFlags_GearSwitches bit 3). |
| `$E72A` | `GearSwitch_UpdateHoldTimer` | 37 | **никогда** | Loads GearChangeHoldTimer and sets BitFlags67 bit 1 when the input at $040E bit 0 is low. |
| `$E74F` | `DebounceAcAndPowerSteeringSwitches_SM` | 270 | B | Debounces the A/C request switch ($0409 bit 2, polarity by CONFIG2 bit 5), the pressure cut-out with hysteresis LC8E1-LC8E4, and the power steering pressure switch (SwitchInputs bit 7, limit LCDB0). |
| `$E85D` | `HandleBaroReadRequirement_MM` | 117 | loop | Barometric pressure: key-on reading and slow tracking while running. |
| `$E8D2` | `SaveBaroPressure` | 13 | loop | Stores B in BaroPressure if it is within BAROLO..BAROHI. |

### <a id="me8df"></a>MAP и логика OBD-II

`code/33_map_diag_utils.asm`. Преобразование MAP, затем планировщик, логика поездок, готовность и стоп-кадр OBD-II. В B4CC в основном не выполняется.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$E8DF` | `ConvertMAPVoltsToValue` | 11 | loop, TIC1 | MAP transfer function: A = (A x $F4 + $15DC) / 256, saturating at $FF. |
| `$E8EA` | `ObdMonitorInit` | 71 | loop | Prepares the status bytes of the ten OBD-II monitors (table at $E939). |
| `$E9C5` | `ObdMonitorScheduler` | 166 | **никогда** | Runs the ten OBD-II monitors from the table at $E939. |
| `$EA6B` | `EvalConditionList` | 41 | **никогда** | Evaluates a condition list at X (count, then 4-byte entries: RAM pointer, mask, operation) and returns Z clear if all hold. |
| `$EA9C` | `TestAToXPlus3` | 3 | **никогда** | Table helper for monitor conditions: tests the bits of A in the condition record. |
| `$EA9F` | `ToggleBitsAbyXPlus3` | 5 | **никогда** | Table helper: takes the masked bits that are not set. |
| `$EAA4` | `SetAllLessThanXPlus3` | 11 | **никогда** | Table helper: true when A is not above the limit in the record. |
| `$EAAF` | `SetAllGrtrThanXPlus3` | 11 | **никогда** | Table helper: true when A is not below the limit in the record. |
| `$EABA` | `ObdProcessMonitorResult` | 350 | **никогда** | Two-trip handling of a finished monitor (record at Y). |
| `$EC18` | `ObdCountGoodTrip` | 25 | **никогда** | OBD-II: counts a trip without a new emission fault. |
| `$EC31` | `ObdClearGoodTrips` | 10 | loop, B, C, D, G | OBD-II: clears the count of good trips. |
| `$EC3B` | `ObdMisfireSelectCode` | 75 | **никогда** | OBD-II misfire: chooses the code for one cylinder or for several cylinders (P0300) from MisfireCylConfirmed. |
| `$EC86` | `CaptureFreezeFrame` | 54 | loop, B, C, D, G | Stores an OBD-II freeze frame for fault A at $011E-$0126 if its priority B is higher than the stored one. |
| `$ECBC` | `EraseErorrCodes` | 27 | **никогда** | Clears the stored codes and the freeze frame. |
| `$ECD7` | `ObdSimilarConditions` | 46 | **никогда** | OBD-II "similar conditions" test against the record at X: sets bit 6 of X+2 if MAP is within $18 and RPM within $0C of the stored values and the closed-loop state matches. |
| `$ED05` | `ObdSaveConditions` | 22 | **никогда** | Stores the current RPM, MAP and closed-loop state in the similar-conditions record at X. |
| `$ED1B` | `ClearXtoXPlus3` | 8 | D | Clears three bytes of a similar-conditions record. |
| `$ED24` | `ObdMisfireMilLogic` | 137 | **никогда** | MIL handling for misfire: sets ObdStatusFlags bit 3 (blink) while a catalyst-damaging misfire is present, and turns the MIL off after enough good trips. [inferred] |
| `$EDAD` | `ObdWarmupCycleCheck` | 35 | **никогда** | Counts an OBD-II warm-up cycle once per trip: coolant at least $C7 and at least $16 above StartCoolantTemp. |
| `$EDD0` | `ObdAutoClearCodes` | 68 | **никогда** | After 40 warm-up cycles without the MIL, erases the codes, the confirmed bits of all monitors, the fault list $001B-$0022 and the bitmap $0135-$0148. |
| `$EE14` | `ObdUpdateReadiness` | 165 | **никогда** | Maintains ObdMonitorsComplete ($0100) in J1979 PID $01 byte D order: a bit is cleared when its monitor has completed. |
| `$EEB9` | `ObdTestTripResult` | 26 | **никогда** | OBD-II: carry set when the monitor of the record in Y has finished with the result that the lamp logic needs. |
| `$EED3` | `ObdTripEndLogic` | 215 | **никогда** | End-of-trip logic: once the engine has run long enough ($2C) and the O2 response and secondary air monitors are no longer enabled, marks the trip complete (ObdStatusFlags bit 6). |
| `$EFD1` | `ObdEvalBitFlags69` | 45 | **никогда** | Sets or clears BitFlags69 bit 5 from three condition lists at $EFAA, $EFBB and $EFCC (EvalConditionList). |

### <a id="meffe"></a>Круиз-контроль

`code/34_cruise_control.asm`. Опрос кнопок, установка, накат, возобновление, разгон, регулятор скорости с импульсами вакуума и сброса, обучение начальной скважности.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$F05E` | `ControlCruiseServo0_MM` | 82 | loop | Cruise control switches: chooses the voltage table for the switch ladder by CONFIG2, needs four equal readings and jumps to the switch handler. |
| `$F0B0` | `CruiseSwitch_Off` | 8 | loop | Cruise switch: control switched off. |
| `$F0B8` | `CruiseSwitch_SetCoast` | 9 | loop | Cruise switch: set / coast (1.94 to 3.20 V). |
| `$F0C1` | `CruiseSwitch_ResumeAccel` | 12 | loop | Cruise switch: resume / accelerate (3.20 to 4.14 V). |
| `$F0CD` | `CruiseSwitch_Cancel` | 12 | loop | Cruise switch: cancel. Sets CruiseSwitchFlags bits 1 and 3. |
| `$F0D9` | `CruiseSwitch_OnOffButton` | 40 | loop | Cruise switch: on/off button, changes the state at each press. |
| `$F101` | `CruiseSwitch_NoButton` | 1325 | loop | Cruise switch: no button. Then the main cruise control: SpeedToRpmRatio, the reasons to switch off (CruiseOffReason holds the reason), driver faults, set, resume, coast and accelerate. |
| `$F62E` | `CruiseScaleSaturate` | 381 | loop | Cruise control: doubles a signed value with saturation. |
| `$F7AB` | `CruiseErrorToDuty` | 166 | loop | Cruise control: servo duty from the speed error and its change (two table look-ups). |
| `$F851` | `CruiseInitialDuty` | 59 | loop | Cruise control: starting duty from the set speed (LCA0E), engine vacuum (LCA1D) and the learned offsets at $002A and $002B. |

### <a id="mf88c"></a>Служебная арифметика

`code/35_utilities.asm`. Счётчики цикла, умножение и чтение кривых, расчёт периода, обслуживание COP, заводской режим обкатки.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$F88C` | `IncrementLoopCounters_MM` | 81 | loop | Main-loop counters, sub-loop requests and stall detection. |
| `$F8DD` | `FactoryBreakInMode_MM` | 180 | loop | Factory mode of a new controller: counts starts in EEPROM ($B613), leaves the mode after 7 starts or $5D passes with the A/C running, and writes the end marks through the EEPROM writer. |
| `$F991` | `ResetAverageValues_MM` | 246 | loop | With a stopped engine recalculates the engine speed from the time since the last cam pulse. |
| `$FA87` | `CalculateVehicleSpeedOrEngineRpms` | 22 | loop | 16-bit division helper: (constant in D:X) divided by the period at Y, limited to $FFFF. |
| `$FA9D` | `Lookup4ByteTable` | 50 | loop, C, G, H, TIC1 | 2D table lookup with linear interpolation ("point-slope" format). |
| `$FACF` | `ScaleYbyA` | 16 | loop, C, TIC1, TOC1 | Y = Y x A / 256, rounded (16 x 8 bit fractional multiply). |
| `$FADF` | `ScaleXbyB_addingA_intoD` | 21 | loop | D = W x B / 256 where W is the 16-bit word at X; with A non-zero, D = W + W x B / 256 instead. |
| `$FAF4` | `DetermineNumberOfOverflowsBetweenCamSensorPulses_MM` | 28 | loop, TIC1 | Counts timer half-overflows since the last cam pulse (TimerOverflowsBetweenCrankEvents). |
| `$FB10` | `GetControlFeedback_DetermineIfShutdownRequired_MM` | 182 | loop | Key-off shutdown sequence. |
| `$FBC6` | `Dead_FBC6` | 15 | **никогда** | JMP back into the serial wait loop; nothing references it (dead). |
| `$FBD5` | `ResetCOPTimer` | 29 | loop, B, C, D, E, F, G, H, TIC1 | Kicks both watchdogs. |
| `$FBF2` | `Lookup5ByteTable` | 8 | **никогда** | 2D lookup for tables with 5-byte records (16-bit outputs). |
| `$FBFA` | `Lookup5ByteTable_Enter` | 20 | **никогда** | Second entry of Lookup5ByteTable. Not reached in B4CC. |
| `$FC0E` | `ScaleYbyD_resultD` | 45 | loop, TIC1 | D = Y x D / 256 (16 x 16 bit fractional multiply), saturating at $FFFF. |
| `$FC3B` | `FilterTPSbyB` | 46 | **никогда** | First order filter for a 16-bit value at X with weight B. |

### <a id="mfc69"></a>Переменный ограничитель оборотов

`code/36_variable_rev_limit.asm`. Предел оборотов по дросселю, скорости и барометру. В B4CC не выполняется.

| Адрес | Подпрограмма | Байт | Где работает | Что делает |
|---|---|---|---|---|
| `$FC69` | `CalculateVariableRevLimit_MM` | 44 | **никогда** | Variable rev limiter (rev limit that depends on vehicle speed / TPS / MAP state). |
| `$FC95` | `JumpTo_VarRevLimit_Return` | 3 | **никогда** | Variable engine speed limit: no change. |
| `$FC98` | `JumpTo_VarRevLimitOnNow` | 6 | **никогда** | Variable engine speed limit: throttle sensor failed, use the fixed limits. |
| `$FC9E` | `TPSandMAP_OK` | 41 | **никогда** | Variable engine speed limit: chooses the base limit from MAP and throttle. |
| `$FCC7` | `StoreVariableRevLimit` | 189 | **никогда** | Variable engine speed limit: MAP limit from rpm and throttle with coolant, alternator, A/C and power steering terms. |
| `$FD84` | `TurnOffVariableRevLimit` | 17 | **никогда** | Variable engine speed limit ends, counters cleared. |
| `$FD95` | `TurnOnVariableRevLimitNow` | 63 | **никогда** | Variable engine speed limit with a failed throttle sensor: limit by vehicle speed (table LCDC0). |
| `$FDD4` | `TurnOffVariableRevLimit2` | 5 | **никогда** | Variable engine speed limit off ($FF). |
| `$FDD9` | `VarRevLimit_Return` | 1 | **никогда** | Common return. Not reached in B4CC. |

## Код, который не выполняется

3559 из 20017 команд (8829 байт) в B4CC недостижимы ни от сброса, ни от прерываний. Вызовы убраны, когда Chrysler делала
B4CC из B559; сами подпрограммы остались в ПЗУ. Большая часть из них работает в заводских базах B559, B4F3 и B4C2
(см. [кодовые базы](code_bases.md)). Поэтому перечисленные участки — ещё и запас места для изменённой прошивки, если
сама функция не нужна ([свободное место](free_space.md)).

| Адрес | Байт | Подпрограмма | Что делает |
|---|---|---|---|
| `$14D4` | 143 | `XmitRequestedRamLocation_DRBIII` | DRB III variant of the fast logging. |
| `$289C` | 19 | `AcRequest_Off4_Unused` | A/C request: go to state 4. No table entry points here. |
| `$2E81` | 14 | `FanGoTo4_StoppedB_Unused` | Fan request, engine stopped, from relay B: go to state 4. |
| `$2F58` | 117 | `MonitorSecondaryAir` | OBD-II monitor. Secondary air (P0411). |
| `$2FCD` | 59 | `SecAirTest_CheckFuelSteady` | Secondary air test: the test goes on only while no transient fuel, deceleration leaning or asynchronous pulse is active and the pulse width rises by less than LCCF4. |
| `$300C` | 25 | `SecAirTest1_WaitPumpOn` | Secondary air test, state 1: waits until the pump run time SecAirRunTimer is at or below LCCEE, then stores the current pulse width. |
| `$3025` | 34 | `SecAirTest2_WaitLeanA` | Secondary air test, state 2: the downstream O2 voltage must stay at or below LCCD3 (lean) for LCCDD passes. |
| `$3047` | 15 | `SecAirTest3_WaitPumpOff` | Secondary air test, state 3: waits for the end of the pump run. |
| `$3056` | 43 | `SecAirTest4_WaitLeanB` | Secondary air test, state 4, pump off: the downstream O2 voltage must rise above LCCD3 within LCCDD passes. |
| `$3081` | 9 | `SecAirTest5_Retry` | Secondary air test, state 5: counts a failed attempt and goes to state 6. |
| `$308A` | 81 | `SecAirTest_CheckConditions` | Secondary air test conditions: closed loop, closed throttle, speed up to MPHREF, rpm at least LCCD4, no gear engaged, idle feedback active, coolant above CLTEMP. |
| `$30DB` | 29 | `SecAirTest6_Begin` | Secondary air test, state 6: starts the active test, clears its counters. |
| `$30F8` | 17 | `SecAirTest7_Delay` | Secondary air test, state 7: delay LCCD5. |
| `$3109` | 63 | `SecAirTest8_SetTrim` | Secondary air test, state 8: sets the test value of the fuel trim (DiagCounter_DSO2SensorSigned) from the short-term trim minus LCCDF. |
| `$3148` | 17 | `SecAirTest9_Delay` | Secondary air test, state 9: delay LCCD7. |
| `$3159` | 53 | `SecAirTest10_WaitRich` | Secondary air test, state 10: holds the test trim. |
| `$318E` | 42 | `SecAirTest11_NextStep` | Secondary air test, state 11: next, richer trim step. |
| `$31B8` | 81 | `SecAirTest12_HoldRich` | Secondary air test, state 12: waits LCCD7. |
| `$3209` | 56 | `SecAirTest13_PumpOnWaitLean` | Secondary air test, state 13: switches the pump on and expects a lean downstream sensor within LCCD9 passes. |
| `$3241` | 111 | `SecAirTest14_Pass` | Secondary air test, state 14: passed. |
| `$32B0` | 49 | `DecrementDSO2SensorDiagnosticCounter_MM` | Downstream O2 sensor diagnostic counter (rich-signal timing). |
| `$428A` | 533 | `MonitorCatalyst` | OBD-II monitor. Catalyst efficiency (P0422). |
| `$5A0C` | 29 | `CheckCompanionChip_Unused` | Companion chip check: when LinkStatusFlags bit 2 is set, reports $D703 (code 53, P0605) and pulses $0409 bit 3. |
| `$5B01` | 9 | `Dead_5B01` | Short delay loop (Y = 7); nothing references it (dead). |
| `$5D87` | 48 | `CheckIfCheckEngineLightShouldBeOn_A_MM` | Charge-warning lamp control when CONFIG2 bit 5 is clear (OutputBits2 bit 4). |
| `$5DB7` | 57 | `CheckIfCheckEngineLightShouldBeOn_B_MM` | Charge-warning lamp control when CONFIG2 bit 5 is set (OutputBits2 bit 4). |
| `$5F02` | 57 | `VerifyOperationOfAmbientTempSensor_MM` | Plausibility check of the air temperature sensors at key-on (fault code 23, descriptor ErrBytes_CODE23_b). |
| `$6180` | 463 | `CheckErrorMaskingAndSetCodes_MM` | Torque converter clutch system monitor (code 37, P0740, descriptor $D983). |
| `$6411` | 168 | `FurtherMAPAndBaroDiagnostics2_SM` | MAP sensor rationality check against TPS (fault code 24, the ErrBytes_CODE24_b descriptor). |
| `$64B9` | 49 | `IncrementOrClearKnockDiagCounter_SM` | Knock sensor signal check (fault code 16). |
| `$68BE` | 221 | `OdometerInitAndEmrCheck_MM` | Emission maintenance reminder (EMR): keeps a mileage record in the internal EEPROM. |
| `$699B` | 20 | `ReadPreviousOdometerEntry` | Reads the odometer entry before the one with offset B in the EEPROM ring at $B600 and returns it plus one. |
| `$6A22` | 197 | `MonitorEgrFlow` | OBD-II monitor. EGR flow (P0401). Needs engine time LCB44, coolant LCB5E, speed above LCB5F/LCB60, closed loop, steady state, vacuum EgrMonVacuumMin and MAP / TPS / RPM windows (first phase $CB46-$CB4B, EGR18 / EGR9 / EGR15; second phase $CB50-$CB55, EGR16 / EGR19A / EGR17A, each a low/high pair checked by EGR_CheckHiLoLimits). |
| `$6AE7` | 35 | `EGR_CheckHiLoLimits` | Checks A against the low/high limit pair at 0,X and 1,X; aborts the caller (PULX) if outside. |
| `$6B0A` | 19 | `EGR_ResetEGRVars` | EGR monitor: starts a test, copies the filtered trim. |
| `$6B1D` | 116 | `EgrMon_Accumulate` | EGR monitor: accumulates MAP, throttle, rpm and trim limits during the test and decides pass or fail at the end. |
| `$6B91` | 50 | `EgrMon_FailedPass` | EGR monitor: counts a failed test. |
| `$6C36` | 9 | `DownloadHandler_Start` | Code download, byte mode: collects the address and data bytes. |
| `$9449` | 21 | `MonitorO2HeaterUp` | OBD-II monitor. Upstream O2 heater (P0135). |
| `$945E` | 29 | `MonitorO2HeaterDown` | OBD-II monitor. Downstream O2 heater (P0141). |
| `$9881` | 810 | `MonitorO2Response` | OBD-II monitor. Upstream O2 response (P0133). |
| `$9BAB` | 191 | `VerifyOperationOfDownstreamO2Sensor_MM` | Downstream O2 sensor check (fault code 21, the ErrBytes_CODE21_f descriptor). |
| `$9C6A` | 766 | `ControlPurgeSolenoid_MM` | Canister purge duty: on/off times for the companion chip register frame $58. |
| `$9F68` | 38 | `DetermineIndividualInjectorTrims_MM` | Individual cylinder fuel trims (CL1PTR..CLTRP4). |
| `$9F8E` | 37 | `FindCyl1Trim` | Cylinder trim 1: compares the learned trim with its cell and sets the limit flag. |
| `$9FB3` | 40 | `FindCyl3Trim` | Cylinder trim 3: compares the learned trim with its cell and sets the limit flag. |
| `$A0DB` | 61 | `CalculatePurgeFlowFactors` | Purge: air flow index from pulse width and rpm (PurgeAirFlow), base duty from LC8F4 and a vacuum factor from LC907. |
| `$A118` | 443 | `MonitorEvapPurgeFlow` | OBD-II monitor. EVAP purge flow (P0441). |
| `$A2D3` | 47 | `EvapMon_Abort` | Purge flow monitor: conditions lost, ends the test without a result. |
| `$A302` | 52 | `EvapMon_FailedPass` | Purge flow monitor: no reaction to full purge duty. |
| `$A337` | 552 | `MonitorFuelSystemRich` | OBD-II monitor. Fuel system rich (P0172). |
| `$A55F` | 189 | `MonitorFuelSystemLean` | OBD-II monitor. Fuel system lean (P0171). |
| `$A61C` | 91 | `FuelSysLean_FailedPass` | Fuel system monitor, lean: counts a failed test, saves the engine conditions and sets the fault bits. |
| `$AE3F` | 364 | `MonitorMisfire` | OBD-II monitor. Misfire (P0300-P0304). |
| `$E72A` | 8 | `GearSwitch_UpdateHoldTimer` | Loads GearChangeHoldTimer and sets BitFlags67 bit 1 when the input at $040E bit 0 is low. |
| `$E9C5` | 166 | `ObdMonitorScheduler` | Runs the ten OBD-II monitors from the table at $E939. |
| `$EA6B` | 41 | `EvalConditionList` | Evaluates a condition list at X (count, then 4-byte entries: RAM pointer, mask, operation) and returns Z clear if all hold. |
| `$EAA4` | 11 | `SetAllLessThanXPlus3` | Table helper: true when A is not above the limit in the record. |
| `$EAAF` | 11 | `SetAllGrtrThanXPlus3` | Table helper: true when A is not below the limit in the record. |
| `$EABA` | 350 | `ObdProcessMonitorResult` | Two-trip handling of a finished monitor (record at Y). |
| `$EC18` | 25 | `ObdCountGoodTrip` | OBD-II: counts a trip without a new emission fault. |
| `$EC3B` | 75 | `ObdMisfireSelectCode` | OBD-II misfire: chooses the code for one cylinder or for several cylinders (P0300) from MisfireCylConfirmed. |
| `$ECBC` | 27 | `EraseErorrCodes` | Clears the stored codes and the freeze frame. |
| `$ECD7` | 46 | `ObdSimilarConditions` | OBD-II "similar conditions" test against the record at X: sets bit 6 of X+2 if MAP is within $18 and RPM within $0C of the stored values and the closed-loop state matches. |
| `$ED05` | 22 | `ObdSaveConditions` | Stores the current RPM, MAP and closed-loop state in the similar-conditions record at X. |
| `$ED24` | 137 | `ObdMisfireMilLogic` | MIL handling for misfire: sets ObdStatusFlags bit 3 (blink) while a catalyst-damaging misfire is present, and turns the MIL off after enough good trips. [inferred] |
| `$EDAD` | 35 | `ObdWarmupCycleCheck` | Counts an OBD-II warm-up cycle once per trip: coolant at least $C7 and at least $16 above StartCoolantTemp. |
| `$EDD0` | 68 | `ObdAutoClearCodes` | After 40 warm-up cycles without the MIL, erases the codes, the confirmed bits of all monitors, the fault list $001B-$0022 and the bitmap $0135-$0148. |
| `$EE14` | 165 | `ObdUpdateReadiness` | Maintains ObdMonitorsComplete ($0100) in J1979 PID $01 byte D order: a bit is cleared when its monitor has completed. |
| `$EEB9` | 26 | `ObdTestTripResult` | OBD-II: carry set when the monitor of the record in Y has finished with the result that the lamp logic needs. |
| `$EED3` | 215 | `ObdTripEndLogic` | End-of-trip logic: once the engine has run long enough ($2C) and the O2 response and secondary air monitors are no longer enabled, marks the trip complete (ObdStatusFlags bit 6). |
| `$EFD1` | 45 | `ObdEvalBitFlags69` | Sets or clears BitFlags69 bit 5 from three condition lists at $EFAA, $EFBB and $EFCC (EvalConditionList). |
| `$FBF2` | 8 | `Lookup5ByteTable` | 2D lookup for tables with 5-byte records (16-bit outputs). |
| `$FBFA` | 20 | `Lookup5ByteTable_Enter` | Second entry of Lookup5ByteTable. Not reached in B4CC. |
| `$FC3B` | 46 | `FilterTPSbyB` | First order filter for a 16-bit value at X with weight B. |
| `$FC69` | 44 | `CalculateVariableRevLimit_MM` | Variable rev limiter (rev limit that depends on vehicle speed / TPS / MAP state). |
| `$FC9E` | 41 | `TPSandMAP_OK` | Variable engine speed limit: chooses the base limit from MAP and throttle. |
| `$FCC7` | 189 | `StoreVariableRevLimit` | Variable engine speed limit: MAP limit from rpm and throttle with coolant, alternator, A/C and power steering terms. |
| `$FD84` | 17 | `TurnOffVariableRevLimit` | Variable engine speed limit ends, counters cleared. |
| `$FD95` | 63 | `TurnOnVariableRevLimitNow` | Variable engine speed limit with a failed throttle sensor: limit by vehicle speed (table LCDC0). |
