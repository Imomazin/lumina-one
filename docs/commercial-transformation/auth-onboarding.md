# Sign-in and onboarding

Changes of 2 January 2027. Sign-in uses Supabase email links (implicit flow). No new tables, policies or migrations were added; organisations, memberships and invitations use the existing schema and RLS.

## What a person sees

| Step | Route | Behaviour |
| --- | --- | --- |
| Sign in | `/login` | Work email, then a link by email. A new address gets an account when the link is opened. Resend is held for 60 seconds. Rate limits, bad addresses and network failures are explained in plain words. `?next=` returns to the page the person was heading for, same-site paths only |
| Link fails | any | An expired or used link lands on `/login` with an explanation. Raw error text from the URL is never shown |
| First sign-in | `/app/welcome` | Shown once to an account with no organisation: work on my own, create an organisation or join with a code, then choose a starting point (command centre, one of the three engines or the worked example). "Skip setup" is always available |
| Invitation | `/join#code` | Sign in if needed, then an explicit "Join organisation" click. The code is removed from the address bar on arrival and never travels in a query string |
| Team admin | `/app/collaboration` | Issuing an invitation now shows a copyable join link as well as the code |

Completion of the welcome flow is stored in the account's Supabase user metadata (`lumina_onboarded_at`), so it is not repeated on another device. It controls only whether the welcome page is shown.

## Security behaviour

- A sign-in link always returns to `/app/enterprise-workspace`, the redirect already in use, so no Supabase allowlist change is needed. If Supabase falls back to the site URL, the home page passes the tokens to the app instead of dropping them.
- Without Supabase configuration the client points at a reserved `.invalid` host and reads no session from the URL or storage. Before this change it pointed at `placeholder.supabase.co`, and a crafted link made the browser call that host.
- `/app` requires an account. The owner chose this on 2 January 2027. A deployment can opt out with `VITE_LUMINA_ALLOW_GUESTS=true`, meant for local development and audits only. If sign-in is required and Supabase is not configured, the app refuses entry with an explanation; it never falls back to guest access. `VITE_LUMINA_REQUIRE_SIGN_IN=true` forces the requirement even where guests are allowed.
- Guest records already saved in a browser stay in that browser's storage and are not deleted, but they are no longer reachable through `/app`. They are not moved into any account.
- Joining checks the code, expiry, single use and that the invitation email matches the confirmed account email in the database; the page only explains refusals.

## Verified

- 36 new tests: link parsing and safe redirects, the welcome rule, invitation hashing (only the SHA-256 is stored), the route guard in all four modes, sign-in states and resend limit, the welcome flow and join confirmation.
- Chromium on the production build: expired link routed to `/login` with the message, tokens on `/` handed to the app, join code cleared from the URL, guests sent from `/app/welcome` to sign in, no request to any outside host without configuration, no axe violations on `/login`, `/join` and `/app/welcome` in light, dark and phone views.

Not verified: a real email link round trip, organisation creation and invitation redemption against a live Supabase project. These need the Supabase test project the owner has been asked for.

## Owner decisions

- Whether anyone may create an account, or sign-up should be limited to invited addresses (a Supabase project setting).
- Single sign-on (SAML or OIDC) for enterprise customers. Not built; it depends on the Supabase plan and the SSO policy already listed as an open question.
- Invitation email delivery. Codes and links are shown to the inviter to send; Lumina does not email them, because that needs an email provider and sender domain.
- Legal acceptance at sign-up waits for the privacy notice and terms, which are not yet drafted for review.
