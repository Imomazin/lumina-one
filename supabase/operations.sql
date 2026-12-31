-- Apply only to the authorised Lumina Supabase project. No existing tables altered.
create table if not exists public.lumina_operations (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  version integer not null default 1 check (version > 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 900000),
  updated_at timestamptz not null default now()
);
alter table public.lumina_operations enable row level security;
revoke all on public.lumina_operations from anon;
grant select, insert, update on public.lumina_operations to authenticated;
create policy "Operations read own" on public.lumina_operations for select to authenticated using (auth.uid() = owner_id);
create policy "Operations insert own" on public.lumina_operations for insert to authenticated with check (auth.uid() = owner_id);
create policy "Operations update own" on public.lumina_operations for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
