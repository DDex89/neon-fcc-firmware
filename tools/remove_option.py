#!/usr/bin/env python3
"""Removes an option from the repository, in one step.

    python3 tools/remove_option.py                 # which options there are
    python3 tools/remove_option.py fuel16 --dry-run   # what would go
    python3 tools/remove_option.py fuel16          # removes it; then look at "git status" and commit, or take it back with "git checkout . && git clean -fd enhanced"
    python3 tools/remove_option.py map16 --all     # together with the options that need it

An option is the folder enhanced/<name>-option: code, builder, tests, description. Outside of it there are only
  - its images and their hashes: build/..., enhanced/build_hashes.json
  - text in the documentation between <!-- option NAME --> and <!-- /option NAME -->; a page shows nothing of these marks
Originals, OEM Bugfix and OEM Fast are not touched. The program ends with an error if a link to the option is left anywhere.
"""
import argparse
import glob
import json
import os
import re
import shutil
import sys

from options import ROOT, options


def pages():
    return [f for f in glob.glob(os.path.join(ROOT, "**", "*.md"), recursive=True) if not os.path.relpath(f, ROOT).startswith(("build" + os.sep, ".git" + os.sep))]


def strip(text, name):
    """Text without the marked parts. A line that held nothing else goes with them."""
    mark = re.compile(r"<!-- option %s -->.*?<!-- /option %s -->" % (name, name), re.S)
    n = len(mark.findall(text))
    text = mark.sub("\0", text)
    text = re.sub(r"(?m)^[ \t|*\-\[\]x]*\0[ \t|\0]*\n", "", text).replace("\0", "")      # nothing left but a bullet or the bars of a table row
    if "option %s -->" % name in text:
        raise SystemExit("a mark of %s is not closed" % name)
    return re.sub(r"\n{3,}", "\n\n", text) if n else text, n


def remove(o, dry):
    name, folder = o["name"], os.path.relpath(o["folder"], ROOT)
    print("%s: folder %s, %d files" % (name, folder, sum(len(f) for _, _, f in os.walk(o["folder"]))))
    p = os.path.join(ROOT, "enhanced", "build_hashes.json")
    with open(p, encoding="utf-8") as h:
        text = h.read()
    hashes = json.loads(text)
    gone = [k for k in hashes if k.startswith(o["build_folder"] + "/")]
    print("  %d hashes in enhanced/build_hashes.json, images in %s" % (len(gone), o["build_folder"]))
    if not dry:
        for k in gone:
            del hashes[k]
        with open(p, "w", encoding="utf-8") as h:
            json.dump(hashes, h, indent=1)
            h.write("\n" * text.endswith("\n"))
        shutil.rmtree(os.path.join(ROOT, o["build_folder"]), ignore_errors=True)
        shutil.rmtree(o["folder"])
    left = []
    for f in pages():
        if f.startswith(o["folder"] + os.sep):
            continue
        with open(f, encoding="utf-8") as h:
            old = h.read()
        new, n = strip(old, name)
        if n:
            print("  %s: %d marked part%s" % (os.path.relpath(f, ROOT), n, "s" * (n > 1)))
            if not dry:
                with open(f, "w", encoding="utf-8") as h:
                    h.write(new)
        if name + "-option" in new:
            left.append(os.path.relpath(f, ROOT))
    if left:
        raise SystemExit("still mentioned outside of the marks: " + ", ".join(left))


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("name", nargs="?")
    p.add_argument("--all", action="store_true", help="also the options that need this one")
    p.add_argument("--dry-run", action="store_true")
    k = p.parse_args()
    have = {o["name"]: o for o in options()}
    if not k.name:
        for o in have.values():
            print("%-8s %s%s" % (o["name"], os.path.relpath(o["folder"], ROOT), ", needs " + ", ".join(o["needs"]) if o["needs"] else ""))
        return
    if k.name not in have:
        raise SystemExit("no option %s; there are: %s" % (k.name, ", ".join(have) or "none"))
    gone = [k.name]
    for o in have.values():                            # sorted: those that are needed come first
        if set(o["needs"]) & set(gone):
            gone.append(o["name"])
    if len(gone) > 1 and not k.all:
        raise SystemExit("%s is needed by %s. Remove both with --all, or %s first." % (k.name, " and ".join(gone[1:]), " and ".join(gone[1:])))
    for n in reversed(gone):
        remove(have[n], k.dry_run)
    print("nothing changed (--dry-run)" if k.dry_run else 'removed. Check: python3 tools/regenerate.py --check; then "git add -A && git commit"')


if __name__ == "__main__":
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    main()
