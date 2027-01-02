# Outstanding decisions

| ID | Decision needed | Why it blocks | Owner |
|---|---|---|---|
| D-01 | Approval to merge the work branch into `integration/lumina-one-vista-grade` | That branch deploys lumina.ambidexters.com; pushing to it publishes to production | Product owner |
| D-02 | Push access to `ambi_sight-reloaded`, `lumina-R` and `Lumina-F` | The three repositories are public and were inspected read-only; fixes W1-014 to W1-018 need push access | Product owner |
| D-03 | Supabase access for advisor review and migration testing | No Supabase credentials or CLI link exist in this environment; database changes cannot be verified | Product owner |
| D-04 | Licensed photography for the image library | Current pages hotlink Unsplash; replacement images need a licence the owner accepts | Product owner |
| D-05 | Enterprise provider accounts (accounting, CRM, workspace) | Adapters cannot be tested without provider OAuth applications | Product owner |
| D-06 | AI provider and data-handling terms | No AI provider is configured; confidential data must not be sent without approval | Product owner |
