# Connect Security Review (Phase 0–1)

## Fixed / mitigated in Phase 1

| Issue | Action |
|-------|--------|
| Insecure unused `ChatGateway` (spoofable accountId) | **Deleted** |
| Missing `/socket.io` edge proxy | Added to Caddy, nginx, Next rewrite |
| Camera/mic blocked globally | Permissions-Policy set to `(self)` for future calls |

## Open

| Issue | Severity | Plan |
|-------|----------|------|
| Server AES ≠ E2EE | High (product claim risk) | Phase 4; never market as E2EE until review |
| Realtime CORS `origin: true` | Medium | Tighten to allowlist |
| No Redis rate-limit distribution | Medium | Phase 2 |
| FCM may include message context vars | Medium | Ensure no body plaintext for E2EE |
| Admin decryption capability via CHAT_ENCRYPTION_KEY | High for privacy narrative | Document; migrate to E2EE |

## Rules

- No destructive production migrations without approval.
- No fabricated security test passes.
