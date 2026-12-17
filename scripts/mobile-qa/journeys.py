"""Scripted mobile user journeys with screenshots + video (Playwright, emulated devices).

  python -I scripts/mobile-qa/journeys.py --base http://localhost:3100 --out Docs/mobile-qa/baseline \
      --state <tmp>/state-rider.json --driver-state <tmp>/state-driver.json [--devices iphone-se,pixel7]

Each step is recorded PASS / FAIL with a screenshot; a failing step does not stop later journeys.
Test data only: throwaway @example.com accounts created on the local stack.
"""

import argparse
import asyncio
import json
import re
import secrets
import sys
import time
from pathlib import Path

from playwright.async_api import async_playwright

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from audit import new_context  # noqa: E402
from matrix import DEVICES  # noqa: E402
from audit import PROBE  # noqa: E402

# Headless WebKit on Windows runs requestAnimationFrame at ~1-3 fps, which stalls Playwright's
# "stable" actionability check; on WebKit we tap with force=True (the app itself responds fine).
FORCE = {"on": False}


class Journey:
    def __init__(self, name, page, outdir):
        self.name, self.page, self.dir = name, page, outdir / name
        self.steps, self.n = [], 0
        self.dir.mkdir(parents=True, exist_ok=True)

    async def step(self, label, fn=None, *, expect=None):
        self.n += 1
        rec = {"n": self.n, "step": label, "result": "PASS"}
        try:
            if fn:
                await fn()
            await self.page.wait_for_timeout(700)
            if expect:
                ok, detail = await expect()
                if not ok:
                    rec["result"], rec["detail"] = "FAIL", detail
                elif detail:
                    rec["detail"] = detail
        except Exception as e:
            rec["result"], rec["detail"] = "FAIL", f"{type(e).__name__}: {str(e).splitlines()[0][:240]}"
        shot = self.dir / f"{self.n:02d}-{re.sub(r'[^a-z0-9]+', '-', label.lower())[:40]}.jpg"
        try:
            await self.page.screenshot(path=str(shot), type="jpeg", quality=70, scale="css")
            rec["screenshot"] = str(shot).replace("\\", "/")
        except Exception:
            pass
        rec["url"] = self.page.url
        self.steps.append(rec)
        print(f"  [{rec['result']}] {self.name} #{self.n} {label} {rec.get('detail', '')}", flush=True)
        return rec["result"] == "PASS"


def url_is(page, pattern):
    async def check():
        return bool(re.search(pattern, page.url)), page.url
    return check


def visible(page, selector):
    async def check():
        loc = page.locator(selector).first
        try:
            await loc.wait_for(state="visible", timeout=8000)
            return True, None
        except Exception:
            return False, f"not visible: {selector}"
    return check


async def dismiss_cookies(page):
    """The banner mounts after hydration (useEffect), so wait for it briefly."""
    btn = page.get_by_role("button", name="Just the essentials")
    try:
        await btn.first.wait_for(state="visible", timeout=4000)
        await btn.first.click(timeout=3000, force=FORCE['on'])
        await btn.first.wait_for(state="detached", timeout=3000)
    except Exception:
        pass


async def no_h_overflow(page):
    """Same element-level probe as audit.py (maps and clipped containers excluded)."""
    p = await page.evaluate(PROBE)
    return not p["overflow"], (f"overflow: {p['overflow'][:2]}" if p["overflow"] else f"viewport {p['vw']}px, no content past the edge")


async def j_marketing_nav(j, base):
    p = j.page
    await j.step("open home", lambda: p.goto(base + "/"), expect=visible(p, "h1"))
    await dismiss_cookies(p)
    await j.step("home has no horizontal overflow", expect=lambda: no_h_overflow(p))
    menu = p.get_by_role("button", name=re.compile("menu", re.I))
    await j.step("open mobile menu", lambda: menu.first.click(force=FORCE['on']), expect=visible(p, "a[href='/safety']:visible"))
    await j.step("tap Safety in menu", lambda: p.locator("a[href='/safety']:visible").first.click(force=FORCE['on']), expect=url_is(p, r"/safety$"))
    await j.step("browser back", lambda: p.go_back(), expect=url_is(p, r":\d+/$"))
    await j.step("browser forward", lambda: p.go_forward(), expect=url_is(p, r"/safety$"))
    await j.step("reload keeps page", lambda: p.reload(), expect=visible(p, "h1"))
    await j.step("footer reachable", lambda: p.locator("footer").first.scroll_into_view_if_needed(), expect=visible(p, "footer"))
    await j.step("FAQ deep link", lambda: p.goto(base + "/faq"), expect=visible(p, "h1"))
    acc = p.locator("summary, button[aria-expanded]").first
    await j.step("expand first FAQ item", lambda: acc.click(force=FORCE['on']), expect=lambda: no_h_overflow(p))


async def j_signup_flow(j, base, creds):
    p = j.page
    await j.step("open sign-up", lambda: p.goto(base + "/sign-up"), expect=visible(p, "input[placeholder='Your name']"))
    await dismiss_cookies(p)
    submit = p.locator("button[type=submit]").first

    async def empty_submit_blocked():
        disabled = await submit.is_disabled()
        if not disabled:
            await submit.click(force=FORCE['on'])
            await p.wait_for_timeout(600)
        return ("/sign-up" in p.url), ("button disabled until valid" if disabled else "submit shows inline validation")
    await j.step("empty form cannot submit", expect=empty_submit_blocked)

    async def fill():
        await p.fill("input[placeholder='Your name']", "QA Journey")
        await p.fill("input[type=email]", creds["email"])
        await p.fill("input[type=password]", "short")
    await j.step("short password shows validation", fill,
                 expect=lambda: _still_on(p, "/sign-up"))

    async def fill_ok():
        await p.fill("input[type=password]", creds["password"])
        for cb in await p.locator("input[type=checkbox]").all():
            await cb.check(force=FORCE['on'])
    await j.step("fill valid details + accept terms", fill_ok)
    await j.step("submit creates account", lambda: submit.click(force=FORCE['on']), expect=_wait_leave(p, "/sign-up"))
    await j.step("onboarding renders without overflow", expect=lambda: no_h_overflow(p))


async def _still_on(p, path):
    return path in p.url, p.url


def _wait_leave(p, path):
    async def check():
        for _ in range(30):
            if path not in p.url:
                return True, p.url
            await p.wait_for_timeout(500)
        txt = (await p.locator("[role=alert], .text-\\[var\\(--color-danger\\)\\]").all_inner_texts())[:2]
        return False, f"still on {p.url} {txt}"
    return check


async def j_signin_session(j, base, creds):
    p = j.page
    await j.step("open sign-in", lambda: p.goto(base + "/sign-in"), expect=visible(p, "input[type=email]"))
    await dismiss_cookies(p)

    async def bad():
        await p.fill("input[type=email]", creds["email"])
        await p.fill("input[type=password]", "WrongPassword!9")
        await p.locator("button[type=submit]").first.click(force=FORCE['on'])
    await j.step("wrong password shows error", bad, expect=_error_shown(p))

    async def good():
        await p.fill("input[type=password]", creds["password"])
        await p.locator("button[type=submit]").first.click(force=FORCE['on'])
    await j.step("correct password signs in", good, expect=_wait_leave(p, "/sign-in"))
    await j.step("reload keeps session", lambda: p.reload(), expect=lambda: _not_on(p, "/sign-in"))
    await j.step("open protected /join directly", lambda: p.goto(base + "/join"), expect=lambda: _not_on(p, "/sign-in"))


async def _not_on(p, path):
    await p.wait_for_timeout(1500)
    return path not in p.url, p.url


def _error_shown(p):
    async def check():
        for _ in range(20):
            await p.wait_for_timeout(500)
            alerts = [t.strip() for t in await p.locator("[role=alert]").all_inner_texts() if t.strip()]
            body = (await p.locator("body").inner_text()).lower()
            if alerts or any(k in body for k in ("incorrect", "invalid", "wrong", "doesn't match", "does not match", "try again")):
                return "/sign-in" in p.url, f"{p.url} alert={alerts[:1]}"
        return False, f"no error message after 10s at {p.url}"
    return check


async def j_forgot(j, base):
    p = j.page
    await j.step("open forgot-password", lambda: p.goto(base + "/forgot-password"), expect=visible(p, "input[type=email]"))
    await dismiss_cookies(p)

    async def go():
        await p.fill("input[type=email]", "qa.mobile.nobody@example.com")
        await p.locator("button[type=submit]").first.click(force=FORCE['on'])

    async def confirmed():
        await p.wait_for_timeout(2000)
        body = (await p.locator("body").inner_text()).lower()
        return any(k in body for k in ("check your", "sent", "if an account", "on its way")), body[:160].replace("\n", " ")
    await j.step("submit shows confirmation", go, expect=confirmed)


async def j_rider_dashboard(j, base):
    p = j.page
    await j.step("open rider dashboard", lambda: p.goto(base + "/join"), expect=visible(p, "nav.fixed"))
    await dismiss_cookies(p)
    await j.step("dashboard has no horizontal overflow", expect=lambda: no_h_overflow(p))
    nav = p.locator("nav.fixed button, nav.fixed a")
    count = await nav.count()
    labels = [" ".join(((await nav.nth(i).inner_text()) or "").split()) for i in range(count)]

    async def tap_nav(i):
        if "/join" not in p.url:
            await p.goto(base + "/join")
            await nav.nth(i).wait_for(state="visible", timeout=15000)
        await nav.nth(i).click(force=FORCE['on'])

    async def after_tap():
        ok, detail = await no_h_overflow(p)
        return ok, f"{p.url.replace(base, '')} | {detail}"
    for i, label in enumerate(labels):
        await j.step(f"bottom nav: {label.encode('ascii', 'ignore').decode().strip() or i}", lambda i=i: tap_nav(i), expect=after_tap)
    for tab in ("walking", "settings", "profile", "schedule", "requests"):
        await j.step(f"deep link tab={tab}", lambda tab=tab: p.goto(f"{base}/join?tab={tab}"), expect=lambda: no_h_overflow(p))
    await j.step("reload on tab keeps tab", lambda: p.reload(), expect=url_is(p, r"tab=requests"))


async def j_chat(j, base):
    p = j.page
    await j.step("open Connect (chat) tab", lambda: p.goto(base + "/join?tab=chat"), expect=lambda: no_h_overflow(p))
    await dismiss_cookies(p)
    box = p.locator("textarea, input[placeholder*='message' i]").first
    if await box.count():
        long = "Long message test " * 30
        await j.step("type long message", lambda: box.fill(long), expect=lambda: no_h_overflow(p))
    else:
        await j.step("chat panel renders (no conversations for new account)",
                     expect=lambda: _text_any(p, ("no conversation", "no chats", "no messages", "start", "connect")))


async def _text_any(p, words):
    body = (await p.locator("body").inner_text()).lower()
    hit = [w for w in words if w in body]
    return bool(hit), f"matched {hit}"


async def j_driver_route(j, base):
    p = j.page
    await j.step("open driver dashboard", lambda: p.goto(base + "/dashboard"), expect=lambda: no_h_overflow(p))
    await dismiss_cookies(p)
    await j.step("open new route form", lambda: p.goto(base + "/routes/new"), expect=lambda: no_h_overflow(p))
    await j.step("map canvas rendered", expect=visible(p, "canvas, .maplibregl-map, .leaflet-container"))
    await j.step("routes list", lambda: p.goto(base + "/routes"), expect=lambda: no_h_overflow(p))
    await j.step("weekly schedule editor", lambda: p.goto(base + "/schedule"), expect=lambda: no_h_overflow(p))


async def run(args):
    out = Path(args.out) / "journeys"
    dev_ids = args.devices.split(",")
    report = []
    async with async_playwright() as pw:
        browsers = {}
        for dev in [d for d in DEVICES if d[0] in dev_ids]:
            print(f"== {dev[1]}", flush=True)
            FORCE["on"] = dev[2] == "webkit"
            creds = {"email": f"qa.journey.{int(time.time())}.{secrets.token_hex(2)}@example.com",
                     "password": "MobileQa!" + secrets.token_hex(5)}
            plan = [
                ("marketing-nav", None, lambda j: j_marketing_nav(j, args.base)),
                ("signup", None, lambda j: j_signup_flow(j, args.base, creds)),
                ("signin-session", None, lambda j: j_signin_session(j, args.base, creds)),
                ("forgot-password", None, lambda j: j_forgot(j, args.base)),
                ("rider-dashboard", args.state, lambda j: j_rider_dashboard(j, args.base)),
                ("chat", args.state, lambda j: j_chat(j, args.base)),
                ("driver-route", args.driver_state, lambda j: j_driver_route(j, args.base)),
            ]
            for name, state, fn in plan:
                ctx, _ = await new_context(pw, browsers, dev, state, extra={
                    "record_video_dir": str(Path(args.out) / "videos" / dev[0] / name),
                    "record_video_size": {"width": 390, "height": 844}})
                page = await ctx.new_page()
                j = Journey(name, page, out / dev[0])
                try:
                    await fn(j)
                except Exception as e:
                    j.steps.append({"n": j.n + 1, "step": "journey crashed", "result": "FAIL", "detail": str(e)[:240]})
                await ctx.close()
                report.append({"device": dev[0], "label": dev[1], "journey": name, "steps": j.steps})
        for b in browsers.values():
            await b.close()
    (Path(args.out) / "journeys-results.json").write_text(json.dumps(report, indent=1), encoding="utf-8")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://localhost:3100")
    ap.add_argument("--out", default="Docs/mobile-qa/baseline")
    ap.add_argument("--state", required=True)
    ap.add_argument("--driver-state", required=True)
    ap.add_argument("--devices", default="iphone-se,pixel7,firefox-360")
    asyncio.run(run(ap.parse_args()))
