# Connect Screenshot Index

**Generated:** 2026-11-27 (local browser QA with dummy accounts)  
**Account:** `test.circler1@commucircle.test` (seeded; not production)

Root: `Docs/communication-evidence/screenshots/`

| File | Viewport | What it proves |
|------|----------|----------------|
| `messaging/desktop-conversation-list.png` | desktop | Chat inbox lists seeded peer **Test Captain One** |
| `messaging/desktop-private-chat.png` | desktop | Open private thread with Connect actions |
| `messaging/desktop-private-chat-poll-actions.png` | desktop | Poll message + Voice/Video/Attach controls |
| `messaging/mobile-private-chat.png` | mobile 390 | Mobile chat header + sync/message count |

## Notes

- Screenshots are from **actual** local browser session (`localhost:3000`), not mockups.
- Hydration warning badge may appear in Next.js **dev** mode — not a production layout claim.
- Cleanup dummy users: `node services/api/prisma/seed-connect-test-users.js --cleanup`
