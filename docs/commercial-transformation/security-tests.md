# Cross-tenant security tests

`npm run test:db` creates a disposable Postgres 16 database, adds a minimal stand-in for the Supabase auth, storage and scheduling schemas (`supabase/tests/local/shim.sql`), applies every migration in `supabase/migrations` unchanged and runs each SQL test in `supabase/tests`. CI runs the same command in a separate job. Each test runs in one transaction and rolls back, and all accounts and records are synthetic.

## Two-organisation test

`supabase/tests/two_organisations.sql` builds organisation A (owner, editor, shared scenario, dossier, action, notification, evidence file and a private dossier of the owner) and organisation B (owner and viewer). It first confirms that A's editor can see A's records, then checks that both members of B are refused on every path across the boundary:

- reading A's organisation, members, invitations, scenarios, dossiers, actions, notifications and files;
- editing, deleting or renaming any of them, removing A's members or approving A's model;
- creating dossiers or actions in A, joining A without an invitation, issuing an invitation for A or redeeming one sent to someone else;
- uploading into A's folders or into A's owner's personal folder, and deleting A's files;
- moving a B dossier into A, linking it to A's scenario or assigning B's work to a member of A.

It also checks that A's editor cannot move an A dossier into B, cannot read the owner's private dossier and cannot read B; that B's viewer cannot edit inside B; and that a signed-out visitor has no read privilege on any Lumina table.

The test was shown to fail when a policy exposing all dossiers, or all stored files, was added temporarily.

The assistant API reads cloud records with the signed-in user's own token and the publishable key, so the same policies decide what the assistant can read. No service role key is used anywhere in the repository.

## Limits

- The stand-in reproduces `auth.uid()`, the `auth.users` columns the migrations read, `storage.objects` with `storage.foldername` and a recording `cron.schedule`. It does not reproduce Supabase's API gateway, JWT verification, storage service or the pg_cron extension, whose `create extension` line is skipped.
- A repeat of this test against a Supabase test project is still needed before production, together with the sign-in flows that could not be tested here.
