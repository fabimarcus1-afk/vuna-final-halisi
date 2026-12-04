# Halisi integration preparation

## What is ready

Three authenticated POST server functions in `src/lib/halisi.functions.ts` validate application-level preparation inputs for KYC, selfie enrollment/verification, and microcredit. Existing Cloud middleware verifies the session. No caller-supplied user ID is accepted; the future adapter must use the verified `context.userId` and an owner-scoped server-held Halisi identity mapping.

These are scaffolding, not implemented Halisi endpoints. All calls return `not_connected`. No KYC, financial input, or biometric data is persisted or transmitted to Halisi. No selfie bytes or URLs are accepted. No risk score, verified identity, loan approval, or successful submission is fabricated.

## Secure credential slots

Reserved runtime names (not populated, not placeholder secrets):

| Name | Purpose |
| --- | --- |
| `HALISI_BASE_URL` | Documented sandbox API origin; server configuration only |
| `HALISI_API_KEY` | Only if Halisi documents API-key authentication |
| `HALISI_CLIENT_ID` | Only if Halisi documents client-credentials authentication |
| `HALISI_CLIENT_SECRET` | Only if Halisi documents client-credentials authentication |

The authentication scheme is not assumed. Configure only the names required by the official contract. Prefer a custom connector after the API origin and authentication scheme are documented; its verified environment variable names replace the reserved names above. If plain project secrets are explicitly chosen, collect credentials using Lovable's secure secret form. Never put them in chat, `.env`, committed examples, browser storage, or `VITE_*` variables.

Values are read only inside server handlers, never returned or logged. Presence of credentials does not activate requests. Publish after configuring server secrets to deploy them to the published app.

## Required documentation before activation

- Sandbox origin, authentication, scopes, token lifetime and refresh rules.
- KYC required fields, country/document rules, enrollment endpoint and response identifiers.
- Selfie upload protocol, file limits, liveness challenge, enrollment vs verification, retention/deletion and consent requirements.
- Microcredit payload, currency/loan terms, risk assessment response semantics and lender decision boundaries.
- Ownership mapping, idempotency/retry rules, safe errors and any signed webhook requirements.

Implement the documented provider adapter only after these are known. Validate HTTPS origins and fixed provider paths server-side; never accept arbitrary request URLs from a browser. Do not automatically retry enrollment or credit submissions without documented idempotency. Sanitize errors so provider credentials and personal/biometric data cannot appear in logs or UI.

## React preview check

The reported null `useCallback` dispatcher did not reproduce on fresh browser loads. React and React DOM resolve to one aligned installed version; the template already deduplicates them. The prior dependency-optimization reload left the open preview with an old module graph. Reload the preview fully if that old tab remains blank; do not change hook code, remove Radix Slot, or add optimizer overrides for a stale tab.