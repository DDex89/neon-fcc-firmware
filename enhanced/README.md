# FCC Enhanced

Development area for modified FCC firmware routines, separate from the byte-identical original firmware reconstruction.

## First development target: 16-bit MAP support

- Configurable MAP sensor transfer function for 1, 2, 2.5 and 3 bar absolute sensors.
- Separate 16-bit absolute manifold pressure representation, with the final fixed-point format and RAM allocation to be verified.
- Replace the original conversion routine at `$E8DF` where practical. Preserve its entry point and neighboring code; use minimal additional ROM if an in-place implementation cannot fit.
- Audit calling conventions, register and condition-code effects, interrupt safety, and all legacy MAP consumers before integration.
- Migrate fuel, ignition, barometric compensation, diagnostics and overboost protection in subsequent stages.
- Keep stock source and byte-identical build targets unchanged until a separate Enhanced build target is established.

Status: development directory initialized. No modified firmware is implemented or validated yet.
