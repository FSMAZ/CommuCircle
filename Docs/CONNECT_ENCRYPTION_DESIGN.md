# Connect Encryption Design

**Status:** Design — **not** production-grade E2EE until independent review.

## Today

- Optional server AES-256-GCM at-rest (`CHAT_ENCRYPTION_KEY`, prefix `cc1:`).
- Server can decrypt → **not E2EE**.
- Phase 4 foundation: `connect_crypto_devices` stores **public** identity/signed/one-time prekeys only.
- API: `POST/GET/DELETE /v1/me/connect/crypto/devices`, `GET /v1/me/connect/crypto/peers/:accountId/bundle` (shared-conversation ACL).
- Responses include `e2eeStatus: keys_registered_not_production_reviewed` — **do not claim production E2EE**.

## Target

| Layer | Approach |
|-------|----------|
| 1:1 messages | Signal Protocol (libsignal / maintained JS binding) |
| Groups | Evaluate MLS; until then sealed-sender group sender keys with clear membership rekey |
| Attachments | Client encrypt → S3 ciphertext; server stores key id + size + MIME only |
| Voice notes / location / sensitive schedule | Same as attachments or message payload ciphertext |
| WebRTC | DTLS-SRTP via LiveKit |
| Device identity | Identity key + signed prekeys; verification QR; revoke device |
| Backup | User-held recovery key; no admin backdoor |

## Server-visible metadata (expected)

conversationId, senderAccountId, timestamps, seq, ciphertext length, device ids, push tokens, membership.

## Non-goals

Administrative decryption API. Plaintext E2EE content in FCM payloads.
