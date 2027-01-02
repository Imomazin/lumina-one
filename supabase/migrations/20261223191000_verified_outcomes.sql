-- One approved model per workspace, pillar and scenario, including independent analysis.
create unique index lumina_single_approved_model on public.lumina_dossiers
 ((coalesce(organisation_id, owner_id)), (organisation_id is null), scenario_id, (evidence->0->>'title')) nulls not distinct
 where status='Active' and (evidence->0->>'title') in ('Lumina strategy model v1','Lumina risk model v1','Lumina finance model v1');

create function public.lumina_approve_model(p_id uuid, p_revision integer, p_previous uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare
 target public.lumina_dossiers%rowtype;
 prior_id uuid;
 stamp timestamptz := now();
 label text;
begin
 select * into strict target from public.lumina_dossiers where id=p_id;
 label:=target.evidence->0->>'title';
 if auth.uid() is null or label is null or label not in ('Lumina strategy model v1','Lumina risk model v1','Lumina finance model v1')
    or target.status='Active' or target.revision is distinct from p_revision then
    raise exception 'Invalid or stale model selection';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(coalesce(target.organisation_id,target.owner_id)::text||label||coalesce(target.scenario_id,''),0));
 select id into prior_id from public.lumina_dossiers
 where organisation_id is not distinct from target.organisation_id
   and (target.organisation_id is not null or owner_id=target.owner_id)
   and scenario_id is not distinct from target.scenario_id
   and evidence->0->>'title'=label and status='Active' for update;
 if prior_id is distinct from p_previous then raise exception 'Approval has changed. Refresh and retry.'; end if;
 if prior_id is not null then
   update public.lumina_dossiers set status='Closed',revision=revision+1,
    history=history||jsonb_build_object('date',stamp,'event','Version superseded by '||target.name)
   where id=prior_id;
   if not found then raise exception 'Supersession failed'; end if;
 end if;
 update public.lumina_dossiers set status='Active',revision=revision+1,
 history=history||jsonb_build_object('date',stamp,'event','Version approved by '||auth.uid()::text)
 where id=p_id and revision=p_revision and status=target.status and evidence=target.evidence;
 if not found then raise exception 'Approval failed. Refresh and retry.'; end if;
end $$;
revoke execute on function public.lumina_approve_model(uuid,integer,uuid) from public,anon;
grant execute on function public.lumina_approve_model(uuid,integer,uuid) to authenticated;

alter table public.lumina_dossiers add column review_state text check(review_state in ('Pending','Verified','Returned')),
 add column reported_by uuid, add column verified_by uuid, add column verification_note text, add column verified_at timestamptz;
grant update(review_state,verification_note) on public.lumina_dossiers to authenticated;
alter table public.lumina_actions add column correction_id uuid unique references public.lumina_dossiers(id) on delete cascade;

create function lumina_private.guard_result() returns trigger language plpgsql security invoker set search_path='' as $$
declare
 plan jsonb;
 previous jsonb;
 last_result jsonb;
 hit boolean;
 actor uuid:=auth.uid();
begin
 if tg_op='INSERT' then
   new.reported_by:=null; new.verified_by:=null; new.verified_at:=null; new.review_state:=null; new.verification_note:=null;
 elsif (old.evidence->0->>'title'='Corrective action v1') is distinct from (new.evidence->0->>'title'='Corrective action v1')
       and (old.evidence->0->>'title'='Corrective action v1' or new.evidence->0->>'title'='Corrective action v1') then
   raise exception 'The action record type is fixed';
 end if;
 if new.evidence->0->>'title' is distinct from 'Corrective action v1' then
   if new.review_state is not null or new.verification_note is not null then raise exception 'Not a corrective action'; end if;
   return new;
 end if;
 plan:=(new.evidence->0->>'notes')::jsonb;
 if actor is null or jsonb_typeof(plan->'reviews') is distinct from 'array' or
    jsonb_typeof(plan->'baseline') is distinct from 'number' or jsonb_typeof(plan->'target') is distinct from 'number'
    or plan->'baseline'=plan->'target' or nullif(btrim(plan->>'action'),'') is null then raise exception 'Invalid corrective action'; end if;
 if tg_op='INSERT' then
   if new.status<>'Active' or jsonb_array_length(plan->'reviews')<>0 or not exists(
    select 1 from public.lumina_dossiers d where d.status='Active'
      and d.organisation_id is not distinct from new.organisation_id and (new.organisation_id is not null or d.owner_id=new.owner_id)
      and d.scenario_id is not distinct from new.scenario_id and d.evidence->0->>'id'=plan->>'version'
      and d.evidence->0->>'title'='Lumina '||(plan->>'pillar')||' model v1'
   ) then raise exception 'Refresh and select a currently approved model'; end if;
   return new;
 end if;
 if new.scenario_id is distinct from old.scenario_id or new.revision<>old.revision+1 or old.status='Closed' then
   raise exception 'Closed, moved or stale correction';
 end if;
 previous:=(old.evidence->0->>'notes')::jsonb;
 if old.review_state='Pending' then
   if actor=old.reported_by or new.evidence is distinct from old.evidence or new.review_state is null or
      new.review_state not in ('Verified','Returned') or coalesce(length(btrim(new.verification_note)),0) not between 1 and 1500
   then raise exception 'An independent editor and evidence note are required'; end if;
   new.verified_by:=actor; new.verified_at:=now();
   new.status:=case when new.review_state='Verified' then 'Closed' else 'Active' end;
   new.history:=old.history||jsonb_build_object('date',now(),'event',new.review_state||' by '||actor::text||' · '||new.verification_note);
   return new;
 end if;
 if (plan-'reviews') is distinct from (previous-'reviews') or (plan->'reviews')-(-1) is distinct from previous->'reviews'
    or jsonb_array_length(plan->'reviews')<>jsonb_array_length(previous->'reviews')+1 then raise exception 'Append one observation without altering the original'; end if;
 last_result:=plan->'reviews'->-1;
 if jsonb_typeof(last_result->'actual') is distinct from 'number' or nullif(btrim(last_result->>'evidence'),'') is null then raise exception 'Provide a measured result and evidence'; end if;
 hit:=case when (plan->>'baseline')::numeric < (plan->>'target')::numeric then
 (last_result->>'actual')::numeric >= (plan->>'target')::numeric else (last_result->>'actual')::numeric <= (plan->>'target')::numeric end;
 if not hit and (nullif(btrim(last_result->>'next'),'') is null or coalesce((last_result->>'due')::date,current_date)<=current_date) then
   raise exception 'Missed target requires revised intervention and future deadline';
 end if;
 new.reported_by:=actor; new.verified_by:=null; new.verified_at:=null; new.verification_note:=null;
 new.review_state:=case when hit and new.organisation_id is not null then 'Pending' else null end;
 new.status:=case when hit and new.organisation_id is null then 'Closed' else 'Active' end;
 new.history:=old.history||jsonb_build_object('date',now(),'event',case when not hit then 'Retest' when new.review_state='Pending' then 'Awaiting independent review' else 'Reported met' end||' by '||actor::text);
 return new;
end $$;
create trigger lumina_guard_result before insert or update on public.lumina_dossiers
for each row execute function lumina_private.guard_result();

create function lumina_private.sync_correction() returns trigger language plpgsql security invoker set search_path='' as $$
declare plan jsonb:=(new.evidence->0->>'notes')::jsonb;
 deadline date:=coalesce(plan->'reviews'->-1->>'due',plan->>'due')::date;
begin
 if tg_op='INSERT' then
   insert into public.lumina_actions(correction_id,owner_id,organisation_id,scenario_id,title,assignee,due,status,assigned_user_id)
   values(new.id,new.owner_id,new.organisation_id,new.scenario_id,new.name,plan->>'owner',deadline,'Open',(plan->>'assignedUserId')::uuid);
 else
   update public.lumina_actions set due=deadline,status=case when new.status='Closed' then 'Completed' else 'In progress' end,
   revision=revision+1, assigned_user_id=case when lumina_private.valid_assignee(organisation_id,assigned_user_id) then assigned_user_id else null end
   where correction_id=new.id;
   if not found then raise exception 'Linked action unavailable'; end if;
 end if;
 return new;
end $$;
create trigger lumina_sync_correction after insert or update on public.lumina_dossiers
for each row when (new.evidence->0->>'title'='Corrective action v1') execute function lumina_private.sync_correction();

create function lumina_private.guard_linked_action() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if pg_trigger_depth()=1 and (case when tg_op='DELETE' then old.correction_id else new.correction_id end) is not null then
   raise exception 'Update this action through the pillar review';
 end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
create trigger lumina_guard_linked_action before insert or update or delete on public.lumina_actions
for each row execute function lumina_private.guard_linked_action();
