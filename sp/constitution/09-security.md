# 09 — Security, Privacy & Session Standards

## Mandate

Trust dies in one breach or one creepy data practice.  
Security and privacy are product features, not compliance theater.

---

## Authentication Standards

### Principles

- Prefer passwordless OTP / magic factors appropriate to market; if passwords exist, modern hashing (Argon2id/bcrypt) + breach resistance.
- MFA available for sensitive actions and high-risk accounts.
- OTP rate-limited; never echo OTP in logs/analytics.
- Account recovery must not bypass safety holds.

### Rules

1. Authenticate every non-public endpoint.
2. Separate “logged in” from “verified enough for matching.”
3. Device/session binding awareness for suspicious changes.
4. Disable enumeration where practical (auth error messages).

---

## Authorization Standards

- Default deny.
- Authorization is server-side, resource-scoped.
- Role × relationship checks (circle member, request participant, admin).
- Privilege separation for safety operators/admin tools.
- Never use client-provided `userId` as authority without session bind.
- IDOR testing required for new resource endpoints.

### Trust Gates

Capabilities (examples) require documented gates:

| Capability | Gate examples |
|------------|---------------|
| Discover peers | Verification level + route overlap |
| Message | Accepted relationship / request state |
| See precise location | Explicit sharing session — never ambient stalker mode |
| Admin review | Role + audit |

---

## Security Standards

### Non-Negotiable

- TLS everywhere.
- Secure headers on web (CSP, etc. as applicable).
- Secrets in secret manager / env — never git.
- Dependency scanning in CI.
- Input validation + output encoding.
- CSRF protection for cookie session web flows.
- SQLi/XSS/SSRF/RCE class vulnerabilities are ship blockers.
- File uploads: type/size constraints + malware scanning path if user media exists.

### Threat Awareness (Product-Specific)

- Stalking via location/route leakage
- Impersonation / fake verification
- Harassment in messaging
- Scraping of member directories
- Social engineering of support tools

Mitigations must appear in specs for features that touch these risks.

---

## Privacy Standards

### Data Minimization

Collect only what is required for:

1. Safety
2. Matching on shared routes
3. Operating the service
4. Legal obligations

### Rules

- Explain each sensitive permission in human language.
- Precise home/work addresses: treat as highly sensitive; prefer geohash/area abstractions when possible.
- No sale of personal data.
- No advertising trackers that exfiltrate identity graphs.
- Retention limits documented and enforced.
- User export/delete flows must be implementable.
- Analytics scrub PII.
- Employees access PII on least privilege + audit.

### Consent

- Consent is specific, informed, withdrawable.
- Matching visibility controls are user-understandable.
- Default to smaller visibility circles when uncertain.

---

## Session Management Standards

| Rule | Detail |
|------|--------|
| Tokens | Short-lived access + rotating refresh (or equivalent server sessions) |
| Storage | Prefer httpOnly secure cookies for web; secure storage on native |
| Revocation | Logout revokes; “log out all devices” supported |
| Idle | Sensitive actions may require re-auth |
| Concurrent | Detect anomalous multi-device patterns |
| Fixation | Rotate session on login |

Never put long-lived bearer tokens in localStorage without ADR + hardening plan.

---

## Logging Standards (Security Lens)

Log:

- Auth failures/successes (without secrets)
- Permission denials on sensitive resources
- Safety report submissions
- Admin actions
- Rate-limit triggers

Do not log:

- Passwords, OTP codes, tokens
- Full payment PANs (if any)
- Raw precise location trails beyond need
- Message body content unless required for a gated safety tool with policy

Every log line: timestamp, level, `request_id`, actor (if any), event code.

---

## Safety Tooling

- In-app report with categories.
- Block / leave circle / cancel request always reachable.
- Emergency guidance must not be buried.
- Abuse queues prioritized over growth metrics.
- False reporting considerations without chilling legitimate reports.

---

## Security DO / DON'T

**DO**

- Fail closed.
- Patch critically within agreed SLAs.
- Review authz on every new endpoint.
- Run least privilege for infra roles.

**DON'T**

- Don’t build shadow tracking.
- Don’t share user data with partners without contracts + minimization.
- Don’t use production data in local dev.
- Don’t disable security controls to “move faster.”
