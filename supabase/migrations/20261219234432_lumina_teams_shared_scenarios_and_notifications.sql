create schema if not exists lumina_private;
revoke all on schema lumina_private from public,anon,authenticated;
grant usage on schema lumina_private to authenticated;

create table public.lumina_organisations (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users(id),
 name text not null check (length(btrim(name)) between 1 and 160), created_at timestamptz not null default now()
);
create table public.lumina_memberships (
 organisation_id uuid not null references public.lumina_organisations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check (role in ('admin','editor','viewer')),
 email text not null check (length(email)<=320), created_at timestamptz not null default now(),
 primary key(organisation_id,user_id)
);
create index lumina_memberships_user_idx on public.lumina_memberships(user_id);
create table public.lumina_invitations (
 id uuid primary key default gen_random_uuid(),
 organisation_id uuid not null references public.lumina_organisations(id) on delete cascade,
 invited_by uuid not null default auth.uid() references auth.users(id),
 email text not null check (email=lower(btrim(email)) and length(email) between 3 and 320),
 role text not null check(role in ('admin','editor','viewer')),
 token_hash text not null unique check(token_hash ~ '^[a-f0-9]{64}$'),
 expires_at timestamptz not null default now()+interval '7 days',
 redeemed_at timestamptz, redeemed_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);
create index lumina_invites_org_idx on public.lumina_invitations(organisation_id);
alter table public.lumina_organisations enable row level security;
alter table public.lumina_memberships enable row level security;
alter table public.lumina_invitations enable row level security;
revoke all on public.lumina_organisations,public.lumina_memberships,public.lumina_invitations from public,anon,authenticated;
grant select,insert on public.lumina_organisations to authenticated;
grant update(name) on public.lumina_organisations to authenticated;
grant select,delete on public.lumina_memberships to authenticated;
grant update(role) on public.lumina_memberships to authenticated;
grant select,delete on public.lumina_invitations to authenticated;
grant insert(organisation_id,email,role,token_hash) on public.lumina_invitations to authenticated;

create function lumina_private.org_role(p_org uuid) returns text language sql stable security definer set search_path='' as $$
 select case when auth.uid() is null then null when exists(select 1 from public.lumina_organisations o where o.id=p_org and o.owner_id=auth.uid()) then 'owner'
 else (select m.role from public.lumina_memberships m where m.organisation_id=p_org and m.user_id=auth.uid()) end
$$;
revoke all on function lumina_private.org_role(uuid) from public,anon,authenticated;
grant execute on function lumina_private.org_role(uuid) to authenticated;

create policy "Team visible to members" on public.lumina_organisations for select to authenticated using (lumina_private.org_role(id) is not null);
create policy "Create own organisation" on public.lumina_organisations for insert to authenticated with check (owner_id=auth.uid());
create policy "Owner or admin rename" on public.lumina_organisations for update to authenticated using (lumina_private.org_role(id) in ('owner','admin')) with check (lumina_private.org_role(id) in ('owner','admin'));
create policy "Team member roster read" on public.lumina_memberships for select to authenticated using (lumina_private.org_role(organisation_id) is not null);
create policy "Manage team roles" on public.lumina_memberships for update to authenticated using (user_id<>auth.uid() and (lumina_private.org_role(organisation_id)='owner' or (lumina_private.org_role(organisation_id)='admin' and role in ('editor','viewer')))) with check (user_id<>auth.uid() and (lumina_private.org_role(organisation_id)='owner' or (lumina_private.org_role(organisation_id)='admin' and role in ('editor','viewer'))));
create policy "Remove team members" on public.lumina_memberships for delete to authenticated using (user_id=auth.uid() or lumina_private.org_role(organisation_id)='owner' or (lumina_private.org_role(organisation_id)='admin' and role in ('editor','viewer')));
create policy "Managers view invitations" on public.lumina_invitations for select to authenticated using (lumina_private.org_role(organisation_id) in ('owner','admin'));
create policy "Managers issue invitations" on public.lumina_invitations for insert to authenticated with check (invited_by=auth.uid() and redeemed_at is null and redeemed_by is null and expires_at>now() and expires_at<=now()+interval '7 days 1 minute' and (lumina_private.org_role(organisation_id)='owner' or (lumina_private.org_role(organisation_id)='admin' and role in ('editor','viewer'))));
create policy "Managers revoke invitations" on public.lumina_invitations for delete to authenticated using (redeemed_at is null and (lumina_private.org_role(organisation_id)='owner' or (lumina_private.org_role(organisation_id)='admin' and role in ('editor','viewer'))));

create function lumina_private.redeem_invite(p_token text) returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_email text; v_inv public.lumina_invitations%rowtype; v_inviter_role text;
begin
 if v_user is null or p_token is null or p_token !~ '^[a-f0-9]{64}$' then raise exception 'Invalid or unavailable invitation'; end if;
 select lower(u.email) into v_email from auth.users u where u.id=v_user and u.email_confirmed_at is not null;
 if v_email is null then raise exception 'Confirm your email before accepting an invitation'; end if;
 select * into v_inv from public.lumina_invitations i where i.token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex') and i.email=v_email and i.expires_at>now() and i.redeemed_at is null for update;
 if not found then raise exception 'Invalid or unavailable invitation'; end if;
 select case when o.owner_id=v_inv.invited_by then 'owner' else (select m.role from public.lumina_memberships m where m.organisation_id=o.id and m.user_id=v_inv.invited_by) end into v_inviter_role from public.lumina_organisations o where o.id=v_inv.organisation_id;
 if not coalesce(v_inviter_role='owner' or (v_inviter_role='admin' and v_inv.role in ('editor','viewer')),false) then raise exception 'Invalid or unavailable invitation'; end if;
 if not exists(select 1 from public.lumina_organisations where id=v_inv.organisation_id and owner_id=v_user) then
 insert into public.lumina_memberships(organisation_id,user_id,role,email) values(v_inv.organisation_id,v_user,v_inv.role,v_email) on conflict do nothing;
 end if;
 update public.lumina_invitations set redeemed_at=now(),redeemed_by=v_user where id=v_inv.id;
 return v_inv.organisation_id;
end $$;
revoke all on function lumina_private.redeem_invite(text) from public,anon,authenticated;
grant execute on function lumina_private.redeem_invite(text) to authenticated;
create function public.lumina_accept_invitation(p_token text) returns uuid language sql security invoker set search_path='' as $$ select lumina_private.redeem_invite(p_token) $$;
revoke all on function public.lumina_accept_invitation(text) from public,anon,authenticated;
grant execute on function public.lumina_accept_invitation(text) to authenticated;

alter table public.lumina_dossiers add column organisation_id uuid references public.lumina_organisations(id);
alter table public.lumina_actions add column organisation_id uuid references public.lumina_organisations(id);
alter table public.lumina_actions add column assigned_user_id uuid references auth.users(id) on delete set null;
create index lumina_dossiers_org_idx on public.lumina_dossiers(organisation_id);
create index lumina_actions_org_due_idx on public.lumina_actions(organisation_id,due);
create index lumina_actions_assigned_idx on public.lumina_actions(assigned_user_id);

create table public.lumina_scenarios (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 organisation_id uuid references public.lumina_organisations(id),
 snapshot jsonb not null check (jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=262144 and snapshot->>'id'=id::text and length(snapshot->>'name') between 1 and 200 and jsonb_typeof(snapshot->'assumptions')='array' and snapshot ? 'objective' and snapshot ? 'timeHorizon'),
 revision integer not null default 1 check(revision>0), created_at timestamptz not null default now()
);
alter table public.lumina_scenarios enable row level security;
create index lumina_scenarios_owner_idx on public.lumina_scenarios(owner_id);
create index lumina_scenarios_org_idx on public.lumina_scenarios(organisation_id);

create function lumina_private.can_read(p_org uuid,p_owner uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select auth.uid() is not null and case when p_org is null then p_owner=auth.uid() else lumina_private.org_role(p_org) is not null end
$$;
create function lumina_private.can_write(p_org uuid,p_owner uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select auth.uid() is not null and case when p_org is null then p_owner=auth.uid() else coalesce(lumina_private.org_role(p_org) in ('owner','admin','editor'),false) end
$$;
revoke all on function lumina_private.can_read(uuid,uuid),lumina_private.can_write(uuid,uuid) from public,anon,authenticated;
grant execute on function lumina_private.can_read(uuid,uuid),lumina_private.can_write(uuid,uuid) to authenticated;

create function lumina_private.valid_assignee(p_org uuid,p_assignee uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (p_assignee is null or case when p_org is null then p_assignee=auth.uid() else lumina_private.org_role(p_org) is not null and (exists(select 1 from public.lumina_organisations o where o.id=p_org and o.owner_id=p_assignee) or exists(select 1 from public.lumina_memberships m where m.organisation_id=p_org and m.user_id=p_assignee)) end)
$$;
revoke all on function lumina_private.valid_assignee(uuid,uuid) from public,anon,authenticated;
grant execute on function lumina_private.valid_assignee(uuid,uuid) to authenticated;

drop policy "Own dossiers select" on public.lumina_dossiers;
drop policy "Own dossiers insert" on public.lumina_dossiers;
drop policy "Own dossiers update" on public.lumina_dossiers;
drop policy "Own dossiers delete" on public.lumina_dossiers;
drop policy "Own actions select" on public.lumina_actions;
drop policy "Own actions insert" on public.lumina_actions;
drop policy "Own actions update" on public.lumina_actions;
drop policy "Own actions delete" on public.lumina_actions;
revoke all on public.lumina_dossiers from public,anon,authenticated;
grant select,insert,delete on public.lumina_dossiers to authenticated;
grant update(name,organization,scenario_id,status,evidence,history,revision) on public.lumina_dossiers to authenticated;
create policy "Scoped dossiers read" on public.lumina_dossiers for select to authenticated using(lumina_private.can_read(organisation_id,owner_id));
create policy "Scoped dossiers create" on public.lumina_dossiers for insert to authenticated with check(owner_id=auth.uid() and lumina_private.can_write(organisation_id,owner_id));
create policy "Scoped dossiers edit" on public.lumina_dossiers for update to authenticated using(lumina_private.can_write(organisation_id,owner_id)) with check(lumina_private.can_write(organisation_id,owner_id));
create policy "Scoped dossiers delete" on public.lumina_dossiers for delete to authenticated using(case when organisation_id is null then owner_id=auth.uid() else lumina_private.org_role(organisation_id) in ('owner','admin') end);
revoke all on public.lumina_actions from public,anon,authenticated;
grant select,insert,delete on public.lumina_actions to authenticated;
grant update(title,assignee,due,scenario_id,status,assigned_user_id,revision) on public.lumina_actions to authenticated;
create policy "Scoped actions read" on public.lumina_actions for select to authenticated using(lumina_private.can_read(organisation_id,owner_id));
create policy "Scoped actions create" on public.lumina_actions for insert to authenticated with check(owner_id=auth.uid() and lumina_private.can_write(organisation_id,owner_id) and lumina_private.valid_assignee(organisation_id,assigned_user_id));
create policy "Scoped actions edit" on public.lumina_actions for update to authenticated using(lumina_private.can_write(organisation_id,owner_id)) with check(lumina_private.can_write(organisation_id,owner_id) and lumina_private.valid_assignee(organisation_id,assigned_user_id));
create policy "Scoped actions delete" on public.lumina_actions for delete to authenticated using(case when organisation_id is null then owner_id=auth.uid() else lumina_private.org_role(organisation_id) in ('owner','admin') end);
revoke all on public.lumina_scenarios from public,anon,authenticated;
grant select,insert,delete on public.lumina_scenarios to authenticated;
grant update(snapshot,revision) on public.lumina_scenarios to authenticated;
create policy "Scoped scenarios read" on public.lumina_scenarios for select to authenticated using(lumina_private.can_read(organisation_id,owner_id));
create policy "Scoped scenarios create" on public.lumina_scenarios for insert to authenticated with check(owner_id=auth.uid() and lumina_private.can_write(organisation_id,owner_id));
create policy "Scoped scenarios edit" on public.lumina_scenarios for update to authenticated using(lumina_private.can_write(organisation_id,owner_id)) with check(lumina_private.can_write(organisation_id,owner_id));
create policy "Scoped scenarios delete" on public.lumina_scenarios for delete to authenticated using(case when organisation_id is null then owner_id=auth.uid() else lumina_private.org_role(organisation_id) in ('owner','admin') end);

create function lumina_private.org_file_access(p_org text,p_dossier text,p_write boolean) returns boolean language sql stable security invoker set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.lumina_dossiers d where d.organisation_id::text=p_org and d.id::text=p_dossier and (case when p_write then lumina_private.can_write(d.organisation_id,d.owner_id) else lumina_private.can_read(d.organisation_id,d.owner_id) end))
$$;
revoke all on function lumina_private.org_file_access(text,text,boolean) from public,anon,authenticated;
grant execute on function lumina_private.org_file_access(text,text,boolean) to authenticated;
create policy "Lumina team evidence select" on storage.objects for select to authenticated using (bucket_id='lumina-evidence' and (storage.foldername(name))[1]='org' and lumina_private.org_file_access((storage.foldername(name))[2],(storage.foldername(name))[3],false));
create policy "Lumina team evidence insert" on storage.objects for insert to authenticated with check (bucket_id='lumina-evidence' and (storage.foldername(name))[1]='org' and lumina_private.org_file_access((storage.foldername(name))[2],(storage.foldername(name))[3],true));
create policy "Lumina team evidence delete" on storage.objects for delete to authenticated using (bucket_id='lumina-evidence' and (storage.foldername(name))[1]='org' and lumina_private.org_file_access((storage.foldername(name))[2],(storage.foldername(name))[3],true));

create table public.lumina_notifications (
 id uuid primary key default gen_random_uuid(), recipient_id uuid not null references auth.users(id) on delete cascade,
 action_id uuid not null references public.lumina_actions(id) on delete cascade,
 kind text not null check(kind in ('due_soon','overdue')),
 due date not null, created_at timestamptz not null default now(), read_at timestamptz,
 unique(recipient_id,action_id,kind,due)
);
create index lumina_notifications_recipient_idx on public.lumina_notifications(recipient_id,read_at,created_at);
create index lumina_notifications_action_idx on public.lumina_notifications(action_id);
alter table public.lumina_notifications enable row level security;
revoke all on public.lumina_notifications from public,anon,authenticated;
grant select,update(read_at) on public.lumina_notifications to authenticated;
create policy "Read personal action notifications" on public.lumina_notifications for select to authenticated using(recipient_id=auth.uid() and exists(select 1 from public.lumina_actions a where a.id=action_id));
create policy "Mark personal action notifications read" on public.lumina_notifications for update to authenticated using(recipient_id=auth.uid() and exists(select 1 from public.lumina_actions a where a.id=action_id)) with check(recipient_id=auth.uid() and exists(select 1 from public.lumina_actions a where a.id=action_id));

create function lumina_private.generate_notifications() returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 insert into public.lumina_notifications(recipient_id,action_id,kind,due)
 select distinct u.recipient,a.id,case when a.due<current_date then 'overdue' else 'due_soon' end,a.due
 from public.lumina_actions a cross join lateral (values(a.owner_id),(a.assigned_user_id)) u(recipient)
 where a.status<>'Completed' and a.due<=current_date+2 and u.recipient is not null
 and (a.organisation_id is null or exists(select 1 from public.lumina_organisations o where o.id=a.organisation_id and o.owner_id=u.recipient) or exists(select 1 from public.lumina_memberships m where m.organisation_id=a.organisation_id and m.user_id=u.recipient))
 on conflict(recipient_id,action_id,kind,due) do nothing;
 get diagnostics n=row_count;
 return n;
end $$;
revoke all on function lumina_private.generate_notifications() from public,anon,authenticated;
