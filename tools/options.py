#!/usr/bin/env python3
"""The options of the repository: every folder enhanced/<name>-option with an option.json. The other tools ask here, so that no option is
named in them and a removed folder leaves nothing behind (tools/remove_option.py)."""
import glob
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def options(root=ROOT):
    """All options, those that others need first. Keys: name, title, needs, build_folder, build, block, folder."""
    found = {}
    for f in sorted(glob.glob(os.path.join(root, "enhanced", "*-option", "option.json"))):
        with open(f, encoding="utf-8") as h:
            o = json.load(h)
        o["folder"] = os.path.dirname(f)
        if os.path.basename(o["folder"]) != o["name"] + "-option":
            raise ValueError("%s: the folder must be called %s-option" % (f, o["name"]))
        found[o["name"]] = o
    out = []
    while found:
        ready = [n for n, o in found.items() if not set(o["needs"]) & set(found)]
        if not ready:
            raise ValueError("options need each other: " + ", ".join(found))
        out += [found.pop(n) for n in ready]
    return out


def block(o, rom):
    """Calibration block of option o in an image of 60928 bytes, or None: {name: value}, and the first address of each."""
    b = o["block"]
    a, sign = int(b["address"], 16) - 0x1200, bytes.fromhex(b["signature"])
    if bytes(rom[a:a + len(sign)]) != sign:
        return None
    return {n: (int.from_bytes(rom[a + k:a + k + size], "big"), a + 0x1200 + k, size) for n, k, size in b["items"]}


if __name__ == "__main__":
    for o in options():
        print("%-8s %s%s" % (o["name"], os.path.relpath(o["folder"], ROOT), ", needs " + ", ".join(o["needs"]) if o["needs"] else ""))
