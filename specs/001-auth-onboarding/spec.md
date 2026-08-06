# Feature Specification: Epic 01 — Authentication & Onboarding

**Feature Branch**: `001-auth-onboarding`  
**Created**: 2026-08-03  
**Status**: Draft  
**Epic**: 01 — Authentication & Onboarding  
**Input**: User description: "We are starting development of CommuCircle. Create the COMPLETE Product Specification for Epic 01 Authentication & Onboarding. Constitution is source of truth. Include auth (sign up, login, logout, forgot password, email/phone verification, sessions, trusted device, remember me, JWT/refresh behaviour, password & OTP rules) and full product sections. Experience must feel extremely simple. Do not implement."

---

## Goals

### Product Goals

1. Let a new person create a CommuCircle account with the **minimum cognitive load** needed for a trusted commute community.
2. Establish **verifiable identity foundations** (email + phone) that later trust features can rely on.
3. Make returning to the app feel **instant and calm** — habitual login, not a security exam every morning.
4. Separate **“signed in”** from **“verified enough for community discovery”** without shaming the user.
5. Protect accounts with clear session, device, and recovery rules that users can understand.

### Experience Goals

- One job per screen.
- Every sensitive ask explains *why* in one short sentence.
- Primary path completable one-handed on a phone.
- Never overwhelm: no multi-option auth walls, no simultaneous field storms, no marketing noise.

### Non-Goals (Out of Scope for Epic 01)

- Route creation, matching, circles, messaging, payments
- Social login (Google/Apple/etc.)
- Government ID / biometric KYC
- Admin / support console tooling (beyond what users experience)
- Full profile editing beyond onboarding essentials
- Multi-language localization packs (copy defined in English; structure must allow later i18n)

---

## Assumptions

Challenged and locked for this Epic unless amended via `/sp.clarify`:

| # | Assumption | Rationale |
|---|------------|-----------|
| A1 | Email + password create the account; phone is collected and verified as a required trust step before community features | Matches requested auth surface + Constitution trust gates |
| A2 | User may finish signup and sit in a **limited signed-in** state until email and phone are verified | Reduces abandonment vs forcing everything on screen 1 |
| A3 | Display name is the only profile field required in onboarding | Avoids questionnaire fatigue; photo/route come later |
| A4 | One active account per email; one active account per phone number | Prevents trivial multi-identity abuse |
| A5 | “Remember Me” extends refresh-session lifetime on a device; “Trusted Device” is an explicit device trust after verification signal | Keeps two concepts distinct and user-understandable |
| A6 | Access credentials follow a **short-lived access token (JWT strategy) + rotating refresh token** model | Explicitly requested; defined here as product behaviour, not stack choice |
| A7 | OTP is the verification factor for email link-or-code and phone SMS/WhatsApp-channel delivery (channel is an ops choice later; product requires deliverable phone OTP) | Phone verification is non-negotiable for trust |
| A8 | Onboarding success = account created + email verified + phone verified + display name set + required consents accepted | Clear epic boundary before commute features |

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Create Account Simply (Priority: P1)

A new person opens CommuCircle, understands what it is in one calm screen, creates an account with email and password, sets a display name, and knows the next verification step without feeling overwhelmed.

**Why this priority**: Without account creation, no other product value exists.

**Independent Test**: A new user can register and reach a clear “verify your email” state using only the signup path.

**Acceptance Scenarios**:

1. **Given** a person has never used CommuCircle, **When** they open the app, **Then** they see a single calm entry with primary actions: Create account / Sign in — no competing promos.
2. **Given** they choose Create account, **When** they complete email, password, and display name one step at a time, **Then** the account is created and they are signed in to a limited state.
3. **Given** they submit invalid fields, **When** validation fails, **Then** they see plain-language inline errors and their valid input is preserved.
4. **Given** the email is already registered, **When** they try to sign up, **Then** they see a non-enumerating guidance path toward Sign in / Forgot password without confirming whether other data exists.

---

### User Story 2 — Verify Email (Priority: P1)

A newly signed-up user verifies email ownership so the account can receive security messages and prove a durable contact channel.

**Why this priority**: Email is the recovery and notice channel; unverified email blocks trust progression.

**Independent Test**: From limited signed-in state, user completes email verification and sees confirmed status.

**Acceptance Scenarios**:

1. **Given** an unverified email account, **When** the user requests verification, **Then** the system sends a one-time verification code (and/or single-use verification link behaviour equivalent) and shows where to enter it.
2. **Given** a valid code before expiry, **When** the user submits it, **Then** email is marked verified and the next step (phone) is obvious.
3. **Given** an expired or wrong code, **When** the user submits it, **Then** they can retry or resend under rate limits without losing account access.
4. **Given** the user leaves and returns later while signed in, **When** email is still unverified, **Then** they land on a calm reminder with one primary action — not a dead end.

---

### User Story 3 — Verify Phone (Priority: P1)

A user adds and verifies a phone number so CommuCircle can treat them as reachable for trust and safety-related contact.

**Why this priority**: Constitution requires explainable trust foundations; phone is the high-assurance human channel for this product category.

**Independent Test**: User binds a unique phone via OTP and reaches “verification complete” for onboarding.

**Acceptance Scenarios**:

1. **Given** email is verified, **When** the user enters a phone number, **Then** they see a one-sentence reason why phone is needed for trusted commuting.
2. **Given** a valid new phone number, **When** they request OTP, **Then** they receive a code and can enter it on a focused screen.
3. **Given** a correct OTP, **When** submitted, **Then** phone is verified and onboarding can complete.
4. **Given** the phone is already tied to another active account, **When** they try to verify it, **Then** the action fails with a clear, non-blaming message and a path to support/sign-in help.

---

### User Story 4 — Sign In Habitually (Priority: P1)

A returning member signs in quickly with email and password, optionally using Remember Me, and lands in the correct post-auth state for their verification level.

**Why this priority**: Daily commute product; login friction destroys retention.

**Independent Test**: Existing verified user signs in and reaches the authenticated home/entry for their state in under the success-criteria time.

**Acceptance Scenarios**:

1. **Given** valid credentials, **When** the user signs in, **Then** they receive an authenticated session and see the appropriate next screen for their verification completeness.
2. **Given** invalid credentials, **When** they attempt sign-in, **Then** they see a generic failure (no account enumeration) and a Forgot password path.
3. **Given** Remember Me is selected on a personal device, **When** they return after access-token expiry but within refresh lifetime, **Then** they stay signed in without re-entering the password.
4. **Given** Remember Me is not selected, **When** the shorter session ends, **Then** they must sign in again.

---

### User Story 5 — Sign Out Cleanly (Priority: P2)

A user signs out on the current device and understands their session is ended there.

**Why this priority**: Control and shared-device safety.

**Independent Test**: After logout, protected areas require sign-in again on that device.

**Acceptance Scenarios**:

1. **Given** an authenticated user, **When** they choose Sign out, **Then** the local session ends and refresh credentials for that session are revoked.
2. **Given** they had Remember Me enabled, **When** they sign out, **Then** Remember Me does not keep them signed in on that device.
3. **Given** they return after sign-out, **When** they open the app, **Then** they see the calm Signed-out entry (Create account / Sign in).

---

### User Story 6 — Forgot Password / Reset (Priority: P2)

A user who cannot sign in recovers access via email without contacting support.

**Why this priority**: Recovery prevents permanent lockout and support load.

**Independent Test**: User resets password through email proof and signs in with the new password.

**Acceptance Scenarios**:

1. **Given** a registered email, **When** they start Forgot password, **Then** they receive a time-limited reset credential (code or single-use link behaviour) if the account exists — UI messaging remains non-enumerating.
2. **Given** a valid reset credential, **When** they set a new password meeting rules, **Then** previous password no longer works and active sessions are revoked (or marked to re-auth).
3. **Given** an invalid/expired reset credential, **When** they try to use it, **Then** they can request a new one under rate limits.

---

### User Story 7 — Session Continuity with Access + Refresh Tokens (Priority: P2)

A signed-in user’s session remains usable through short-lived access credentials and refresh behaviour without surprising logouts during a normal commute window — while remaining revocable.

**Why this priority**: “Feels instant” + security balance; explicitly required for this epic.

**Independent Test**: Simulate access expiry; with valid refresh, user continues; with revoked/expired refresh, user must sign in.

**Acceptance Scenarios**:

1. **Given** a valid session, **When** the short-lived access credential expires, **Then** the app silently refreshes using the refresh credential if still valid and not revoked.
2. **Given** a refresh credential is reused after rotation (replay), **When** detected, **Then** the session family is revoked and the user must sign in again.
3. **Given** the user signed out or reset password, **When** an old refresh credential is presented, **Then** it is rejected.

---

### User Story 8 — Trusted Device Management (Priority: P3)

A user can mark the current device as trusted after successful authentication (and relevant verification), see trusted devices, and revoke a device they no longer use.

**Why this priority**: Strengthens account safety for a trust product without adding signup friction to P1 path.

**Independent Test**: User trusts current device, sees it listed, revokes it, and that device requires fresh sign-in.

**Acceptance Scenarios**:

1. **Given** a freshly authenticated user on a new device, **When** they opt in to Trust this device, **Then** the device appears in their trusted device list with a human-readable label and last-used time.
2. **Given** a trusted device list, **When** they revoke a device, **Then** sessions on that device end and it disappears from the trusted set.
3. **Given** a non-trusted device, **When** risk signals warrant (new device + sensitive action), **Then** the product may require re-auth or OTP without blocking ordinary view-only limited states unfairly — rules in Security Requirements.

---

### User Story 9 — Finish Onboarding Consent & Readiness (Priority: P2)

After verifications, the user accepts required privacy/terms acknowledgements, understands they are ready for the next epic (routes/community), and is not dumped into an empty confusing shell.

**Why this priority**: Legal/trust clarity and a dignified handoff.

**Independent Test**: Verified user completes consent and reaches a clear “You’re ready” / next-step empty state defined for Epic 01.

**Acceptance Scenarios**:

1. **Given** email and phone are verified and display name is set, **When** the user accepts required terms/privacy acknowledgements, **Then** onboarding is marked complete.
2. **Given** onboarding is complete but commute features are not yet available in this epic, **When** they land on the post-onboarding home, **Then** they see a calm empty/ready state explaining what comes next — not an error.

---

### Edge Cases

- User force-closes app mid-signup → can resume without duplicate accounts for same email.
- User verifies email on Device A, continues phone on Device B while signed in on both → state converges; verifications are account-level.
- OTP arrives late after user requested resend → only the latest valid OTP works; older codes invalid.
- User changes phone before verifying → previous pending OTP invalidated.
- User requests many OTPs → rate limited with calm wait messaging and no channel for abuse spam.
- Clock skew / timezone → expiry presented in relative terms (“Code expires in 10 minutes”).
- User signs up with email typo, cannot get code → path to change email while unverified (limited attempts).
- Shared family tablet → Sign out + no Remember Me defaults protect the next person.
- Password paste from manager → allowed; no blocking of paste.
- Network loss during verify submit → input preserved; retry without restarting onboarding.
- Account exists, email verified, phone not → every cold start routes to phone step, not full signup.
- Refresh token stolen and replayed → session family revoked; user notified on next sign-in if notification channel exists.
- User tries to use reset credential after already resetting → rejected.
- International phone formats → accept and normalize; show country code clearly on mobile.
- Very slow SMS → show progress + “resend available in Xs” without blaming the user.

---

## Requirements *(mandatory)*

### Functional Requirements

#### Account & Sign Up

- **FR-001**: System MUST allow a person to create an account with email, password, and display name.
- **FR-002**: System MUST require explicit acceptance of required Terms and Privacy acknowledgements before onboarding completion (may be at end of verification path).
- **FR-003**: System MUST create the account only when signup validation rules pass.
- **FR-004**: System MUST place new accounts into a **Limited** access state until email and phone are verified.
- **FR-005**: System MUST prevent a second active account from using an email already registered.
- **FR-006**: System MUST explain, in one short sentence per step, why email and why phone are requested.

#### Login / Logout

- **FR-007**: System MUST allow sign-in with email + password.
- **FR-008**: System MUST support **Remember Me** as an explicit user choice at sign-in that extends the refresh-session lifetime on that device.
- **FR-009**: System MUST allow the user to Sign out of the current device session, revoking that session’s refresh credential(s).
- **FR-010**: System MUST route post-login destination by account state: Limited (verification pending) vs Onboarding-complete readiness.

#### Email Verification

- **FR-011**: System MUST support email verification via time-limited one-time code (OTP) and MAY equivalently support a single-use verification link that achieves the same state change.
- **FR-012**: System MUST allow resending email verification under rate limits.
- **FR-013**: System MUST mark email verified only after successful proof.
- **FR-014**: While email is unverified, System MUST allow the user to correct the email address (with limits) before it is verified.

#### Phone Verification

- **FR-015**: System MUST collect a phone number in international format with visible country code.
- **FR-016**: System MUST verify phone ownership via OTP delivered to that number.
- **FR-017**: System MUST enforce one active account per phone number.
- **FR-018**: System MUST allow OTP resend under rate limits and invalidate prior unused codes on resend.
- **FR-019**: Phone verification MUST be required before onboarding completion / community readiness.

#### Forgot Password

- **FR-020**: System MUST provide Forgot password from the sign-in screen.
- **FR-021**: System MUST issue a time-limited reset proof to the account email when appropriate, with non-enumerating UI copy.
- **FR-022**: System MUST allow setting a new password that meets Password Rules after valid reset proof.
- **FR-023**: On successful password reset, System MUST revoke existing sessions (all devices) and require fresh sign-in.

#### Session Management (JWT Strategy + Refresh Behaviour)

- **FR-024**: System MUST authenticate API/app access using a **short-lived access token** following a **JWT strategy** (self-contained access credential with expiry and subject claims appropriate for authorization).
- **FR-025**: System MUST issue a **refresh token** (or refresh credential) to renew access tokens without re-entering the password while the refresh credential remains valid.
- **FR-026**: Access token lifetime MUST be short (product default: **15 minutes**).
- **FR-027**: Refresh token lifetime MUST be:
  - **30 days** when Remember Me is enabled on that session/device, or
  - **24 hours** when Remember Me is not enabled.
- **FR-028**: Refresh tokens MUST be **rotated** on each successful refresh; previous token becomes invalid.
- **FR-029**: Detected refresh-token **reuse/replay** MUST revoke the entire session family for that device/session chain.
- **FR-030**: Sign out MUST revoke the current session’s refresh credential immediately.
- **FR-031**: Users MUST be able to end “all sessions” as a security action from account/device settings (at minimum via revoking all trusted devices / sessions list).
- **FR-032**: Access and refresh credentials MUST never appear in analytics events or user-visible logs.

#### Trusted Device

- **FR-033**: System MUST allow a user to mark the current device as **Trusted** after successful authentication.
- **FR-034**: System MUST list trusted devices with label, approximate last active time, and revoke action.
- **FR-035**: Revoking a trusted device MUST terminate sessions bound to that device.
- **FR-036**: Trusting a device MUST be opt-in — never silently forced.

#### Onboarding Completion

- **FR-037**: System MUST track onboarding progress states: `Started` → `EmailVerified` → `PhoneVerified` → `Completed`.
- **FR-038**: System MUST persist progress so users can resume on the next incomplete step only.
- **FR-039**: System MUST show a single primary CTA for the next incomplete step whenever the user is in Limited state.
- **FR-040**: On `Completed`, System MUST present the Epic 01 ready/empty handoff state (no fake community data).

#### Security Event Visibility (User-facing)

- **FR-041**: System MUST notify the user (email at minimum) on: password change, password reset, new trusted device addition — with calm, specific copy.
- **FR-042**: Auth failure messaging MUST avoid confirming whether an email exists whenever practical.

---

### Password Rules *(Validation)*

- **PR-001**: Minimum length **8** characters.
- **PR-002**: MUST include at least one letter and one number.
- **PR-003**: MUST NOT be identical to the account email local-part.
- **PR-004**: MUST NOT be allowed if present on a common breached-password blocklist check when that check is available; if unavailable, do not block signup solely for offline failure — fail open on the checker’s outage, not on password policy.
- **PR-005**: Password fields MUST support show/hide toggle.
- **PR-006**: Password confirmation required on signup and reset.
- **PR-007**: Passwords MUST never be displayed in plain text in emails, notifications, or support surfaces.
- **PR-008**: New password on reset MUST NOT equal the old password.

---

### OTP Rules *(Validation)*

- **OTP-001**: OTP length **6** digits.
- **OTP-002**: OTP lifetime **10 minutes**.
- **OTP-003**: Max **5** verification attempts per OTP issuance; then require a new OTP.
- **OTP-004**: Resend cooldown **30 seconds**; max **5** resends per rolling **30 minutes** per destination (email or phone).
- **OTP-005**: On resend, prior OTP for that purpose becomes invalid.
- **OTP-006**: OTPs MUST be single-purpose (email verify vs phone verify vs password reset are distinct).
- **OTP-007**: OTPs MUST NOT be logged in full; at most masked diagnostics on server.
- **OTP-008**: UI MUST support paste of full code in one action.
- **OTP-009**: After successful verification, OTP cannot be reused.

---

### Field Validation Rules

| Field | Rules |
|-------|--------|
| Email | Valid email format; trim spaces; case-insensitive uniqueness |
| Display name | 2–40 characters; trimmed; no leading/trailing spaces stored; allow letters/numbers/spaces/basic punctuation; block empty/emoji-only |
| Phone | Required country code + national number; store normalized international form; reject obviously incomplete numbers |
| Password | See Password Rules |
| OTP | 6 digits; numeric only |

---

### Key Entities

- **Account**: Identity root; email; password credential; verification flags; onboarding state; created/updated times.
- **Profile (minimal)**: Display name tied to Account for onboarding.
- **Contact Channel**: Email and Phone as verifiable channels with verified/unverified status.
- **Session**: Authenticated session bound to account + device; includes access credential expiry and refresh credential chain.
- **Refresh Token Family**: Rotation chain for a session; revoked as a unit on replay or logout/reset.
- **Trusted Device**: User-labelled device record with trust status and last active time.
- **Verification Challenge**: OTP/link challenge for a purpose, destination, expiry, attempt count.
- **Security Notification**: User-visible alert record/email for security events.
- **Consent Acknowledgement**: Terms/Privacy acceptance timestamp and version reference.

---

## User Flow

### Happy Path — New Member

1. Welcome (what CommuCircle is — one sentence + Create account / Sign in)
2. Create account — Email
3. Create account — Password (+ confirm) with live, gentle rule hints
4. Display name
5. Account created → signed in (Limited)
6. Verify email — enter OTP / confirm link
7. Add phone — with “why” line
8. Verify phone — enter OTP
9. Accept Terms / Privacy (if not accepted earlier)
10. Onboarding complete → Ready/empty handoff

### Happy Path — Returning Member

1. Welcome → Sign in
2. Email + password (+ optional Remember Me)
3. If incomplete verification → resume next step only
4. If complete → Ready/home handoff for this epic

### Forgot Password Path

1. Sign in → Forgot password
2. Enter email → calm confirmation screen (same whether or not found)
3. Enter reset proof → New password
4. Success → Sign in with new password

### Trusted Device Path (optional, post-auth)

1. After sign-in, offer “Trust this device?” (skippable)
2. Settings → Trusted devices → revoke

---

## Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| NFR-001 | Mobile-first; all auth/onboarding flows usable one-handed on a 375px-wide phone viewport |
| NFR-002 | Each onboarding step shows **one primary action**; secondary actions de-emphasized |
| NFR-003 | Touch targets for primary controls ≥ 48×48 px |
| NFR-004 | Perceived feedback to tap ≤ 100ms (state change/pressed) |
| NFR-005 | Auth screens MUST meet WCAG 2.2 AA for text contrast, labels, focus, and errors |
| NFR-006 | Copy language: calm, adult, specific; no growth-hacker urgency |
| NFR-007 | Works on degraded networks: preserve input; allow retry; no silent failure |
| NFR-008 | No dark patterns: no pre-checked marketing opt-ins; Trust device is opt-in |
| NFR-009 | Design System tokens/components only (Constitution); no one-off auth chrome |
| NFR-010 | Security events auditable for operations without exposing secrets in client |
| NFR-011 | Concurrent morning peak: sign-in and OTP verify remain available under load (degrade non-critical elsewhere first) |
| NFR-012 | Session refresh MUST NOT visibly flicker the user back to Welcome during success path |

---

## Security Requirements

- **SEC-001**: All auth traffic MUST be protected in transit (TLS).
- **SEC-002**: Passwords MUST be stored only as modern one-way hashes (product requirement: never reversible storage).
- **SEC-003**: Default deny for protected resources without valid access credential.
- **SEC-004**: Rate-limit: sign-in attempts, signup, OTP issue/verify, password reset — per account and per device/IP as appropriate.
- **SEC-005**: Generic errors for sign-in and password-reset request to reduce account enumeration.
- **SEC-006**: Refresh token replay MUST revoke session family.
- **SEC-007**: Password reset and email change MUST NOT bypass safety holds later attached to the account (forward-compatible rule).
- **SEC-008**: OTP and tokens MUST NOT appear in analytics properties.
- **SEC-009**: “Remember Me” MUST NOT mean infinite session; lifetimes in FR-027 still apply.
- **SEC-010**: Trusted device is not a substitute for password on first auth of a day when refresh expired — it is a device trust record + UX facilitator, not an auth bypass.
- **SEC-011**: Logout and password reset revoke refresh credentials as specified.
- **SEC-012**: Impersonation risk: phone uniqueness + verification required before community readiness.
- **SEC-013**: CSRF/session fixation protections MUST apply for any cookie-based web session presentation of tokens.
- **SEC-014**: Access JWTs MUST include expiry and subject; MUST be validated server-side for protected actions.
- **SEC-015**: Clients MUST store credentials using platform-secure storage patterns appropriate to the client type (product rule: no plaintext token dumps in world-readable files).

---

## Privacy Requirements

- Collect only: email, phone, display name, password credential, device trust metadata, consent timestamps.
- Explain why for email and phone at point of collection.
- Do not require contacts upload, precise home address, or photo in Epic 01.
- Security emails are transactional; marketing opt-in is out of scope and MUST NOT be bundled as required.

---

## Accessibility Requirements

- **A11y-001**: Every field has a visible label (not placeholder-only).
- **A11y-002**: Errors announced and associated with fields; focus moves to first error on submit failure.
- **A11y-003**: OTP entry accessible via single field or multiple digits with proper announcements — paste supported.
- **A11y-004**: Show/hide password control has an accessible name.
- **A11y-005**: Focus order matches visual order; modal/sheet focus trap if used.
- **A11y-006**: Honor reduced motion for transitions between steps.
- **A11y-007**: Color is not the only error indicator.
- **A11y-008**: WCAG 2.2 AA minimum on all Epic 01 screens.

---

## Mobile First Behaviour

- Design and acceptance on phone first; tablet/desktop are adaptations of the same steps (never a desktop-only denser form).
- Use bottom-reachable primary CTAs (sticky footer pattern allowed on multi-step forms).
- Prefer full-screen steps over stacked modals; use bottom sheets only for short help/why copy if needed.
- Country code selector must be thumb-friendly.
- Keyboards: email type for email; numeric OTP pad for codes; phone pad for phone numbers.
- Back navigates to previous onboarding step without destroying completed verifications.
- No hover-only actions.

---

## Empty States

| State | Title intent | Body intent | Primary action |
|-------|--------------|-------------|----------------|
| Signed out welcome | Product name + one-line promise | Trust/community commute — not marketplace hype | Create account |
| Awaiting email verification | Verify your email | Why: account recovery & notices | Enter code / Open email help |
| Awaiting phone verification | Add your phone | Why: trusted community reachability | Continue |
| Onboarding complete (no routes yet) | You’re ready | Next: set your daily route (future) | Done / Continue (disabled or linked when next epic exists) |
| Trusted devices empty | No trusted devices yet | Trust a device you use daily | Trust this device |
| Reset email sent | Check your email | Same calm message whether account existed or not | Back to sign in |

---

## Loading States

- Button actions (Create account, Sign in, Send code, Verify): local button loading; keep width stable; disable double-submit.
- Step transitions: no full-screen blocking spinner unless initial app bootstrap.
- OTP send: short inline progress + “This can take a moment”.
- Session refresh: silent; if refresh fails, calm redirect to Sign in with reason “Session expired”.
- Skeletons only if a settings list (trusted devices) is fetching — match list geometry.

---

## Error States

| Error | User message intent | Recovery |
|-------|---------------------|----------|
| Validation | Field-specific plain language | Fix field |
| Wrong credentials | “Email or password is incorrect” | Retry / Forgot password |
| Network | “Connection issue — try again” | Retry; input preserved |
| OTP wrong | “That code doesn’t match” | Retry until attempts exhausted |
| OTP expired | “Code expired” | Resend |
| Rate limited | “Wait Xs before trying again” | Wait |
| Phone in use | “This phone is linked to another account” | Change number / Sign in help |
| Session revoked | “Please sign in again” | Sign in |
| Server failure | “Something went wrong on our side” | Retry |

Never blame the user. Never show stack traces.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 90% of test participants complete Create account → email verify → phone verify → onboarding complete in **≤ 5 minutes** under normal OTP delivery conditions.
- **SC-002**: 95% of returning verified users complete Sign in to an authenticated ready state in **≤ 30 seconds** (excluding typing struggles measured separately).
- **SC-003**: Fewer than **5%** of moderated usability sessions report feeling “overwhelmed” by the signup path (post-task survey).
- **SC-004**: 100% of password reset completions revoke prior sessions (verified in acceptance testing).
- **SC-005**: 100% of refresh-token replay tests result in session family revocation.
- **SC-006**: 0 critical accessibility defects on P1 flows in AA audit before epic release.
- **SC-007**: Account enumeration: password-reset request UI does not change wording based on email existence.
- **SC-008**: Double-submit of Create account / Verify does not create duplicate accounts or duplicate verified channels.

---

## Acceptance Criteria *(Epic Release)*

1. All P1 user stories pass their Independent Tests and Acceptance Scenarios.
2. Password Rules and OTP Rules enforced on all relevant paths.
3. JWT access + refresh rotation/replay behaviour verified.
4. Remember Me lifetimes match FR-027.
5. Trusted device list + revoke works end-to-end.
6. Limited vs Completed gating works: unverified users cannot be treated as community-ready.
7. Empty/loading/error states match this spec’s intent on mobile.
8. Constitution Alignment section satisfied; Design System / calm UX review signed off.
9. Security Requirements SEC-001–SEC-015 checked in plan/test evidence before release.
10. No scope leakage into matching/routes/messaging.

---

## Constitution Alignment *(mandatory)*

- **Trust impact**: Email + phone verification create explainable identity foundations; sessions/devices protect accounts; limited vs verified gating prevents unverified discovery later.
- **Identity guard**: This epic only authenticates humans into CommuCircle — it does **not** create ride-hailing, gig ranking, social feed, or dating mechanics.
- **Mobile-first UX**: One-step-at-a-time onboarding; sticky primary CTAs; thumb-friendly OTP/phone entry; desktop is adaptation only.
- **Privacy**: Collects email, phone, display name, consents, device trust metadata only; each sensitive ask explains why; no contacts scraping; no precise home address in this epic.
- **Safety**: Not a peer-interaction epic yet; still provides account security notifications and session revoke to reduce takeover risk before community features land.
- **Never-become check**: Compliant with `sp/constitution/13-non-negotiable-rules.md` — no dark patterns, no attention harvesting, no marketplace onboarding.

---

## Dependencies & Follow-ons

- **Depends on**: CommuCircle Constitution v1.0.0 (binding).
- **Enables**: Future epics for routes, circles, matching (must respect verification gates defined here).
- **Handoff UI**: Post-onboarding empty/ready state is intentionally incomplete for commute value — by design for Epic 01.
