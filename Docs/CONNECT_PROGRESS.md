# Connect Progress Tracker

| Phase | Item | Status |
|-------|------|--------|
| 0 | Repository audit | DONE |
| 0 | Architecture / matrix / migration docs | DONE |
| 1 | `/socket.io` proxy (Caddy, nginx, Next) | DONE |
| 1 | Delete insecure ChatGateway | DONE |
| 1 | Additive schema + migration SQL | DONE (apply pending) |
| 1 | Idempotent send, reply, edit, delete, reactions | DONE (code) |
| 1 | Typing WS + UI reply/react/edit | DONE (code) |
| 1 | Automated tests / screenshots | PARTIAL / NOT TESTED |
| 2 | Redis Socket.IO adapter + presence | DONE (optional REDIS_URL; docker redis :6380) |
| 2 | Cluster-aware isUserInRoom | DONE |
| 3 | Partitioning design doc | DONE (activation later) |
| 4 | Crypto device public-key registry API | DONE (not production E2EE) |
| 5 | Media attachments + S3-ready store | DONE (local default; S3 when bucket set) |
| 6 | Calling signaling + history | DONE (LiveKit media BLOCKED) |
| 7 | Schedule create/share/calendar | DONE (ICS/Google BLOCKED) |
| 8 | Polls + tasks APIs | DONE (groups UI/roles PARTIAL/NOT STARTED) |
| 9 | Live location share APIs | DONE (map UI PARTIAL) |
| 10 | Offline drafts + push policy | PARTIAL (local drafts; NEW_MESSAGE push has no body plaintext) |
| 11–12 | Load tests + Playwright evidence pack | PENDING |

Update after each phase gate.
