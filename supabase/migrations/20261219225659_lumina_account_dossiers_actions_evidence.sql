create table public.lumina_dossiers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  organization text not null check (char_length(btrim(organization)) between 1 and 200),
  scenario_id text,
  status text not null default 'Draft' check (status in ('Draft','Active','Closed')),
  evidence jsonb not null default '[]'::jsonb check (jsonb_typeof(evidence) = 'array' and octet_length(evidence::text) <= 262144),
  history jsonb not null default '[]'::jsonb check (jsonb_typeof(history) = 'array' and octet_length(history::text) <= 262144),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now()
);
create index lumina_dossiers_owner_idx on public.lumina_dossiers(owner_id, created_at);
create table public.lumina_actions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 300),
  assignee text not null check (char_length(btrim(assignee)) between 1 and 200),
  due date not null,
  scenario_id text,
  status text not null default 'Open' check (status in ('Open','In progress','Completed')),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now()
);
create index lumina_actions_owner_due_idx on public.lumina_actions(owner_id,due);
alter table public.lumina_dossiers enable row level security;
alter table public.lumina_actions enable row level security;
revoke all on public.lumina_dossiers,public.lumina_actions from anon,authenticated;
grant select,insert,update,delete on public.lumina_dossiers,public.lumina_actions to authenticated;
create policy "Own dossiers select" on public.lumina_dossiers for select to authenticated using ((select auth.uid())=owner_id);
create policy "Own dossiers insert" on public.lumina_dossiers for insert to authenticated with check ((select auth.uid())=owner_id);
create policy "Own dossiers update" on public.lumina_dossiers for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
create policy "Own dossiers delete" on public.lumina_dossiers for delete to authenticated using ((select auth.uid())=owner_id);
create policy "Own actions select" on public.lumina_actions for select to authenticated using ((select auth.uid())=owner_id);
create policy "Own actions insert" on public.lumina_actions for insert to authenticated with check ((select auth.uid())=owner_id);
create policy "Own actions update" on public.lumina_actions for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
create policy "Own actions delete" on public.lumina_actions for delete to authenticated using ((select auth.uid())=owner_id);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('lumina-evidence','lumina-evidence',false,10485760,array['application/pdf','text/plain','text/csv','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png']);
create policy "Lumina evidence select own" on storage.objects for select to authenticated using (bucket_id='lumina-evidence' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Lumina evidence insert own" on storage.objects for insert to authenticated with check (bucket_id='lumina-evidence' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Lumina evidence delete own" on storage.objects for delete to authenticated using (bucket_id='lumina-evidence' and (storage.foldername(name))[1]=(select auth.uid())::text);
