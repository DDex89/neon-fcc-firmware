# Edited calibrations (R&D)

[Русский](README.ru.md)

**Research and development only.** These calibrations use the unchanged program of an original image with other data. They are not original Chrysler or Mopar Performance files, and **none of them has run on an engine**.

| Folder | What it is | State |
|---|---|---|
| [5007033-egr-knock](5007033-egr-knock/README.md) | Mopar Performance (SOHC, manual) with EGR and knock control | 46 simulator checks passed; not tested on hardware |
| [5269712-mopar-atx](5269712-mopar-atx/README.md) | factory automatic (SOHC) with the spark and enrichment of Mopar Performance; EGR and knock control are those of the factory | 49 simulator checks passed; not tested on hardware |

Each folder holds a `recipe.json` (what is taken from where and why), the generated list of changes with old and new values, and a README with the measurements. The images are built locally and not
committed, like the original ROMs ([roms/README.md](../roms/README.md)):

```sh
python tools/make_cal.py --all      # build/edited/<name>.bin and a matching <name>.xdf, checks the hash
```

The name of the calibration stands as text at `$FF60` in unused ROM, so that a chip can be recognised later. The part number stays that of the original, because `$B805` is also the target of the checksum.

## A calibration of your own

- By hand: edit in [TunerPro](../docs/en/tunerpro.md), then `tools/fixcal.py`.
- As a recipe: copy a folder, change `recipe.json`, run `python tools/make_cal.py edited/<name> --accept`. A recipe can copy items from another image, add the difference between two images, set values and
  curves. The advantage: every change has a reason and can be repeated.

Then the simulator: `python emulator/test_stock.py --image <part>=<file>` and `python emulator/compare_cal.py <part> new=<part>:<file>`.

## What the simulator cannot tell

It does not know knock, it does not model EGR gas, and its mixture is right only to some percent. So before driving: wideband sensor at full load, check that the knock sensor works, no full load before both are clear.
