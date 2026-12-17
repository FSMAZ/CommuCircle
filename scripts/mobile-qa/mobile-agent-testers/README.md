# Running pierridotite/mobile-agent-testers against CommuCircle

Status in this audit: **inspected and configured, NOT EXECUTED.** It needs credentials and a
public repository that only the project owner can create (see "What you run" below).

## What the framework is (from its README, workflow and scripts, reviewed 2026-12-02)

* A GitHub **template repo**. Its workflow `.github/workflows/agent-testers.yml` starts one
  headless Claude Code agent per persona. Each agent drives a phone and writes `report.md`
  plus numbered screenshots. Results are **encrypted** with your public key before upload, and
  `scripts/collect.sh` decrypts them and writes `SUMMARY.md`. `scripts/dashboard.py` renders the map dashboard locally.
* Platforms: Android emulators, iOS Simulators, and a **web** mode. The web mode is the one that fits
  CommuCircle, because CommuCircle is a Next.js web app and there is no native build here (`apps/mobile`
  is not a shipped app). Web mode runs Playwright on free Linux runners:
  WebKit for iPhone personas, Chromium for Android personas (`scripts/web/browser.py`). These are the same
  engines this audit used locally.
* The Claude Code plugin (`/plugin install mobile-agent-testers@mobile-agent-testers`) only
  adds a setup skill that walks you through creating the testers repo. It does not run tests on
  your machine.
* Privacy (PRIVACY.md): no server of theirs; it uses your GitHub Actions and your Claude credentials;
  logs of a **public** repo are public (the template encrypts artifacts).

## Architecture for CommuCircle

```
your-org/commucircle-testers (public, from template)   ── no CommuCircle source code
   └─ workflow agent-testers.yml  web_url=https://<staging host>
          ├─ job per persona: Playwright phone browser + Claude Code agent
          └─ encrypted results → artifact → you: scripts/collect.sh <run id>
```

* No private source is needed: web mode only opens `web_url`.
* Point it at a **staging** deployment, not production. The agents sign up, so they would
  create accounts in whatever database `web_url` uses. Accounts follow the `@example.com` pattern from the brief.
* Add our personas: append `personas-commucircle.json` (10 personas: first-time Android, first-time
  iPhone, small screen, large screen, big text + contrast, Arabic, Urdu, slow network, low-tech, returning
  user) to the testers repo's `personas.json`. Copy `commucircle-brief.md` to `briefs/commucircle.md`.
* Known limits: web personas have no font-scale field (big-text persona uses increased contrast), and
  there is no network-throttling field (the slow-network persona is a behaviour brief only).

## What you run (in your own terminal; setup asks for your Claude sign-in)

```bash
gh repo create commucircle-testers --public --template pierridotite/mobile-agent-testers --clone
cd commucircle-testers && ./setup.sh          # Windows: .\setup.ps1
# copy personas-commucircle.json entries into personas.json, brief into briefs/commucircle.md, commit, push
gh workflow run agent-testers.yml -f android_personas=none -f ios_personas=none \
  -f web_personas=cc-first-android,cc-first-iphone,cc-small-screen,cc-large-screen,cc-big-text \
  -f web_url=https://<staging-host> -f brief=briefs/commucircle.md -f record_video=true
bash scripts/collect.sh <run id> && python3 scripts/dashboard.py runs/<run id>
```

Run the remaining 5 personas as a second batch: the README warns that 20 agents at once can
use up a Claude Pro/Max 5-hour window in about 15 minutes.
