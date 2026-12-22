# Route inventory

Source: `src/App.tsx`, `src/modules/index.ts`, module route files and `src/research/ResearchRoutes.tsx` at commit `0c4d8fd`.

| Route | Component | Purpose | Data basis | Notes |
|---|---|---|---|---|
| `/` | LandingPageNew | Public landing | Static | `src/landing/LandingPage.tsx` is no longer routed |
| `/login` | LoginPage | Supabase email sign-in | Supabase Auth | |
| `/research/*` | ResearchRoutes | Research edition | Deterministic research packages | `workbench`, `task/:assignmentId/:taskId` |
| `/app` | redirect | | | to `/app/overview` |
| `/app/overview` | Overview | ONE command centre | Saved pillar versions (since `150ba55`) | |
| `/app/business` | Business | Business register and procurement | Workspace records | |
| `/app/integrations` | redirect | | | to `/app/overview`; integrations live inside pillars |
| `/app/decision-execution` | DecisionExecution | Decision to execution | Workspace records | |
| `/app/control-plane` | ControlPlane | Control plane | Local stores | |
| `/app/exchange` | IntelligenceExchange | Evidence exchange | Public sources | |
| `/app/external-intelligence` | ExternalIntelligence | Market observatory | Public sources | |
| `/app/corporate-intelligence` | CorporateIntelligence | Corporate due diligence | Public sources | |
| `/app/global-risk` | GlobalRiskIntelligence | Global risk events | Public sources | |
| `/app/strategic-studio/*` | Pillar strategy | Lumina S studio | Session drafts and saved versions | |
| `/app/risk-studio/*` | Pillar risk | Lumina R studio | Session drafts and saved versions | |
| `/app/financial-studio/*` | Pillar finance | Lumina F studio | Session drafts and saved versions | |
| `/app/simulation-lab` | SimulationLab | Monte Carlo laboratory | User inputs | |
| `/app/recommendations` | RecommendationStudio | Recommendations | Local stores | Review for illustrative logic in wave 3 |
| `/app/reporting-studio` | ReportingStudio | Board report | Saved pillar versions (since `150ba55`) | |
| `/app/enterprise-workspace` | EnterpriseWorkspace | Dossiers | Workspace records | |
| `/app/workflow` | WorkflowStudio | Workflow | Workspace records | |
| `/app/collaboration` | CloudOperations | Cloud workspace and team | Supabase | |
| `/app/frameworks` | redirect | | | to `/app/frameworks/strategy` |
| `/app/frameworks/:pillar` | FrameworkLibrary | 216 framework entries | Catalogue | strategy 71, risk 66, finance 79 |
| `/app/scenario/*` | ScenarioStudio (beta) | Scenario intelligence | Public sources and user inputs | Hotlinks Unsplash |
| `/app/strategy/*` | Strategy module | Scenario management | Strategy store | `/integrations` redirects to studio |
| `/app/risk/*` | Redirects | Retired | None | Each old address redirects to its replacement in Lumina R: `/register` → register, `/alerts` → indicators, `/analytics` and `/data-analysis` → quantitative analysis, `/reports` → reporting studio, `/frameworks` → risk library, `/integrations` and `/api-gateway` → live connections, `/team`, `/settings`, `/admin` → collaboration, anything else → Risk studio |
| `/app/finance/*` | Finance module | Finance module | Finance store | `/integrations` redirects to studio |

Broken internal links: none found in the routes above during the browser journey of `150ba55`. A crawler across every link is part of wave 5.
