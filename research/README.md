# Research on the original FCC firmware and the HC11 emulator / Исследования оригинального FCC и эмулятор HC11

Copied from ECU-Test-Bench on 2026-12-22 with its layout: `tools/` (the HC11 core is
`tools/verify_fcc_binary_isr.mjs`, plus FCC probes, audits and contracts), `profiles/` (FCC and
HC11 notes), `validation/` (runs and archived reports). Run the tools from this folder. Source,
hashes and owner groups: [docs/migration](../docs/migration/README.md).

Скопировано из ECU-Test-Bench 22.12.2026 с исходной раскладкой: `tools/` (ядро HC11 —
`tools/verify_fcc_binary_isr.mjs`, а также зонды, проверки и контракты FCC), `profiles/` (заметки по
FCC и HC11), `validation/` (прогоны и архивные отчёты). Инструменты запускать из этой папки. Источник,
хэши и группы-владельцы: [docs/migration](../docs/migration/README.md).

These tools execute single routines and interrupt handlers. The simulator of the whole controller, with which the original images were checked, is in [emulator/](../emulator/README.md); its CPU
core was compared with this one. / Эти инструменты выполняют отдельные подпрограммы и обработчики. Эмулятор всего блока, на котором проверялся оригинал, лежит в [emulator/](../emulator/README.ru.md); его
ядро сверено со здешним.

HC11 emulator module map / карта модулей эмулятора HC11: [HC11_EMULATOR_MODULES.md](HC11_EMULATOR_MODULES.md).
