# FCC C4 indexed memory operand inventory — 2026-12-05
ID FCC-C4/5007033/O2-SPARK-RAWREF-29. Continuation RAWREF-28 e636a2d8b0f5723c5df1a7ad8434de8da824ec10. Preflight register MD 60ef152e67ed2136244f98484cb87588cb35b3ab. Heads FCC cce07bddc528caf8773287fe2d20442fdd4e33e7, Bench 99c8744468077776978998e36f64c7d71db60aa1, SBEC3 2e89a05f18980c18dfa962a01ff5ee1a4f867472, ReCore main 1975dd0ef88b43f1c7d457f83590c8f5127e2a5c, DinoFuel ce54f4806472c6677e3f2e8a4868436e4fbe3031, wiki f0bd33444b6e159f0e78d4b7d3893692dcfbb5cd. Active ReCore dinofuel-128k TODO blob 374377243786721aa15bdf07223275db943364a6 confirms architecture-specific ownership. New stock RUNTIME-HEATER-30 and SBEC3 XDF admission separate. No duplicate native tests.
## Indexed operands
Reconstructed C3 with old-byte-checked 22/3/8/2 C4/DTC/sentinel/ISO-Y overlays, checksum adjustment and selected timing-neutral two-change control as RAWREF-28. Prior exact hashes reused, not freshly SHA256 checked. Executed typed graph decoder core blob afbec8f70905ef035f29bf285b294a923becb548 in session with indexed operand instrumentation. 20838 nodes, three residual domains unchanged. Saved hash-gated standalone CLI tools/audit_fcc_c4_indexed_reader_inventory.mjs commit 64dfcc13629b59aa94aedd84622e1d26c4648501; standalone not launched.
| Register | Read | Write | RMW | total |
|---|---:|---:|---:|---:|
| X |646|196|265|1107|
| Y |208|17|101|326|
| all |854|213|366|1433|
Memory operands only, not indexed call/jump or implicit stack transfers. Decoder classification uses HC11 opcode/prefix and width; not independent instruction execution. For 255 sites found immediate LDX/LDY contiguous predecessor with matching index register, calculated effective address including width; no local overlap with three candidate spans. Other 1178 sites lack this simple pattern. Neither set is an exhaustive register-provenance or all-predecessor proof; even the 255 sites can have alternate entry, and data-dependent base changes, calls, stack, IRQ and out-of-graph domains remain open. Existing prior 1434-site inventory was on untyped graph; do not equate count change to runtime difference.
## Immediate base screen
902 decoded immediate LDX/LDY sites. Consider unsigned offsets 0..255 plus possible second byte. Only base FE00 at 1A5D could overlap any candidate under that crude range screen. Source 05_asd_relay.asm blob 27d223e75bae049b54617d9a80d7ee1c4227a247 shows FE00 used as numeric threshold by CPX KeyOnOrEngineRunningTime at common tail L1A95, not dereferenced in the selected path. Does not prove other computed bases impossible.
## CCB5 focused screen
No raw big-endian CCB5 word in selected image. Seven immediate base sites have hypothetical unsigned offset reach to CCB5; normal lookup source consumers and source-defined extents are:
| site | actual base | source label | normal table shape/end |
|---|---|---|---|
| AFD4 | CC59 | TABLEcc5f | 2-point, CC5F |
| AFDE | CC46 | TABLEcc4c | 3-point, CC50 |
| AFE6 | CC12 | TABLEcc18 | 7x7 grid, CC45 |
| 40AC | CBE8 | TABLEcbee | 5-point, CBFA |
| 874B | CBFB | TABLEcc01 | 4-point, CC09 |
| 85CF | CBBC | TABLEcbc2 | 5-point, CBCE |
| ED5A | CC73 | TABLEcc79 | 4-point, CC81 |
Source 5007033.asm blob 5350e098bdc446bac4be744a656431bd654d4e51 parsed through E229; zero unhandled directives. Compared 2D n*4-1 and 3D 3+rows*cols byte extents against fetched C3 blob f17b24f3143d2059c68738b288a9c0f76b04d8e5: all seven agree. Relevant code sources 27_dwell_knock.asm,10_idle_speed.asm,20_crank_cam_fuel.asm,33_map_diag_utils.asm confirm Lookup4ByteTable or Lookup3DTableRoutine_2. Prior validated overlays do not edit these extents. CCB5/CCB6 raw FF/1F, source 12_o2_closed_loop.asm blob 5dc9cb618b0dca77caaa05c4824f17cf0854ba71 selects LCCB6 and reads offsets 0/1 at L49E9; no CCB5 read in that specific path. These seven ordinary table extents exclude CCB5; arbitrary indexes, other computed readers and actual helper/caller bounds still open. No claim CCB5 is free.
## Broad readers and diagnostic table
ROM checksum source 14_rom_checksum.asm blob 89cfcd6d3d46053d2fa4f57c575bc1351df742bd at 56E7 reads whole ROM except EEPROM via eight indexed ADDA per iteration. All 37 candidate bytes and CCB5 are necessarily included on completed checksum path: global no-read claim is false; checksum coverage distinct from semantic table ownership. Preserve sum and diagnostic compatibility; no patch applied.
Reuse FCC_DRB_FAST_TABLE_AUDIT.md blob b030d2789053f4ec03ef33e3706c3f801da2a9fd for table bounds and command distinctions. Fresh static read of all 256 raw FASTDAX words (223 in-section, 33 beyond including command values not necessarily data selectors), all unchanged vs no-cave pre-compaction control, zero target into candidate spans. Not valid command-domain enumeration or execution. Word E1AE still aliases 046A (raw index196); prior DRB RAM2 direct-write suffix evidence retained, no new protocol experiment. Generic diagnostics and dynamic service domains remain open.
## Next
Resolve remaining dataflow beyond immediate predecessor patterns, prioritizing calculated bases around candidate spans, known diagnostic/read domains and table consumers rather than repeating completed matrices. RAM046A lifetime and independent Spark validity/publication remain unqualified. No ROM allocation, working firmware, calibration, XDF, EEPROM, CI or hardware edits; no new native execution or ROM output.
