# CommuCircle Connect — Feature Matrix

**Legend:** `DONE` | `PARTIAL` | `PLANNED` | `BLOCKED` | `NOT STARTED`  
**Updated:** 2026-11-27 (Phase 1 messaging foundation in progress)

---

## A. Advanced private messaging

| # | Feature | Backend | Frontend | Tests | Evidence | Status |
|---|---------|---------|----------|-------|----------|--------|
| 1 | One-to-one messaging | Y (ride/route) | Y | Partial | QA 2026-11-27 | PARTIAL |
| 2 | Group messaging | N | N | N | — | NOT STARTED |
| 3 | Text messages | Y | Y | Partial | — | DONE (legacy) |
| 4 | Emoji | Y (unicode text) | Partial | N | — | PARTIAL |
| 5–6 | Stickers / GIFs | N | N | N | — | NOT STARTED |
| 7 | Reactions | Y | Y | NOT TESTED | — | PARTIAL |
| 8 | Reply | Y | Y | NOT TESTED | — | PARTIAL |
| 9 | Threads | N | N | N | — | NOT STARTED |
| 10–11 | Edit / delete / delete-for-everyone | Y | Y | NOT TESTED | — | PARTIAL |
| 12–15 | Forward / pin / star / bookmarks | N | N | N | — | NOT STARTED |
| 16–18 | Sent / delivered / read | Read: Y; delivered: N | Partial | Partial | — | PARTIAL |
| 19–21 | Typing / online / last-seen privacy | Typing Y; presence N | Typing Y | NOT TESTED | — | PARTIAL |
| 22–27 | Voice / image / video / PDF / multi / preview | N | N | N | — | NOT STARTED |
| 28–30 | Message/conversation search / unread | Unread partial | Partial | N | — | PARTIAL |
| 31–33 | Drafts / expiration / disappearing | N | N | N | — | NOT STARTED |
| 34–37 | Archive / mute / block / report | Block: Y product | Partial | N | — | PARTIAL |
| 38–44 | Notif prefs / retries / offline sync / pagination / virtualization / multi-device / privacy | Pagination Y | Partial | N | — | PARTIAL |

## B–J. Collaboration, calls, media, extras

| Area | Status | Blockers |
|------|--------|----------|
| B Schedule sharing + calendar | NOT STARTED | — |
| C Tasks / checklists | NOT STARTED | — |
| D Polls | NOT STARTED | — |
| E Group events | NOT STARTED | Groups first |
| F Live location sharing | NOT STARTED | Trip tracking exists separately |
| G Voice/video (LiveKit) | NOT STARTED | LiveKit/TURN credentials; Permissions-Policy |
| H Advanced groups | NOT STARTED | Schema |
| I Media + S3 + client encrypt | PARTIAL — upload API + local/S3 store; client encrypt flag; UI attach control pending | S3 optional (`AWS_S3_BUCKET`) |
| J QR verify, translation, a11y, etc. | NOT STARTED | Prioritize a11y with UI |

## Cross-cutting

| Area | Status |
|------|--------|
| E2EE (Signal/MLS) | NOT STARTED — server AES ≠ E2EE |
| Redis WS scale | NOT STARTED — no Redis in compose |
| `/socket.io` proxy | **FAIL** today — Phase 1 P0 |
| Evidence pack | Folders created; screenshots NOT YET for Connect |

This matrix is updated every phase. Claims require evidence paths under `Docs/communication-evidence/`.
