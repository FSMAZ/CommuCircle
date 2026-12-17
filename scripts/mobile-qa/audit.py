"""CommuCircle mobile QA harness (Playwright, emulated devices).

Usage (from repo root, app running locally):
  python -I scripts/mobile-qa/audit.py auth    --base http://localhost:3000 --state <tmp>/state.json
  python -I scripts/mobile-qa/audit.py devices --base ... --out Docs/mobile-qa/baseline [--state ...]
  python -I scripts/mobile-qa/audit.py widths  --base ... --out Docs/mobile-qa/baseline [--state ...]

The auth state file holds session cookies for a throwaway @example.com test account:
keep it outside the repo (scratch/temp dir). Results: <out>/<mode>-results.json + screenshots.
"""

import argparse
import asyncio
import json
import os
import re
import secrets
import sys
import time
from pathlib import Path

from playwright.async_api import async_playwright

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from matrix import AUTH_ROUTES, CORE_AUTH_ROUTES, CORE_ROUTES, DEVICES, PUBLIC_ROUTES, WIDTHS  # noqa: E402

PROBE = (HERE / "probe.js").read_text(encoding="utf-8")
IGNORED_CONSOLE = re.compile(r"Download the React DevTools|\[HMR\]|\[Fast Refresh\]|webpack-hmr|turbopack-hmr")


def slug(route: str) -> str:
    s = route.strip("/").replace("/", "__") or "home"
    return re.sub(r"[^a-zA-Z0-9_\-]", "_", s)


async def settle(page, full_scroll: bool):
    """Wait for hydration; scroll through the page so reveal-on-scroll content renders."""
    try:
        await page.wait_for_load_state("networkidle", timeout=8000)
    except Exception:
        pass
    await page.wait_for_timeout(800)
    if full_scroll:
        await page.evaluate(
            """async () => {
                const h = () => document.documentElement.scrollHeight;
                for (let y = 0; y < h() && y < 30000; y += Math.round(innerHeight * 0.7)) {
                    window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120));
                }
                window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 400));
            }"""
        )


async def visit(ctx, base, route, shot_path=None, full_page=False):
    page = await ctx.new_page()
    console, failed = [], []
    page.on("console", lambda m: m.type == "error" and not IGNORED_CONSOLE.search(m.text) and console.append(m.text[:300]))
    page.on("pageerror", lambda e: console.append("pageerror: " + str(e)[:300]))
    page.on("requestfailed", lambda r: failed.append(f"FAILED {r.method} {r.url[:160]} {r.failure}"))
    page.on("response", lambda r: r.status >= 400 and not r.url.endswith("favicon.ico") and failed.append(f"{r.status} {r.request.method} {r.url[:160]}"))
    rec = {"route": route, "status": None, "finalUrl": None, "loadMs": None}
    t0 = time.time()
    try:
        resp = await page.goto(base + route, wait_until="load", timeout=90000)
        rec["status"] = resp.status if resp else None
        rec["loadMs"] = int((time.time() - t0) * 1000)
        await settle(page, full_scroll=full_page)
        rec["finalUrl"] = page.url.replace(base, "")
        rec["probe"] = await page.evaluate(PROBE)
        if shot_path:
            shot_path.parent.mkdir(parents=True, exist_ok=True)
            await page.screenshot(path=str(shot_path), full_page=full_page, type="jpeg", quality=70, scale="css", timeout=60000)
            rec["screenshot"] = str(shot_path).replace("\\", "/")
    except Exception as e:  # record, don't abort the matrix
        rec["error"] = f"{type(e).__name__}: {str(e)[:300]}"
    rec["console"] = console[:10]
    rec["failedRequests"] = failed[:10]
    await page.close()
    return rec


async def new_context(pw, browsers, dev, state, extra=None):
    did, label, engine, descriptor, overrides = dev
    if engine not in browsers:
        browsers[engine] = await getattr(pw, engine).launch()
    opts = dict(pw.devices[descriptor]) if descriptor else {}
    opts.pop("default_browser_type", None)
    if engine == "firefox":
        opts.pop("is_mobile", None)
    opts.update(overrides)
    opts.update(extra or {})
    opts.setdefault("locale", "en-PK")
    opts.setdefault("timezone_id", "Asia/Karachi")
    ctx = await browsers[engine].new_context(**opts)
    if state:
        await login(ctx, state)
    return ctx, opts


_pool_index = {}


async def login(ctx, creds_path, base=None):
    """Each browser context signs in on its own: refresh-token rotation + reuse detection
    (correctly) revokes a session family whose token is replayed by parallel contexts."""
    pool = json.loads(Path(creds_path).read_text(encoding="utf-8"))
    i = _pool_index.get(creds_path, 0)
    _pool_index[creds_path] = i + 1
    acct = pool["accounts"][i % len(pool["accounts"])]
    r = await ctx.request.post((base or pool["base"]) + "/v1/auth/login",
                               data={"email": acct["email"], "password": acct["password"], "rememberMe": True})
    if r.status != 200:
        raise RuntimeError(f"login failed for test account: HTTP {r.status} {(await r.text())[:160]}")


def device_meta(dev, opts):
    did, label, engine, descriptor, _ = dev
    return {
        "id": did, "label": label, "engine": engine, "descriptor": descriptor,
        "viewport": opts.get("viewport"), "dpr": opts.get("device_scale_factor", 1),
        "isMobile": opts.get("is_mobile", False), "hasTouch": opts.get("has_touch", False),
        "userAgent": opts.get("user_agent", "(engine default)"),
        "locale": opts.get("locale"),
    }


async def run_devices(args):
    out = Path(args.out)
    routes = CORE_ROUTES + (CORE_AUTH_ROUTES if args.state else [])
    if args.routes:
        routes = args.routes.split(",")
    devices = [d for d in DEVICES if not args.only or d[0] in args.only.split(",")]
    results = []
    async with async_playwright() as pw:
        browsers = {}
        sem = asyncio.Semaphore(args.concurrency)

        async def one(dev):
            async with sem:
                ctx, opts = await new_context(pw, browsers, dev, args.state)
                meta = device_meta(dev, opts)
                meta["routes"] = []
                for r in routes:
                    shot = out / "devices" / dev[0] / f"{slug(r)}.jpg"
                    rec = await visit(ctx, args.base, r, shot, full_page=False)
                    meta["routes"].append(rec)
                    print(f"[{dev[0]}] {r} -> {rec.get('status')} {rec.get('error','')}", flush=True)
                await ctx.close()
                results.append(meta)

        await asyncio.gather(*(one(d) for d in devices))
        for b in browsers.values():
            await b.close()
    order = [d[0] for d in DEVICES]
    results.sort(key=lambda m: order.index(m["id"]))
    out.mkdir(parents=True, exist_ok=True)
    (out / "devices-results.json").write_text(json.dumps(results, indent=1), encoding="utf-8")


async def run_widths(args):
    out = Path(args.out)
    routes = PUBLIC_ROUTES + (AUTH_ROUTES if args.state else [])
    if args.routes:
        routes = args.routes.split(",")
    widths = [int(w) for w in args.widths.split(",")] if args.widths else WIDTHS
    shot_widths = {320, 375, 768}
    results = []
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        sem = asyncio.Semaphore(args.concurrency)

        async def one(w):
            async with sem:
                mobile = w < 768
                ctx = await browser.new_context(
                    viewport={"width": w, "height": 800 if mobile else 1024},
                    device_scale_factor=2, is_mobile=mobile, has_touch=True,
                    locale="en-PK", timezone_id="Asia/Karachi",
                    user_agent=(pw.devices["Pixel 7"]["user_agent"] if mobile else None),
                )
                if args.state:
                    await login(ctx, args.state)
                row = {"width": w, "routes": []}
                for r in routes:
                    shot = out / "widths" / str(w) / f"{slug(r)}.jpg" if w in shot_widths else None
                    rec = await visit(ctx, args.base, r, shot, full_page=True)
                    row["routes"].append(rec)
                    print(f"[{w}] {r} -> {rec.get('status')} {rec.get('error','')}", flush=True)
                await ctx.close()
                results.append(row)

        await asyncio.gather(*(one(w) for w in widths))
        await browser.close()
    results.sort(key=lambda r: r["width"])
    out.mkdir(parents=True, exist_ok=True)
    name = args.name or "widths-results.json"
    (out / name).write_text(json.dumps(results, indent=1), encoding="utf-8")


async def run_auth(args):
    """Create --count throwaway @example.com accounts with onboarding finished through the public API.
    Writes {"base", "accounts": [{email, password}]} to --state: keep that file OUT of the repo."""
    accounts = []
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        for _ in range(args.count):
            ctx = await browser.new_context()
            req = ctx.request
            email = f"qa.mobile.{int(time.time())}.{secrets.token_hex(2)}@example.com"
            pwd = "MobileQa!" + secrets.token_hex(6)
            steps = []

            async def call(method, path, body=None):
                r = await req.fetch(args.base + path, method=method, data=body, headers={"content-type": "application/json"})
                txt = await r.text()
                steps.append({"call": f"{method} {path}", "status": r.status, "body": txt[:200]})
                return r.status, (json.loads(txt) if txt.startswith("{") else txt)

            await call("POST", "/v1/auth/register", {"email": email, "password": pwd, "displayName": "QA Mobile Tester",
                                                     "acceptTerms": True, "acceptPrivacy": True})
            await call("PATCH", "/v1/me/onboarding", {
                "fullName": "QA Mobile Tester", "phoneE164": "+92300" + str(secrets.randbelow(9000000) + 1000000),
                "persona": "employee", "hasVehicle": args.driver,
                "homeArea": "Gulshan-e-Iqbal", "workArea": "Clifton",
                "homeLat": 24.9204, "homeLng": 67.0932, "workLat": 24.8138, "workLng": 67.0300,
            })
            await call("POST", "/v1/me/onboarding/complete", {})
            days = [{"day": d, "enabled": d not in ("Sat", "Sun"), "departureTime": "08:00",
                     "returnTime": None if d in ("Sat", "Sun") else "18:00"}
                    for d in ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")]
            await call("POST", "/v1/me/weekly-schedule/complete", {"days": days})
            st, me = await call("GET", "/v1/me")
            await call("POST", "/v1/auth/logout", {})
            await ctx.close()
            accounts.append({"email": email, "password": pwd})
            print(json.dumps({"email": email, "nextStep": me.get("nextStep") if isinstance(me, dict) else None,
                              "statuses": [s["status"] for s in steps],
                              "errors": [s["body"] for s in steps if s["status"] >= 400]}))
        await browser.close()
    Path(args.state).write_text(json.dumps({"base": args.base, "accounts": accounts}, indent=1), encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["auth", "devices", "widths"])
    ap.add_argument("--base", default="http://localhost:3000")
    ap.add_argument("--out", default="Docs/mobile-qa/baseline")
    ap.add_argument("--state", default=None)
    ap.add_argument("--routes", default=None)
    ap.add_argument("--widths", default=None)
    ap.add_argument("--only", default=None, help="comma list of device ids")
    ap.add_argument("--name", default=None)
    ap.add_argument("--driver", action="store_true")
    ap.add_argument("--count", type=int, default=3)
    ap.add_argument("--concurrency", type=int, default=4)
    args = ap.parse_args()
    fn = {"auth": run_auth, "devices": run_devices, "widths": run_widths}[args.mode]
    asyncio.run(fn(args))


if __name__ == "__main__":
    main()
