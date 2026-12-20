# Integration register

Source of truth: `api/intelligence.js` (Vercel serverless proxy) and `src/pages/IntegrationCentre.tsx`. Status below reflects code inspection only. No provider was called from this environment, which blocks outbound hosts that are not allowed by its network policy.

| # | Pillar | Provider | Key | Mode at audit | Authentication | Verified status |
|---|---|---|---|---|---|---|
| 1 | Strategy | Find a Tender | tenders | Standard | None | Not verified this session |
| 2 | Strategy | Contracts Finder | contracts | Standard | None | Not verified this session |
| 3 | Strategy | World Bank | worldbank | Standard | None | Not verified this session |
| 4 | Strategy | IMF DataMapper | imf | Standard | None | Not verified this session |
| 5 | Strategy | Eurostat | eurostat | Standard | None | Not verified this session |
| 6 | Strategy | Crossref | crossref | Standard | None | Not verified this session |
| 7 | Strategy | OpenAlex | openalex | Standard | None | Not verified this session |
| 8 | Strategy | DataCite | datacite | Standard | None | Not verified this session |
| 9 | Strategy | OECD | oecd | Manual | None | Not verified this session |
| 10 | Strategy | Semantic Scholar | semantic | Manual | Optional key | Not verified this session |
| 11 | Risk | GLEIF | entities | Standard | None | Not verified this session |
| 12 | Risk | USGS | hazards | Standard | None | Not verified this session |
| 13 | Risk | CISA KEV | cisa | Standard | None | Not verified this session |
| 14 | Risk | SEC EDGAR | edgar | Standard | User-Agent contact required by SEC | Not verified this session |
| 15 | Risk | Europe PMC | epmc | Standard | None | Not verified this session |
| 16 | Risk | GDELT Events | events | Standard | None | Not verified this session |
| 17 | Risk | GDELT News | gdelt | Manual | None | Not verified this session |
| 18 | Finance | Frankfurter | fx | Standard | None | Not verified this session |
| 19 | Finance | ONS | ons | Standard | None | Not verified this session |
| 20 | Finance | US Bureau of Labor Statistics | bls | Standard | Optional key | Not verified this session |
| 21 | Finance | European Central Bank | ecb | Standard | None | Not verified this session |
| 22 | Finance | FRED | fred | Manual | API key | Not verified this session |

Enterprise systems (Xero, QuickBooks, Sage, Dynamics, SAP, Oracle, Microsoft 365, Google Workspace, Slack, Jira, Asana, Monday.com, HubSpot, Salesforce, Power BI, Tableau): no adapter exists and none is described as connected. Each needs a provider account and OAuth application registered by the owner before an adapter can be tested end to end.
