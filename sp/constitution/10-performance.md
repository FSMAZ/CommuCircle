# 10 — Performance Philosophy & Rules

## Philosophy

**Fast is a feature.**  
The application should feel instant. Speed communicates competence and safety.

Design for morning commute networks: imperfect phones, imperfect connectivity, imperfect attention.

---

## Performance Philosophy

1. Optimize the habitual path first (today’s commute actions).
2. Measure on representative devices/networks.
3. Prefer architectural simplicity that is fast over cleverness that is fragile.
4. Perceived performance equals real performance in user trust.

---

## Concrete Budgets

| Experience | Budget |
|------------|--------|
| Touch feedback | ≤ 100ms |
| Button → visible state change | ≤ 100ms |
| API p95 read (server) | < 100–200ms class (see backend) |
| First meaningful app screen (warm) | aim < 1.5s on mid-tier + 4G |
| Image decode layout shift | 0 CLS on primary flows |
| Cold start | Progressive; never blank without skeleton |

Budgets may be refined via ADR; they may not be ignored silently.

---

## Perceived Performance Rules

### DO

- Show skeletons that match layout.
- Use optimistic UI when rollback is safe.
- Prefetch the next habitual screen.
- Keep primary CTA interactive; load secondary content around it.
- Cache route/profile data with stale-while-revalidate patterns.
- Render text before heavy images.

### DON'T

- Don’t block the UI on analytics, logging, or non-critical remote config.
- Don’t wait for every panel to load before showing the main job.
- Don’t use decorative animation that delays content.
- Don’t show empty white screens.

---

## Frontend Performance Rules

- Code-split by route; keep safety exit code eager.
- Minimize third-party scripts; each vendor needs justification.
- Compress images; serve modern formats; set dimensions.
- Virtualize long lists.
- Avoid unnecessary re-renders in hot lists.
- Monitor bundle size in CI with a hard warning threshold.

---

## Backend Performance Rules

- Index for the query you ship.
- No N+1.
- Paginate everything that can grow.
- Cache derived read models carefully with invalidation plan.
- Protect peaks with rate limits + graceful degradation.
- Load test critical commute-hour flows before major launches.

---

## Degradation Strategy

When under stress:

1. Preserve auth, safety report, and cancel/leave actions.
2. Degrade discovery/search before degrading active trip coordination.
3. Show calm status — never silent failure.
4. Shed non-critical jobs first.

---

## Performance DO / DON'T

**DO**

- Treat performance regressions as bugs.
- Keep the daily path boringly fast.

**DON'T**

- Don’t trade trust checks for speed.
- Don’t micro-optimize irrelevant screens while the home path janks.
