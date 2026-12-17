"""Aggregate harness JSON into per-route findings (prints JSON or markdown).

  python -I scripts/mobile-qa/summarize.py Docs/mobile-qa/baseline [--md]
"""

import json
import sys
from collections import defaultdict
from pathlib import Path


def load(d: Path):
    out = {}
    for name in ("widths-results.json", "devices-results.json", "journeys-results.json"):
        f = d / name
        if f.exists():
            out[name.split("-")[0]] = json.loads(f.read_text(encoding="utf-8"))
    return out


def route_findings(widths):
    """route -> {issue kind -> {widths, samples}}"""
    agg = defaultdict(lambda: defaultdict(lambda: {"widths": [], "samples": []}))
    meta = defaultdict(dict)
    for row in widths:
        w = row["width"]
        for r in row["routes"]:
            route = r["route"]
            m = meta[route]
            m.setdefault("status", r.get("status"))
            m.setdefault("finalUrl", r.get("finalUrl"))
            if r.get("error"):
                agg[route]["load-error"]["widths"].append(w)
                agg[route]["load-error"]["samples"].append(r["error"])
                continue
            p = r.get("probe") or {}
            for kind, key in (("overflow", "overflow"), ("clipped-text", "clippedText"),
                              ("small-target", "smallTargets"), ("unlabeled-control", "unlabeled"),
                              ("input-no-label", "inputsNoLabel")):
                items = p.get(key) or []
                if items:
                    agg[route][kind]["widths"].append(w)
                    for it in items:
                        s = json.dumps(it) if not isinstance(it, str) else it
                        if s not in agg[route][kind]["samples"] and len(agg[route][kind]["samples"]) < 6:
                            agg[route][kind]["samples"].append(s)
            if p.get("tinyText"):
                agg[route]["tiny-text"]["widths"].append(w)
                for it in p.get("tinyTextSamples", []):
                    s = json.dumps(it)
                    if s not in agg[route]["tiny-text"]["samples"] and len(agg[route]["tiny-text"]["samples"]) < 4:
                        agg[route]["tiny-text"]["samples"].append(s)
            for c in r.get("console") or []:
                if c not in agg[route]["console-error"]["samples"] and len(agg[route]["console-error"]["samples"]) < 4:
                    agg[route]["console-error"]["samples"].append(c)
                    agg[route]["console-error"]["widths"].append(w)
            for c in r.get("failedRequests") or []:
                if c not in agg[route]["failed-request"]["samples"] and len(agg[route]["failed-request"]["samples"]) < 4:
                    agg[route]["failed-request"]["samples"].append(c)
                    agg[route]["failed-request"]["widths"].append(w)
            if len(p.get("h1") or []) != 1:
                agg[route]["h1-count"]["widths"].append(w)
                if not agg[route]["h1-count"]["samples"]:
                    agg[route]["h1-count"]["samples"].append(f"{len(p.get('h1') or [])} h1 elements")
    return agg, meta


def main():
    d = Path(sys.argv[1])
    data = load(d)
    agg, meta = route_findings(data.get("widths", []))
    if "--md" in sys.argv:
        for route in sorted(agg, key=lambda r: (r.startswith("/join?"), r)):
            kinds = agg[route]
            print(f"\n### {route}  (status {meta[route].get('status')}, final {meta[route].get('finalUrl')})")
            for k, v in kinds.items():
                ws = sorted(set(v["widths"]))
                print(f"- **{k}** @ {ws}: " + " | ".join(v["samples"][:3]))
    else:
        print(json.dumps({r: {k: {"widths": sorted(set(v["widths"])), "samples": v["samples"]} for k, v in ks.items()}
                          for r, ks in agg.items()}, indent=1))


if __name__ == "__main__":
    main()
