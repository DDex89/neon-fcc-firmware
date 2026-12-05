# VASM toolchain archive inventory

Owner-provided ZIPs received 2026-12-05. This inventory records original archive identity and upstream provenance. The archive payloads are not contained in this commit; direct Git transport was unavailable. Do not infer that the ZIPs have been uploaded.

| Original filename | Size (bytes) | SHA-256 | Use |
|---|---:|---|---|
| vasm-mirror-a13e7e728a3dd5a9ba468bf479119e0bc23e70fd.zip | 720671 | 09c599eee75c3dd78314399a45b1b7a90acad50ad376730f45b26a930599468e | Pinned FCC build dependency |
| vasm-mirror-master.zip | 703535 | 1c62972f9abd793a70e5f3996c979030edd9a0b78bfdf52bb6d806de009fb100 | Supplementary snapshot, revision unverified; not a substitute for the pinned dependency |

Both local ZIP CRC checks passed. Both archives contain a LICENSE and build files. The pinned revision is the one specified by the existing FCC build documentation. Archive hashes identify the supplied ZIP bytes, not a claim that future regenerated GitHub ZIPs will be byte-identical.

## Upstream
- [Pinned source ZIP](https://github.com/StarWolf3000/vasm-mirror/archive/a13e7e728a3dd5a9ba468bf479119e0bc23e70fd.zip)
- [Pinned upstream commit](https://github.com/StarWolf3000/vasm-mirror/tree/a13e7e728a3dd5a9ba468bf479119e0bc23e70fd)
- [Upstream mirror](https://github.com/StarWolf3000/vasm-mirror)
- [Official VASM site](http://sun.hasenbraten.de/vasm/)

See [existing build instructions](../../docs/en/building.md). Prefer the pinned snapshot, not the moving master. Keep third-party archive originals unchanged and preserve their license. The supplied LICENSE permits unmodified archive redistribution for non-commercial use, with specific commercial exceptions; consult the license for other uses. No firmware, calibration, source, or CI change.

## Archival
Target directory for future original ZIP archival: tools/third-party/. Binary transfer pending. Retain the two original filenames above and verify hashes after transfer.
