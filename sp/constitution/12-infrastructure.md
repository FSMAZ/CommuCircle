# 12 — Infrastructure, Ops & Observability

## Mandate

Infrastructure should be boring, recoverable, and sized for commute peaks.  
Ops protects trust when software fails.

---

## Deployment Standards

- Immutable artifacts; no hand-editing prod.
- Environments: `dev` → `staging` → `prod` minimum.
- Staging mirrors prod config shape (scaled down).
- Migrations run via controlled pipeline.
- Rollback plan required for every production deploy.
- Feature flags for risky launches.
- Peak commute hours: avoid risky deploys without urgency.

### Release Rules

1. CI green (lint, typecheck, tests, security scans as configured).
2. Schema expand/contract respected.
3. Smoke tests post-deploy on critical paths.
4. Ownership clear on-call.

---

## Infrastructure Standards

- Infrastructure as Code for anything beyond a toy sandbox.
- Least-privilege IAM.
- Network segmentation for data stores.
- Secrets in a managed secret store; rotation policy exists.
- TLS certs auto-renewed.
- Multi-AZ (or equivalent) for production data plane when serving real users.

---

## Scalability Standards

- Scale horizontally for stateless API tiers.
- DB scale vertically first; replicas next; sharding last (ADR).
- Autoscale on CPU/RPS/latency — not vibes.
- Queue workers scale independently.
- Cache hot read paths with explicit TTLs.
- Design for morning/evening spikes (2–5× baseline typical for commute products).

### Capacity Mindset

Design for millions of accounts; optimize for tens/hundreds of thousands of **daily active habitual users** first. Don’t build planetary fantasy infra on day one.

---

## Logging Standards

| Field | Required |
|-------|----------|
| timestamp | yes |
| level | yes |
| message / event code | yes |
| request_id / correlation_id | yes |
| service | yes |
| actor id | when authenticated (pseudonymous ok) |

Structured JSON logs. Centralized aggregation. Retention aligned with privacy policy.

PII scrubbing at the logger boundary where possible.

---

## Monitoring Standards

### Golden Signals

- Latency (p50/p95/p99)
- Traffic
- Errors
- Saturation

### Product Alerts (examples)

- Spike in 5xx on match/request APIs
- Auth/OTP failure spike
- Safety report pipeline lag
- Queue depth growth
- DB connection saturation

Alerts MUST be actionable. Page humans for symptoms that need humans.

---

## Analytics Standards

Analytics answer: Are people forming trusted circles and completing calm commute coordination?

### Rules

- Event dictionary documented.
- Stable event names.
- No PII in properties.
- Consent-respecting collection.
- Product analytics ≠ invasive session replay of sensitive screens by default.
- Success metrics prefer trust outcomes over vanity DAU theater.

### Suggested Outcome Metrics (product)

- Successful repeat commute coordination rate
- Time-to-first trusted match (quality-weighted)
- Report rate and resolution time
- Retention of verified route sharers

---

## Error Handling in Ops

- Blameless postmortems for Sev-1/2.
- Customer-safe status communication when user-facing.
- Safety/privacy incidents escalate via documented playbooks.

---

## Maintainability of Infra

- Prefer managed services when they reduce operational risk.
- Document runbooks next to alerts.
- Dependency and base image updates scheduled.
- Cost reviews quarterly — cost control must not gut security backups.

---

## Infrastructure DO / DON'T

**DO**

- Practice restores from backup.
- Keep staging trustworthy.
- Instrument before you scale ads/growth.

**DON'T**

- Don’t SSH-mutate production as standard operating procedure.
- Don’t store prod dumps on laptops.
- Don’t ignore flappy alerts — fix or remove.
