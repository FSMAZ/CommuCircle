"""Regression gate over harness results. Exit 1 if any route regresses.

  python -I scripts/mobile-qa/check.py Docs/mobile-qa/after-fixes

Fails on: content past the viewport edge, clipped text, controls without an accessible
name, inputs without a label, touch targets under 24x24 CSS px (map markers excluded),
page errors, or a 5xx from the app's own /v1 API.
"""

import json
import sys

sys.stdout.reconfigure(errors="backslashreplace")
from pathlib import Path


def rows(d: Path):
    for name in ("widths-results.json", "devices-results.json"):
        f = d / name
        if not f.exists():
            continue
        for block in json.loads(f.read_text(encoding="utf-8")):
            where = block.get("id") or f"{block['width']}px"
            for r in block["routes"]:
                yield where, r


def main():
    d = Path(sys.argv[1] if len(sys.argv) > 1 else "Docs/mobile-qa/after-fixes")
    failures, checked = [], 0
    for where, r in rows(d):
        checked += 1
        p = r.get("probe")
        if r.get("error") or p is None:
            failures.append((where, r["route"], "load", r.get("error")))
            continue
        checks = {
            "overflow": p["overflow"],
            "clipped-text": [c for c in p["clippedText"] if "sr-only" not in c["el"]],
            "unnamed-control": [u for u in p["unlabeled"] if "leaflet" not in u],
            "input-no-label": p["inputsNoLabel"],
            "small-target": [t for t in p["smallTargets"] if "leaflet" not in t["el"]],
            "page-error": [c for c in r.get("console", []) if c.startswith("pageerror")],
            "api-5xx": [f for f in r.get("failedRequests", []) if f.startswith("5") and "/v1/" in f],
        }
        for kind, items in checks.items():
            if items:
                failures.append((where, r["route"], kind, items[:2]))
    for f in failures:
        print("FAIL", *f)
    print(f"{checked} page checks, {len(failures)} failures")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
