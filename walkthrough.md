# Security Summary

**Reviewed Files**: 45
**Issues Resolved**: 14 fixed in code (5 follow-ups noted for live deployment)

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Hardcoded Session Secret | `src/lib/auth.ts` | 6 | A predictable fallback string was hardcoded for signing login cookies whenever `JWT_SECRET` was missing. | Critical | Fixed | Replaced the literal fallback with a per-process random 32-byte signing key cached on `globalThis`, and left `JWT_SECRET=` blank in `.env.example` so a dedicated secret can be configured in production. |
| Admission Letter Access Control & Path Safety | `src/app/api/letters/download/[...serial]/route.ts` | 14 | Anyone who guessed a sequential admission serial number could download another student's letter PDF (containing email, phone, and KCSE index), and `serial` was only replacing `/` instead of blocking `..` or `\`. | High | Fixed | Required a signed-in applicant owner or staff role (`401`/`403`), rejected invalid serial characters (`..`, `\`, non-alphanumeric), confined resolved paths inside `public/letters`, and added `X-Content-Type-Options: nosniff` and `Cache-Control: private, no-store`. |
| Cross-Origin Request Check Bypass | `src/lib/security.ts` | 246 | Host matching used substring `.includes()` and blindly trusted any `*.run.app`, `*.google.com`, or `*.ai.studio` origin, allowing lookalike or unrelated origins to pass. | High | Fixed | Switched to exact normalized host equality against `X-Forwarded-Host` and `Host`, restricted protocols to `http:`/`https:`, removed broad wildcard domains, and limited `localhost`/`127.0.0.1` allowances to non-production mode. |
| Receipt Download Path Safety & Role Check | `src/app/api/payments/receipt/[id]/route.ts` | 29 | Receipt file reads lacked directory confinement and granted access to any role other than `applicant`. | High | Fixed | Enforced an explicit staff role allowlist alongside ownership, confined resolved file paths inside `public/receipts`, sanitized download filenames, and added `nosniff` and `private, no-store` headers. |
| Document & Bank Slip Upload Validation | `src/app/api/applications/[id]/documents/route.ts`, `src/app/api/payments/manual/route.ts` | 74, 93 | Uploads trusted the file extension and browser-supplied MIME type without checking file signatures, lacked strict path confinement on write and delete, and could store attacker-controlled MIME types in fallback `data:` URLs. | High | Fixed | Added magic-byte signature verification for PDF, JPEG, and PNG files, mapped extensions to fixed safe MIME types, sanitized IDs and filenames, and confined writes and deletions strictly inside `public/uploads`. |
| Simulated M-Pesa Payment Mode in Production | `src/app/api/payments/stk/route.ts`, `src/app/api/payments/stk/status/route.ts` | 75, 50 | Missing Daraja credentials fell back to simulated mock payments even when `MPESA_ENV=production`, and request payloads containing the encoded gateway password were logged to stdout. | High | Fixed | Blocked mock STK initiation/verification and sandbox default passkeys when `MPESA_ENV=production` (returning `503`), removed credential payloads from server logs, and switched receipt/mock IDs to `crypto.randomBytes`. |
| HTML Injection in Word Clearance Export | `src/app/(marketing)/clearance/page.tsx` | 82 | Student form values were interpolated directly into the HTML template downloaded as a `.doc` file. | Medium | Fixed | Added an `escapeHtml()` helper and escaped all dynamic values embedded into the downloadable Word document. |
| Post-Login Open Redirect | `src/app/(auth)/login/page.tsx` | 44 | The `redirect` query parameter was passed straight to `router.push()`, allowing external redirects such as `https://example.com` or `//example.com`. | Medium | Fixed | Allowed only internal relative paths starting with a single `/` and containing no backslashes. |
| Cross-Site Logout via GET | `src/app/api/auth/logout/route.ts` | 25 | Logout exposed a `GET` endpoint, letting third-party pages silently sign users out via an image or link tag. | Medium | Fixed | Removed the `GET` handler so logout only accepts CSRF-protected `POST` requests. |
| Profile Input Sanitization & Password Policy | `src/app/api/auth/profile/route.ts`, `src/app/(auth)/register/page.tsx` | 69, 26 | Profile fields were saved raw without sanitization or length limits, password updates accepted 6-character passwords, and the registration form hint did not match the server's 8-character policy. | Medium | Fixed | Sanitized and bounded profile fields, enforced `validatePasswordStrength()` on password updates, used `crypto.randomBytes(16)` for MFA secrets, and aligned client-side registration checks to 8+ characters with letters and numbers. |
| Missing Rate Limits & Payload Bounds | `src/app/api/gemini/advisor/route.ts`, `src/app/api/notifications/resend/route.ts`, `src/app/api/applications/admin/route.ts`, `src/app/api/applications/bulk-decision/route.ts`, `src/app/api/applications/[id]/decision/route.ts`, `src/app/api/applications/[id]/route.ts`, `src/app/api/tickets/route.ts`, `src/app/api/tickets/[id]/route.ts`, `src/app/api/tickets/[id]/resolve/route.ts` | various | Several routes lacked rate limits, pagination clamping, batch caps, explicit staff role allowlists, or input sanitization/length limits. | Medium | Fixed | Added per-IP rate limiting to the AI advisor, notification resends, and ticket replies; clamped admin pagination (`limit` 1–100); capped bulk decisions to 50 applications; sanitized draft, ticket, and review notes fields; and enforced explicit staff role allowlists on ticket routes. |
| Security Response Headers | `next.config.ts` | 3 | `script-src` included a broad `https:` wildcard, `Strict-Transport-Security` was absent, and `X-Powered-By` leaked the framework name. | Medium | Fixed | Added `Strict-Transport-Security`, set `poweredByHeader: false`, set `X-XSS-Protection: 0`, and tightened `script-src` to `'self' 'unsafe-inline'` (with `'unsafe-eval'` limited to development). |
| Production Session Secret Configuration | Deployment Environment (`.env.example`) | 10 | Without a persistent `JWT_SECRET`, sessions reset whenever the server restarts or scales across instances. | High | Needs Follow-Up | Set a strong random `JWT_SECRET` (32+ bytes) in your hosting provider's environment variables (e.g., Vercel Environment Variables). |
| Manual Payment Auto-Approval | `src/app/api/payments/manual/route.ts` | 137 | Submitting any 10-character alphanumeric code or bank slip immediately marks an application as `paid` without Bursar confirmation. | High | Needs Follow-Up | Before accepting real applicant fees, switch manual payments to stay `pending` until reviewed and approved by the Finance/Bursar role. |
| Dependency Security Updates | `package.json` / `bun.lock` | — | `bun audit` reported 31 advisories (6 critical, 8 high, 16 moderate, 1 low), including updates available for `next@16.3.0` and transitive packages (`dompurify` via `jspdf`, `ws` via `@google/genai`, `effect` via `prisma`). | High | Needs Follow-Up | Schedule a controlled upgrade of `next` (and `eslint-config-next`), `jspdf`, `@google/genai`, and `prisma` to patched versions and re-run build and smoke tests. |
| Live M-Pesa Payment Verification Callback | `src/app/api/payments/` | — | Live Safaricom Daraja callback verification is intentionally deferred while launch details are finalized. | High | Needs Follow-Up | Keep `MPESA_ENV` out of `production` until you configure Daraja credentials and implement the verified server-to-server callback route. |
| Ephemeral SQLite Storage & Login 2FA | `prisma/dev.db`, `src/app/api/auth/profile/route.ts` | — | Serverless deployments on SQLite reset uploaded data on redeploys, and the MFA toggle stores a secret without prompting for a one-time code at login. | Medium | Needs Follow-Up | Move to a persistent hosted database (e.g., PostgreSQL) before live intake, and wire a TOTP verification step into login if staff 2FA is required. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| SQL & ORM Queries | `src/lib/tenders.ts`, `src/lib/siteContent.ts`, API routes | All raw SQL queries use parameterized `?` placeholders and all Prisma queries bind values safely. |
| Password Hashing & Token Algorithms | `src/lib/auth.ts` | Uses `bcryptjs` with 12 salt rounds and pins JWT verification strictly to `HS256`. |
| Registration Privilege Protection | `src/app/api/auth/register/route.ts` | Always assigns the least-privilege `applicant` role and ignores any client-supplied role field. |
| Server-Side Eligibility Checks | `src/app/api/applications/[id]/submit/route.ts` | Evaluates academic eligibility strictly on the server rather than trusting browser values. |
| DOM XSS Protections | `src/` | Zero uses of `dangerouslySetInnerHTML`, `innerHTML`, `eval()`, `new Function`, or shell execution (`child_process`) across the application. |
| Admin CMS Image Uploads & Serving | `src/app/api/admin/upload/route.ts`, `src/app/api/media/[id]/route.ts` | Enforces admin role checks, 4 MB cap, MIME allowlist, magic-byte validation, and `X-Content-Type-Options: nosniff`. |
| Public Letter Verification | `src/app/api/verify/[serial]/route.ts` | Returns only non-sensitive verification details (name, programme, serial, dates) without exposing email, phone, or KCSE index. |

## PoC Verification

### Forged Session Token via Hardcoded Secret
#### Summary
| Field | Value |
|---|---|
| Issue Type | Hardcoded Signing Secret |
| Impact | Critical |
| Affected File | `src/lib/auth.ts:6` |
| Test Scenario | Sign a fake `{ userId: "admin-id", role: "super_admin" }` JWT using the old literal fallback string and send it in the `auth-token` cookie. |

#### How It Was Fixed
Replaced the predictable string constant with a dynamically generated 32-byte random secret cached per process when `process.env.JWT_SECRET` is unset.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Forged token arrives at `getSessionUser()` | Token passed to `verifyToken()` |
| 2 | `verifyToken()` verifies signature with `getJwtSecret()` at `src/lib/auth.ts:42` | Signature mismatch against random 32-byte key (or production env secret) |
| 3 | `verifyToken()` catches verification error and returns `null` | **Handled Safely (401 Unauthorized)** |

#### Conclusion
**Fix Verified** - Tokens forged with the previously committed string can no longer verify on any running instance.

---

### Unauthenticated Admission Letter Download & Serial Traversal
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Sign-In Check & Path Traversal |
| Impact | High |
| Affected File | `src/app/api/letters/download/[...serial]/route.ts:19` |
| Test Scenario | Request `GET /api/letters/download/BORABU/2026/DPTE/00001` without signing in, or `GET /api/letters/download/..%2F..%2Fpackage.json`. |

#### How It Was Fixed
Added session authentication, explicit ownership/staff checks, strict character validation on serial numbers, and `path.resolve` boundary confinement inside `public/letters`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request enters `GET` handler at `src/app/api/letters/download/[...serial]/route.ts:16` | Checks `getSessionUser()` |
| 2 | Unauthenticated request returns `401`; traversal characters fail regex/check at line 26 | Rejected before database or filesystem lookup |
| 3 | Signed-in non-owner fails `if (!isOwner && !isStaff)` at line 53; resolved path checked with `startsWith(lettersDir + path.sep)` | **Handled Safely (401 / 400 / 403)** |

#### Conclusion
**Fix Verified** - Admission letters containing student PII can only be downloaded by the owner or authorized staff, and traversal sequences are blocked.

---

### Lookalike Origin CSRF Bypass
#### Summary
| Field | Value |
|---|---|
| Issue Type | Weak Cross-Origin Validation |
| Impact | High |
| Affected File | `src/lib/security.ts:246` |
| Test Scenario | Send `POST /api/auth/login` with header `Origin: https://evil-borabuttc.ac.ke` or `Origin: https://unrelated-app.run.app`. |

#### How It Was Fixed
Replaced substring matching and wildcard domain checks with exact host comparison against the request's `X-Forwarded-Host` and `Host` headers.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | State-changing `POST` reaches `validateCsrfRequest()` via `src/middleware.ts` | Parses `Origin` URL and protocol |
| 2 | `hostList.includes(candidateHost)` runs exact equality check at `src/lib/security.ts:261` | Lookalike host fails exact match |
| 3 | Returns `{ valid: false }` and middleware responds `403` | **Handled Safely (403 Forbidden)** |

#### Conclusion
**Fix Verified** - Lookalike and unrelated cross-origin requests are rejected instead of passing substring or wildcard checks.

---

### Spoofed Upload Content Type & Directory Traversal
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unrestricted File Upload & Path Safety |
| Impact | High |
| Affected File | `src/app/api/applications/[id]/documents/route.ts:74`, `src/app/api/payments/manual/route.ts:93` |
| Test Scenario | Upload an HTML file renamed to `cert.pdf` with browser-declared `Content-Type: text/html`. |

#### How It Was Fixed
Verified raw file signatures (magic bytes) for PDF/JPEG/PNG, mapped extensions to fixed MIME types, sanitized filename components, and enforced `path.resolve` containment inside `public/uploads`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | File bytes are read into `buffer` | Signature check inspects leading bytes |
| 2 | HTML content does not begin with `%PDF` (`0x25 0x50 0x44 0x46`) | Rejected with `400 Bad Request` |
| 3 | Valid files save only inside `uploadsDir` using fixed safe MIME mapping | **Handled Safely** |

#### Conclusion
**Fix Verified** - Renamed executable/HTML payloads are rejected before storage or `data:` URI fallback creation.

---

### Post-Login Open Redirect
#### Summary
| Field | Value |
|---|---|
| Issue Type | Open Redirect |
| Impact | Medium |
| Affected File | `src/app/(auth)/login/page.tsx:44` |
| Test Scenario | Sign in after opening `/login?redirect=https://evil.example` or `/login?redirect=//evil.example`. |

#### How It Was Fixed
Restricted `redirect` targets strictly to single-slash relative internal paths containing no backslashes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Login succeeds and reads `searchParams.get('redirect')` | Evaluates `isSafeInternalRedirect` |
| 2 | External or protocol-relative URL fails `startsWith('/') && !startsWith('//') && !includes('\\')` | Ignored |
| 3 | User is routed safely to `/dashboard` or `/admin` based on role | **Handled Safely** |

#### Conclusion
**Fix Verified** - Login redirects cannot send users to external domains.

---

### HTML Injection in Downloadable Clearance Form
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unescaped HTML Interpolation |
| Impact | Medium |
| Affected File | `src/app/(marketing)/clearance/page.tsx:82` |
| Test Scenario | Enter `<script>alert(1)</script>` into the Student Full Name field and click **Download Word Form (.doc)**. |

#### How It Was Fixed
Added an `escapeHtml()` helper and escaped every dynamic field interpolated into the exported HTML template.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Click handler builds Word document HTML string | Calls `escapeHtml(form.fullName)` |
| 2 | `<` and `>` are converted to `&lt;` and `&gt;` | Rendered strictly as plain text |
| 3 | Downloaded `.doc` contains escaped characters with no executable markup | **Handled Safely** |

#### Conclusion
**Fix Verified** - Dynamic values in exported clearance documents cannot inject HTML or script tags.

---

### Simulated M-Pesa Bypass in Production Mode
#### Summary
| Field | Value |
|---|---|
| Issue Type | Payment Simulation Fallback |
| Impact | High |
| Affected File | `src/app/api/payments/stk/route.ts:75`, `src/app/api/payments/stk/status/route.ts:50` |
| Test Scenario | Trigger `POST /api/payments/stk` or `GET /api/payments/stk/status?id=...` with `MPESA_ENV=production` and missing Daraja keys. |

#### How It Was Fixed
Blocked mock checkout generation, mock verification, and default sandbox passkeys whenever `MPESA_ENV === 'production'`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request checks `MPESA_ENV` and required Daraja variables | Detects missing production configuration |
| 2 | Returns `503 Service Unavailable` before creating any `ws_CO_MOCK_` reference or updating `paymentStatus` | Application remains unpaid |
| 3 | Real credential payloads are no longer written to server logs | **Handled Safely** |

#### Conclusion
**Fix Verified** - Production environments can never silently mark applications as paid through simulated M-Pesa logic.
