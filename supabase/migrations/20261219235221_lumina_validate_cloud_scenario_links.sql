alter table public.lumina_scenarios add constraint lumina_scenario_required_fields check (
 snapshot ?& array['id','name','objective','timeHorizon','assumptions','createdAt','updatedAt','status']
 and jsonb_typeof(snapshot->'name')='string'
 and jsonb_typeof(snapshot->'objective')='string'
 and jsonb_typeof(snapshot->'timeHorizon')='number'
 and case when jsonb_typeof(snapshot->'timeHorizon')='number' then (snapshot->>'timeHorizon')::numeric between 1 and 100 else false end
 and jsonb_typeof(snapshot->'createdAt')='string' and jsonb_typeof(snapshot->'updatedAt')='string'
 and snapshot->>'status' in ('draft','active','archived')
 and not jsonb_path_exists(snapshot,'$.assumptions[*] ? (@.type() != "string")')
);
create function lumina_private.check_scenario_scope() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.scenario_id is not null and (tg_op='INSERT' or new.scenario_id is distinct from old.scenario_id) then
 if not exists(select 1 from public.lumina_scenarios s where s.id::text=new.scenario_id and s.organisation_id is not distinct from new.organisation_id and (new.organisation_id is not null or s.owner_id=new.owner_id)) then
 raise exception 'The cloud scenario must belong to this workspace' using errcode='23514';
 end if;
 end if;
 return new;
end $$;
revoke all on function lumina_private.check_scenario_scope() from public,anon,authenticated;
grant execute on function lumina_private.check_scenario_scope() to authenticated;
create trigger lumina_dossier_scenario_scope before insert or update of scenario_id on public.lumina_dossiers for each row execute function lumina_private.check_scenario_scope();
create trigger lumina_action_scenario_scope before insert or update of scenario_id on public.lumina_actions for each row execute function lumina_private.check_scenario_scope();