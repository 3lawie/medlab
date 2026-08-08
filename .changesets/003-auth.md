---
"medlab": minor
---

P2: Auth0 PKCE BFF flow (login/callback/logout raw routes). JWE session cookie, HKDF-derived key, 8h sliding window + 7d absolute cap. Middleware chain: auth + CSRF origin check + in-memory rate limiter on mutations. Doctor tenant upsert + login audit. Onboarding route refreshes session flag.
