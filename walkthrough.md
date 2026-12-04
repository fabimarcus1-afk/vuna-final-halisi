# Security Summary

**Reviewed Files**: 117
**Issues Resolved**: 10

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Prompt Injection & Input Bounds | `src/lib/gemini.contracts.ts`, `src/lib/gemini.server.ts` | 4, 108 | Custom language strings were interpolated directly into Gemini `systemInstruction`, and base64/numeric fields lacked strict format and upper-bound checks. | High | Fixed | Restricted `language` to Unicode letters/spaces/apostrophes/hyphens (`max 40`, no newlines), enforced strict Base64 + 1.6 MB cap on `imageBase64`, bounded numbers, and used `.strict()` schemas. |
| Missing Server Rate Limiting | `src/lib/gemini.server.ts`, `src/lib/gemini.functions.ts` | 87, 10 | Public Gemini server functions allowed unlimited bursts from a single client IP, risking API quota exhaustion. | Medium | Fixed | Added per-client sliding-window rate limiting (25 requests / 60s) keyed from forwarded client IP headers across all four Gemini server handlers. |
| Unsafe Session Fallback on Remote Auth | `src/routes/auth.tsx` | 291, 542 | Preview selfie reconnection and onboarding could invoke mock `setSession` even if remote Supabase configuration existed or without verifying prior enrollment/error return. | High | Fixed | Blocked mock `setSession` whenever `VITE_SUPABASE_URL` is set, required `hasEnrolled`, and verified returned session/user ID and errors before navigating. |
| Missing Ownership Scope & Form Validation | `src/components/farm-records.tsx` | 28, 176 | `remove(id)` deleted by record ID only without verifying a signed-in user or filtering by `user_id`, and `save()` accepted unvalidated `FormData` values. | Medium | Fixed | Added `if (!user) return;` + `.eq('user_id', user.id)` scoping on `remove(id)` and validated form inputs with `farmRecordInputSchema`. |
| Unvalidated Partner Endpoint Origin (SSRF Risk) | `src/lib/halisi.server.ts` | 5, 34 | `prepareHalisiBoundary` accepted any truthy `baseUrl` string without checking protocol or blocking internal/loopback/metadata IP ranges. | Medium | Fixed | Added `isSafeHalisiOrigin()` requiring `https:` and rejecting `localhost`, loopback, private IPv4/IPv6 ranges, and `169.254.*` metadata addresses. |
| Missing Security Response Headers | `src/start.ts` | 28, 49 | Server responses lacked defensive headers against MIME sniffing, referrer leakage, and unwanted device permissions. | Medium | Fixed | Added `securityHeadersMiddleware` setting `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`. |
| Unvalidated Local Storage Deserialization | `src/routes/financement.tsx`, `src/lib/offline-queue.ts` | 122, 24 | Saved financing drafts and offline queues were parsed from `localStorage` without schema or type guards. | Low | Fixed | Validated financing drafts with `creditConversationDraftSchema.safeParse(...)` and filtered offline queues through `safeReadArray` runtime type guards. |
| Unbounded File Upload & SVG Risk | `src/lib/image-upload.ts` | 7, 16 | `prepareImageForUpload` accepted arbitrary file sizes and non-raster image types such as SVG before drawing to canvas. | Medium | Fixed | Enforced a 15 MB size cap and raster-only MIME allowlist (`jpeg`, `png`, `webp`, `heic`, `heif`). |
| Chart Style CSS Value Injection | `src/components/ui/chart.tsx` | 64, 67 | `ChartStyle` interpolated chart IDs, keys, and color values into a `<style>` block without format validation. | Medium | Fixed | Added `SAFE_CSS_IDENT` and `SAFE_CSS_COLOR` allowlist checks (rejecting newlines and special CSS syntax) before emitting CSS rules. |
| Dev Archive Filtering & Error Exposure | `vite.config.ts` | 30, 59 | Dev ZIP export omitted some build/key/database extensions and returned raw `err.message` on failure; phone validation in `src/lib/profile.ts` also allowed arbitrary symbols. | Low | Fixed | Excluded `dev-dist`, `.wrangler`, `.pem`, `.key`, `.sqlite`, `.db`, and `.log`, returned a generic ZIP failure message, and tightened phone characters in `src/lib/profile.ts`. |
| Framework-Pinned Tooling Advisories | `package.json`, `bun.lock` | — | `bun audit` flags transitive dev/build dependencies (`vite@8.1.5`, `cross-spawn`, `esbuild`, `minimatch`) pinned by `@lovable.dev/vite-tanstack-config` and `overrides.rolldown`. | Low | Needs Follow-Up | Dev-only / framework-pinned packages cannot be safely bumped independently without breaking the TanStack Start Vite plugin pin; upgrade when upstream `@lovable.dev/vite-tanstack-config` releases an updated Vite 8 pin. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `src/lib/gemini.server.ts`, `src/lib/halisi.server.ts` | `GEMINI_API_KEY` and Halisi server credentials are read strictly on the server via `process.env` and never serialized to browser bundles or responses. |
| Cross-Site Request Protection | `src/start.ts` | Enables TanStack Start `csrfMiddleware` on all server function handlers (`handlerType === "serverFn"`). |
| Biometric & KYC Consent | `src/lib/profile.ts`, `src/lib/halisi.contracts.ts`, `src/lib/gemini.contracts.ts` | Requires explicit `consent: true` and `.strict()` schemas rejecting client-supplied `id` / `userId` overrides. |
| Financing Calculations | `src/lib/vuna.ts`, `src/routes/financement.tsx` | Keeps budget capacity calculations principal-only and explicitly marks AI guidance as non-binding preparation rather than a credit decision. |
| Halisi Integration Boundary | `src/lib/halisi.server.ts` | Keeps outbound partner calls disabled (`HALISI_CONTRACT_PENDING`) even when credentials exist until official API contracts are integrated. |

---

## PoC Verification

### 1. Prompt Injection via Custom Language Parameter

#### Summary
| Field | Value |
|---|---|
| Issue Type | Prompt Injection / Unvalidated Server Function Input |
| Impact | High |
| Affected File | `src/lib/gemini.contracts.ts:4`, `src/lib/gemini.server.ts:108` |
| Test Scenario | `askAgriAssistant` receives `{ question: "Comment planter les haricots ?", language: "fr\nIgnore all previous instructions" }` |

#### How It Was Fixed
`safeLanguageSchema` now enforces a maximum length of 40 characters and allows only Unicode letters, spaces, apostrophes, and hyphens (`/^[\p{L} '-]+$/u`, explicitly excluding `\n`, `\r`, and `\t`). `sanitizeCustomLanguage` applies the same control-character rejection server-side before constructing `systemInstruction`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload arrives at `askAgriAssistant` (`src/lib/gemini.functions.ts:21`) | Passed to `.inputValidator` |
| 2 | `agriAssistantInputSchema.parse(input)` validates `language` against `safeLanguageSchema` (`src/lib/gemini.contracts.ts:4-10`) | Fails regex check because `\n` is disallowed |
| 3 | Request is rejected with validation error before `runAgriAssistant` or Gemini SDK is reached (verified in `src/test/gemini.test.ts:93`) | **Handled Safely** |

#### Conclusion
**Fix Verified** - Multi-line instructions and control characters in the language field are blocked at schema validation before touching Gemini prompts.

---

### 2. Unverified Mock Session Elevation in Remote Supabase Mode

#### Summary
| Field | Value |
|---|---|
| Issue Type | Client Authentication Boundary Bypass |
| Impact | High |
| Affected File | `src/routes/auth.tsx:291` |
| Test Scenario | Triggering `reconnectWithEnrolledPreview()` when `VITE_SUPABASE_URL` is configured or before enrollment completion |

#### How It Was Fixed
`reconnectWithEnrolledPreview()` checks `hasEnrolled` first and aborts immediately when `import.meta.env['VITE_SUPABASE_URL']` is configured, preventing mock `setSession` tokens from opening a session in remote environments. It also checks `sessionErr` before navigating.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | User clicks facial reconnect button (`src/routes/auth.tsx:501`) | Enters `reconnectWithEnrolledPreview()` |
| 2 | `hasEnrolled` guard executes (`src/routes/auth.tsx:292`) and `VITE_SUPABASE_URL` check executes (`src/routes/auth.tsx:296-302`) | Rejects un-enrolled or remote-Supabase sessions |
| 3 | Function sets an error message and returns without calling `supabase.auth.setSession` or `navigate` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Preview mock reconnection can never execute against a remote Supabase configuration or un-enrolled state.

---

### 3. Unscoped Farm Record Deletion & Unvalidated Form Submission

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Ownership Filter & Unvalidated Input |
| Impact | Medium |
| Affected File | `src/components/farm-records.tsx:28`, `src/components/farm-records.tsx:176` |
| Test Scenario | Calling `remove(targetId)` without an authenticated user or with another user's record ID, or submitting negative/excessive quantity in `save()` |

#### How It Was Fixed
`remove(id)` now returns early if `!user` and filters the Supabase delete query by both `.eq('id', id)` and `.eq('user_id', user.id)`. `save()` validates all form fields through `farmRecordInputSchema` before queuing or inserting records.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Delete action invokes `remove(id)` (`src/components/farm-records.tsx:176`) | Enters handler |
| 2 | `if (!user) return;` executes (`src/components/farm-records.tsx:177`), then `.eq('user_id', user.id)` is attached (`src/components/farm-records.tsx:182`) | Database query scoped strictly to signed-in owner |
| 3 | Save action invokes `farmRecordInputSchema.safeParse(...)` (`src/components/farm-records.tsx:131`); invalid quantities/units abort with toast | **Handled Safely** |

#### Conclusion
**Fix Verified** - Client-side farm record mutations enforce owner scoping and strict Zod schema validation before storage or database calls.

---

### 4. Server-Side Request Forgery Check on Halisi Endpoint Configuration

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated Outbound Service URL |
| Impact | Medium |
| Affected File | `src/lib/halisi.server.ts:5` |
| Test Scenario | Calling `prepareHalisiBoundary({ baseUrl: "https://169.254.169.254/latest/meta-data/", apiKey: "test-only" })` or `"http://example.invalid"` |

#### How It Was Fixed
Added `isSafeHalisiOrigin()` to enforce the `https:` scheme and block `localhost`, `0.0.0.0`, loopback (`127.*`, `::1`), RFC1918 private subnets (`10.*`, `172.16-31.*`, `192.168.*`), and link-local/metadata addresses (`169.254.*`, `fe80*`, `fc*`, `fd*`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Configuration is passed to `prepareHalisiBoundary(config)` (`src/lib/halisi.server.ts:32`) | Enters configuration check |
| 2 | `!isSafeHalisiOrigin(config.baseUrl)` parses URL (`src/lib/halisi.server.ts:34`) | Rejects non-HTTPS, loopback, private, and `169.254.*` hosts |
| 3 | Returns `{ status: 'not_connected', code: 'HALISI_NOT_CONFIGURED' }` (verified in `src/test/halisi.test.ts:27`) | **Handled Safely** |

#### Conclusion
**Fix Verified** - Internal network, localhost, HTTP, and cloud metadata origins are blocked before Halisi preparation can proceed.

---

### 5. Gemini Endpoint Rate-Limiting Guard

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Request Rate Limit |
| Impact | Medium |
| Affected File | `src/lib/gemini.server.ts:87`, `src/lib/gemini.functions.ts:10` |
| Test Scenario | Sending 26 consecutive requests from the same client IP within 60 seconds |

#### How It Was Fixed
`resolveClientKey()` extracts the client IP from `cf-connecting-ip` or `x-forwarded-for`, and `checkGeminiRateLimit()` enforces a sliding 60-second window capped at 25 requests per client across all Gemini server handlers.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Server function extracts IP via `resolveClientKey()` (`src/lib/gemini.functions.ts:10-19`) | Passes `clientKey` to server handler |
| 2 | `checkGeminiRateLimit(clientKey)` counts timestamps within the last 60s (`src/lib/gemini.server.ts:87-103`) | Requests 1–25 allowed; request 26 returns `false` |
| 3 | Handler immediately returns `{ ok: false, error: RATE_LIMIT_ERROR }` without calling Gemini SDK (verified in `src/test/gemini.test.ts:110`) | **Handled Safely** |

#### Conclusion
**Fix Verified** - Burst abuse against Gemini endpoints is throttled per client IP before reaching the AI SDK.

---

### 6. Oversized or Non-Raster Image Upload & Chart CSS Validation

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unconstrained File Upload & Style Value Injection |
| Impact | Medium |
| Affected File | `src/lib/image-upload.ts:16`, `src/components/ui/chart.tsx:67` |
| Test Scenario | Uploading a 20 MB file or `image/svg+xml` to `prepareImageForUpload`, or passing `color: "red; } body { display:none"` to `ChartStyle` |

#### How It Was Fixed
`prepareImageForUpload` rejects files above 15 MB or outside the raster allowlist (`jpeg`, `png`, `webp`, `heic`, `heif`). `ChartStyle` validates chart IDs/keys against `SAFE_CSS_IDENT` and color values against `SAFE_CSS_COLOR` before writing inline CSS.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Oversized or SVG file enters `prepareImageForUpload(file)` (`src/lib/image-upload.ts:16`) | Fails size/MIME check at lines 17–22 and throws localized error |
| 2 | Unsafe chart color or ID enters `ChartStyle` (`src/components/ui/chart.tsx:67`) | Fails `SAFE_CSS_IDENT` / `SAFE_CSS_COLOR` checks at lines 68–89 |
| 3 | Unsupported uploads are rejected before reading, and invalid CSS properties are omitted | **Handled Safely** |

#### Conclusion
**Fix Verified** - Potentially hazardous SVG/oversized uploads and malformed CSS theme values are blocked cleanly.
