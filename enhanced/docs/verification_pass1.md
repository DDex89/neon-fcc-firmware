# Main 255 kPa — static verification pass 1

Scope: cumulative B4CC Enhanced (5007033 and 5269718 source overlays), with standard PID 0B only. This is a source audit, not a successful firmware build. The 3-bar diagnostic experiment remains excluded.

## Fixed defects

1. **HC11 bit branches.** BRSET requires all selected mask bits to be set, not any selected bit. The earlier overboost mask A0 and knock mask E0 therefore missed individual asserted fault bits. Both dispatches now use BRCLR to select the no-fault path, then an unconditional branch to the existing fault path otherwise. Across all 256 flag bytes for each mask, the old A0 expression missed 128 cases and the old E0 expression missed 192. See the Motorola M68HC11 reference manual for the instruction semantics.
2. **Reset initialization.** The original reset clears ordinary RAM through 02FF, not the new mode byte at 0467. Enrichment16 now wraps the BARO initialization to clear BoostFuelPressureMode, and Transient16 calls that wrapper before initializing history. Both reset paths converge at this hook. This prevents a stale/uninitialized boost pressure-factor mode before the first main-loop update.
3. **Simulated MAP transfer.** The original TPS simulation at 5C7E returns a value in legacy sensor-equivalent ADC units. Previously it flowed through the new physical sensor calibration. Pressure16 now calls the original simulation and applies the original F4/15DC conversion, stores its clipped result in MapPressure16, and branches to the original MapValue store (84FC). The actual measured MAP path is unchanged. The binary validator checks the five-byte patch footprint and target. This does not establish a complete fault-handling strategy; simulated readings are still estimates, not sensor measurements.

## Checks performed

- Source anchors for simulated MAP and reset wrapper chain: checked.
- Independent host models: 512 flag/mask combinations and 256 simulated-transfer inputs passed. The builder includes the equivalent regression checks.
- Manual instruction-width count: approximate byte usage including generated calibration tables, not a listing or assembled result. The six DA0C–DFFF extension modules total about 1121/1524 bytes; nominal headroom about 403 bytes. B4CC MAP conversion ~73/307 bytes; BARO replacement ~83/117; minimal OBD handler ~26/374 (before FF50). The local branch displacements inspected in these modules fall in the signed-byte range. Exact assembled size and cross-module branches remain to be checked.

## Open blockers / next checks

- No VASM available locally and GitHub clone DNS failed. The available GitHub connector does not expose workflow dispatch; no CI run was initiated. Run the manual **smoke** job once, not full regression, using main.
- Inspect listing and actual machine-code patch signatures. Verify stock image SHA-256, ROM addresses, checksum and reserved gap boundaries. Resolve all build failures before any ECU programming.
- Review every new routine's CCR/register and stack contract, especially interrupt callers, shared MAP and pressure-factor publication, and max stack depth. The current host models do not execute the actual instruction stream.
- Audit the entire fuel re-enable path: some existing deceleration and other state branches can bypass the pressure checker. Confirm both cut and restoration behavior with all relevant states. A simulated sample, raw ADC, MAP16 and BARO can have different sampling times. Fault semantics, warm-reset BARO validity and raw diagnostics need isolated bench verification.
- Verify sensor transfer and pressure cap, stock PID 0B framing, legacy SCI and freeze-frame behavior. Do not claim scanner compatibility until hardware test.
- Default pressure cutoff remains restrictive, and fuel/spark tables remain synthetic bench fixtures. No engine-ready binary or calibration has been validated.

Manual workflow: https://github.com/DDex89/neon-fcc-firmware/actions/workflows/enhanced-map16.yml

Local equivalent (requires VASM):

    python3 enhanced/build_map16.py --base B4CC 5007033 --obd16 --bench-only

No automatic CI, no stock source edits and no new feature stage in this pass.
