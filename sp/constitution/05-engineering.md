# 05 — Engineering Standards

## Engineering Ethos

Design for millions. Never over-engineer. Never under-engineer.  
Ship calm, correct, readable systems that protect trust.

---

## Code Quality Standards

### Non-Negotiable

- Type safety preferred everywhere practical (TypeScript/strict equivalents).
- No dead code merged.
- No secrets in repo.
- No unexplained `any` / unchecked exceptions in critical paths.
- Public functions document intent when non-obvious; code explains *how*, comments explain *why*.
- Complexity must be justified in review (Constitution Check / Complexity Tracking).

### DO

- Small PRs with one purpose.
- Explicit error types/results over silent failures.
- Pure functions at domain core; side effects at edges.
- Feature flags for risky rollouts.

### DON'T

- Don’t abstract before the second real use.
- Don’t add frameworks for novelty.
- Don’t leave TODO without owner/issue.
- Don’t commit commented-out code blocks.

---

## Folder Structure Standards

Target shape (adapt names, keep intent):

```text
apps/
  mobile/                 # Mobile-first client
  web/                    # Desktop adaptation / marketing if needed
packages/
  ui/                     # Design system components + tokens
  domain/                 # Shared domain types & pure logic
  api-client/             # Typed API SDK
  config/                 # Shared eslint/tsconfig
services/
  api/                    # Backend application
  workers/                # Async jobs
infra/                    # IaC, deploy definitions
sp/constitution/          # Product DNA (this Constitution)
specs/                    # Feature specs/plans/tasks
history/                  # PHRs + ADRs
```

### Rules

- UI primitives live in `packages/ui`, not feature folders.
- Domain rules do not live in widgets.
- Feature folders compose; they do not fork the design system.
- Backend modules organize by domain capability (routes, circles, trust, safety), not by technical layer alone.

---

## Naming Convention Standards

| Kind | Convention | Example |
|------|------------|---------|
| Files (TS/JS) | `kebab-case` | `route-match-card.tsx` |
| React components | `PascalCase` | `RouteMatchCard` |
| Functions / vars | `camelCase` | `createCommuteRequest` |
| Constants | `SCREAMING_SNAKE` or const object | `MAX_CIRCLE_SIZE` |
| DB tables | `snake_case` plural | `commute_routes` |
| DB columns | `snake_case` | `created_at` |
| API resources | plural nouns | `/v1/circles` |
| Events | `domain.action` | `match.requested` |
| Feature flags | `area.capability` | `safety.panic_button` |

Names MUST reveal intent. No `data`, `temp`, `stuff`, `helper2`.

---

## Git Standards

### Branches

`###-short-feature-name` for features (SpecKit style), or `type/short-name` when not under a numbered spec.

### Commits

- Imperative mood, why-focused.
- One logical change per commit when practical.
- Never commit secrets, dumps, or personal data fixtures with real PII.

### Reviews

- Trust, privacy, a11y, and performance are review dimensions — not optional nits.
- Constitution violations are blocking.

### Forbidden

- Force-push to `main`/`master` without explicit human approval.
- `--no-verify` unless explicitly requested for an emergency and documented.

---

## Documentation Standards

| Doc | Required when |
|-----|----------------|
| Spec | New user-facing capability |
| Plan | Non-trivial architecture |
| ADR | Significant irreversible/cross-cutting decision |
| README / quickstart | Setup path changes |
| Runbook | On-call operable system |
| Schema docs | DB relationships/indexes change |

Docs state facts and decisions — not motivational filler.

---

## Testing Standards

### Philosophy

Test behavior users and attackers care about. Prefer fewer high-value tests over broad brittle snapshots.

### Minimum Expectations

| Layer | Must cover |
|-------|------------|
| Unit | Domain rules (matching eligibility, trust gates, permissions) |
| Integration | API + DB critical flows |
| Contract | Public API shapes |
| E2E (smoke) | Auth, request/accept commute, report safety concern |
| Visual/a11y | Design system primitives + critical screens |

### Rules

- Safety and authz tests are mandatory for related changes.
- Flaky tests must be fixed or quarantined with owner — not ignored.
- Snapshots alone are not sufficient for trust logic.
- Test data must be synthetic; never production exports.

---

## Error Handling Standards

- Normalize errors at boundaries (API, UI).
- User-facing messages: plain language; no stack traces.
- Log detailed context server-side with correlation IDs.
- Distinguish: validation (4xx), auth (401/403), not found (404), conflict (409), rate limit (429), server (5xx).
- Retry only idempotent/safe operations with backoff.
- Safety-critical failures must fail closed.

---

## Maintainability Standards

- Prefer modular monolith until domain boundaries prove otherwise.
- Delete unused features; don’t dark-launch forever.
- Keep dependencies updated; pin versions intentionally.
- Every shared package has a clear owner and public API surface.
- Refactors require tests or demonstrated risk reduction.

---

## Future Expansion (Engineering)

- New services require proven scale/isolation need + ADR.
- New data stores require query patterns + ops plan.
- “Temporary” hacks expire in ≤ 30 days or become tracked debt with removal criteria.
