#!/usr/bin/env python3
"""One command after every change of annotations/ or of the documentation.

    python3 tools/regenerate.py              # generate the sources of all bases and all generated pages, build all 17 images, check links
    python3 tools/regenerate.py --enhanced   # also build the FCC Enhanced variants and compare them with enhanced/build_hashes.json
    python3 tools/regenerate.py --enhanced --accept    # ... and store the new hashes (after an intended change of enhanced/)
    python3 tools/regenerate.py --check      # nothing is generated, only build and check

FCC Enhanced patches the generated source by text, so a new comment in annotations/ can break it or, worse, move a patch. Needs vasm
(VASM, see docs/en/building.md), capstone and roms/. The exit code is the number of problems.
"""
import argparse, glob, hashlib, json, os, re, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASES = [[], ["--base", "B559"], ["--base", "B4F3"], ["--base", "B4C2"]]
IMAGES = 17
OPTIONS = [None, "--fuel16", "--spark16", "--pressure16", "--enrichment16", "--knock16", "--transient16", "--obd16"]
HASHES = os.path.join(ROOT, "enhanced", "build_hashes.json")
problems = []


def py(*a):
    p = subprocess.run([sys.executable] + list(a), cwd=ROOT, capture_output=True, text=True)
    if p.returncode:
        problems.append(" ".join(a)); print(p.stdout[-2000:], p.stderr[-2000:])
    return p.stdout


def generate():
    for b in BASES:
        py("tools/gen_source.py", "--roms", "roms", *b)
    for g in ("gen_cal_docs.py", "gen_fault_docs.py", "gen_ram_docs.py", "gen_code_map.py"):
        py("tools/" + g, "--roms", "roms")
    py("tools/isr_races.py", "--docs")
    py("tools/gen_xdf.py")
    py("tools/gen_map_docs.py")
    py("tools/gen_monitor_docs.py")


def build():
    n = sum(py("tools/build.py", *b).count("OK - byte-identical") for b in BASES)
    print("original images byte-identical: %d of %d" % (n, IMAGES))
    if n != IMAGES:
        problems.append("%d of %d original images" % (n, IMAGES))


def enhanced(accept):
    t = time.time() - 1
    for o in OPTIONS:
        py("enhanced/build_map16.py", "--base", "B4CC", "5007033", *([o] if o else []), "--profile", "example-255", "--bench-only")
    py("enhanced/build_map16.py", "--base", "ALL", "--bench-only")
    py("enhanced/engine-test/rev-c4-experiment/build_atmospheric_experiment.py", "--out", "build/enhanced-c4", "--bench-only")
    py("enhanced/oem-bugfix/build_oem_bugfix.py")
    py("enhanced/oem-fast/build_oem_fast.py")
    py("enhanced/map16-option/build_map16_option.py")
    py("enhanced/map16-option/build_map16_option.py", "5007033", "--sensor", "0.5=0,4.5=250")      # the invented sensor of the tests
    py("enhanced/engine-test/rev-c4-experiment/build_fast_experiment.py", "--out", "build/enhanced-c4-fast", "--bench-only")
    new = {os.path.relpath(f, ROOT).replace(os.sep, "/"): hashlib.sha256(open(f, "rb").read()).hexdigest()
           for f in sorted(glob.glob(os.path.join(ROOT, "build", "enhanced-*", "**", "*.bin"), recursive=True) + glob.glob(os.path.join(ROOT, "build", "oem-*", "???????-OEM-*.bin"))) if os.path.getmtime(f) >= t}
    if accept:
        json.dump(new, open(HASHES, "w"), indent=1); open(HASHES, "a").write("\n")
        print("Enhanced: %d hashes stored" % len(new)); return
    old = json.load(open(HASHES))
    bad = [k for k in sorted(set(old) | set(new)) if old.get(k) != new.get(k)]
    print("Enhanced images unchanged: %d of %d" % (len(old) - len([k for k in bad if k in old]), len(old)))
    problems.extend("Enhanced differs: " + k for k in bad)


def slug(h):
    h = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", h).strip().lower()
    return re.sub(r"[^\w\- ]", "", h.replace("`", "")).replace(" ", "-")


def anchors(path):
    s, n = set(), {}
    code = False
    for l in open(path, encoding="utf-8"):
        code ^= l.startswith("```")
        s |= set(re.findall(r'<a (?:id|name)="([^"]+)"', l))
        m = re.match(r"#+ (.*)", l)
        if m and not code:
            a = slug(m.group(1)); s.add(a + ("-%d" % n[a] if a in n else "")); n[a] = n.get(a, 0) + 1
    return s


def links():
    files = [f for p in ("*.md", "docs/en/*.md", "docs/ru/*.md", "emulator/*.md", "edited/*.md", "edited/*/*.md", "research/README.md", "roms/*.md", "enhanced/README.md", "enhanced/oem-*/*.md", "enhanced/map16-option/*.md")
             for f in glob.glob(os.path.join(ROOT, p))]
    seen, n = {}, 0
    for f in files:
        text = re.sub(r"```.*?```", "", open(f, encoding="utf-8").read(), flags=re.S)
        for t in re.findall(r"\]\(<?([^)>\s]+)>?\)", text):
            if re.match(r"[a-z]+:", t):
                continue
            path, _, a = t.partition("#")
            q = os.path.normpath(os.path.join(os.path.dirname(f), path)) if path else f
            n += 1
            if not os.path.exists(q):
                problems.append("%s: no file %s" % (os.path.relpath(f, ROOT), t))
            elif a and q.endswith(".md") and a not in seen.setdefault(q, anchors(q)):
                problems.append("%s: no anchor %s" % (os.path.relpath(f, ROOT), t))
    print("links checked: %d in %d pages" % (n, len(files)))


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--enhanced", action="store_true"); ap.add_argument("--accept", action="store_true"); ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    if not a.check:
        generate()
    build()
    print("TunerPro definitions: " + ("checked" if "PROBLEM" not in py("tools/xdfcheck.py") else "problems"))
    print(py("tools/make_cal.py", "--all").strip())
    if a.enhanced:
        enhanced(a.accept)
    links()
    for p in problems:
        print("PROBLEM:", p)
    sys.exit(min(len(problems), 99))
