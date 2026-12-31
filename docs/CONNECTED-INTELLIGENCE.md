# Lumina One — connected decision operations (revision 005)

## Implemented
- Intelligence Exchange: 13 adapters, retrieval preview and selected import; deduplicated source records, accepted/rejected/pending states, source URLs, source date and retrieval time, evidence-to-decision links. Public GitHub issues and open pull requests, World Bank historical country indicators, CSV and manual evidence. Imported records are not claims verified by Lumina.
- Private adapters use fixed, operator-configured source/resource constraints. They are read-only, not arbitrary HTTP or write APIs. Users must authenticate with a confirmed Supabase email and be in BOTH global and connector-specific allowlists. No connector credentials are exposed to browser. The gateway suppresses provider error bodies, rejects redirects, caps outgoing response sizes and requests, refuses unknown adapters, and validates paths/identifiers. Rate limits are best-effort per-instance; implement distributed quotas before broad public deployment.
- Internal action board: create and assign tasks, priorities, due dates, status transitions, evidence validation and agent recommendation playbooks, idempotent proposal keys, optional foreground automation. Rules do not execute external actions or continuously run on servers.
- Local history and export; scoped browser storage per real user ID or guest. The history is not tamper-evident, and the browser storage is not encrypted. Do not use sensitive data on shared devices. Source records imported from private connectors may be linked to a decision, but are not copied into the older browser-wide scenario store. Users may explicitly promote public/manual/CSV evidence to assumptions; this does not verify the assumptions. Account-specific operational data is not automatically sent to AI providers.
- Optional authenticated cloud snapshots: apply **supabase/operations.sql** only in the intended project, then sign in with a real account. RLS restricts select, insert and update to the owner. The user inspects version/counts, confirms save or restore, and optimistic version checks refuse a concurrent write. The migration has not been applied. This is single-account snapshot persistence, not multi-user collaborative editing/audit immutability.
- Uncertainty Laboratory: deterministic seeded 1k/4k/10k Monte Carlo paths, annual correlated growth/cost shocks, negative NPV probability, percentiles, tail mean, annual interval visual, one-at-a-time sensitivity, baseline capture/comparison and CSV. Cash flow is a simplified operating-profit proxy; no calibrated forecasts, tax, depreciation, debt service or working capital. Baseline capture is in-page, not persisted. Existing Scenario Lab retains its original deterministic model.

## Secure connection setup (preview only until verified)
1. Configure existing server-only `LUMINA_SUPABASE_URL` and `LUMINA_SUPABASE_ANON_KEY` using the same project as browser auth. Set allowed real confirmed account email(s) in `LUMINA_CONNECTOR_ALLOWED_EMAILS`.
2. Set **server-only** `LUMINA_CONNECTOR_CONFIG` to JSON. Each connector entry must include `allowedEmails` explicitly. Select resource IDs and read-only scopes with the owner; do not reuse broad personal/admin tokens. No real secrets appear in this repository or the config sample. Never use a VITE_ variable for tokens. The service account cannot impersonate the signed-in user: these are operator-authorised shared scoped connections, not per-user OAuth consent.
3. Redeploy the isolated preview; sign in as an allowlisted user and refresh connector status. Availability means authorised configuration is present, not that credentials have been validated. Retrieve a small data set, inspect it, and verify denial for other accounts. Check budget/limits, credential expiry, revoke/rotate and individual resource permissions.
4. Google Sheets and Drive accept short-lived OAuth access tokens or the server-side `clientId`, `clientSecret`, `refreshToken` set (obtained through the operator's approved existing OAuth grant). Microsoft Graph accepts an access token or `clientId`, `clientSecret`, `tenant` GUID for client-credentials grant, with admin-approved read-only resource scope. Token renewal is server-side; no consent grant is created automatically. Limit Graph permissions to the designated site/library and verify the grant. All other adapters require an appropriate scoped token.

Example shape (placeholders; configure only sources actually authorised):
```json
{
  "github": {"token":"<read-only token>", "repository":"<owner/repository>", "allowedEmails":["<authorised account>"]},
  "sheets": {"clientId":"<OAuth client ID>", "clientSecret":"<secret>", "refreshToken":"<approved refresh token>", "spreadsheet":"<spreadsheet ID>", "range":"Evidence!A1:D30", "allowedEmails":["<authorised account>"]},
  "drive": {"token":"<read-only access token>", "folder":"<folder ID>", "allowedEmails":["<authorised account>"]},
  "microsoft": {"clientId":"<app ID>", "clientSecret":"<secret>", "tenant":"<tenant UUID>", "drive":"<drive ID>", "item":"<folder item ID>", "allowedEmails":["<authorised account>"]},
  "slack": {"token":"<channel-read bot token>", "channel":"<channel ID>", "allowedEmails":["<authorised account>"]},
  "notion": {"token":"<page-read integration token>", "page":"<shared page ID>", "allowedEmails":["<authorised account>"]},
  "jira": {"token":"<read API token>", "email":"<service account address>", "site":"<Atlassian site subdomain>", "project":"<project key>", "allowedEmails":["<authorised account>"]},
  "linear": {"token":"<scoped read-only Linear token>", "allowedEmails":["<authorised account>"]},
  "asana": {"token":"<read-only approved access token>", "project":"<project GID>", "allowedEmails":["<authorised account>"]},
  "airtable": {"token":"<data.records:read PAT>", "base":"<base ID>", "table":"<table ID>", "titleField":"Title", "allowedEmails":["<authorised account>"]},
  "hubspot": {"token":"<CRM deal read-only token>", "allowedEmails":["<authorised account>"]}
}
```
For Linear and HubSpot the resource boundary is the provider token's authorised scope. Only use dedicated low-privilege keys; never expose an organisation-wide token to untrusted accounts. Source payloads are plain text, capped and not executed. Slack messages, CRM amounts, evidence titles and files may be confidential. Use a dedicated authorised account/browser; manually inspect all imports and exports.

## Provider documentation
- GitHub REST issues: https://docs.github.com/en/rest/issues/issues#list-repository-issues
- World Bank indicators: https://datahelpdesk.worldbank.org/knowledgebase/articles/1886674-new-features-and-enhancements-in-the-v2-api
- Sheets values: https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/get
- Drive files: https://developers.google.com/workspace/drive/api/reference/rest/v3/files/list
- Google OAuth: https://developers.google.com/identity/protocols/oauth2/web-server
- Microsoft Graph: https://learn.microsoft.com/en-us/graph/api/driveitem-list-children and https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-client-creds-grant-flow
- Slack history: https://api.slack.com/methods/conversations.history
- Notion blocks: https://developers.notion.com/reference/get-block-children
- Jira Cloud enhanced issue search: https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/
- Linear GraphQL: https://linear.app/developers/graphql
- Asana tasks: https://developers.asana.com/reference/gettasksforproject
- Airtable list records: https://support.airtable.com/articles/2111090641-airtable-api-common-troubleshooting
- HubSpot deals: https://developers.hubspot.com/docs/api-reference/legacy/crm/objects/deals/guide

## Verification
Run `npm test` and `npm run build`. Connector tests validate request paths, scope and normalisation for all 13 adapters with fixture responses, unauthorised access, consent, resource target injection, redirection policy, response caps, safe links, refresh flow and sanitised errors. Operation and simulation tests validate workflow state, deduplication, snapshot validation, reproducibility, percentile ordering and known deterministic inputs. Private account integrations and database migrations require real authorised configuration and end-to-end testing. No account tokens or production database have been changed.
