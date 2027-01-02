-- Run inside a disposable transaction. No fixtures are committed.
begin;
do $test$
declare
 a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); outsider uuid:=gen_random_uuid(); org uuid:=gen_random_uuid();
 m uuid:=gen_random_uuid(); m2 uuid:=gen_random_uuid(); c uuid:=gen_random_uuid(); plan jsonb; blocked boolean;
begin
 insert into auth.users(id) values(a),(b),(outsider);
 insert into public.lumina_organisations(id,owner_id,name) values(org,a,'Rollback test');
 insert into public.lumina_memberships(organisation_id,user_id,role,email) values(org,b,'editor','test@example.invalid');
 perform set_config('request.jwt.claim.sub',a::text,true);
 set local role authenticated;
 insert into public.lumina_dossiers(id,owner_id,organisation_id,name,organization,status,evidence,history)
 select x,a,org,'Pilot','Test','Draft',jsonb_build_array(jsonb_build_object('id',x,'title','Lumina risk model v1')),'[]'::jsonb from unnest(array[m,m2]) as x;
 perform public.lumina_approve_model(m,1,null);
 blocked:=false;
 begin perform public.lumina_approve_model(m2,1,null); exception when others then blocked:=true;end;
 if not blocked then raise exception 'Stale approval accepted'; end if;
 perform public.lumina_approve_model(m2,1,m);
 if (select count(*) from public.lumina_dossiers where id in(m,m2) and status='Active')<>1 then raise exception 'Wrong model count';end if;
 plan:=jsonb_build_object('pillar','risk','version',m2,'baseline',12,'target',9,'owner','Test','action','Repair','assignedUserId',b,'due',current_date+1,'reviews','[]'::jsonb);
 insert into public.lumina_dossiers(id,owner_id,organisation_id,name,organization,status,evidence,history)
 values(c,a,org,'Exercise','Test','Active',jsonb_build_array(jsonb_build_object('title','Corrective action v1','notes',plan::text)),'[]');
 if not exists(select 1 from public.lumina_actions where correction_id=c and assigned_user_id=b) then raise exception 'No assigned task';end if;
 perform set_config('request.jwt.claim.sub',outsider::text,true);
 if exists(select 1 from public.lumina_dossiers where id=c) or exists(select 1 from public.lumina_actions where correction_id=c) then raise exception 'Outsider can see records';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 plan:=jsonb_set(plan,'{reviews}',jsonb_build_array(jsonb_build_object('actual',10,'evidence','Exercise A','next','Repeat','due',current_date+4)));
 update public.lumina_dossiers set evidence=jsonb_set(evidence,'{0,notes}',to_jsonb(plan::text)),revision=revision+1 where id=c;
 if not exists(select 1 from public.lumina_actions where correction_id=c and due=current_date+4 and status='In progress') then raise exception 'Retest failed';end if;
 plan:=jsonb_set(plan,'{reviews}',(plan->'reviews')||jsonb_build_object('actual',8,'evidence','Exercise B','due',current_date+4));
 update public.lumina_dossiers set status='Closed',evidence=jsonb_set(evidence,'{0,notes}',to_jsonb(plan::text)),revision=revision+1 where id=c;
 if not exists(select 1 from public.lumina_dossiers where id=c and review_state='Pending' and status='Active') then raise exception 'Pending review failed';end if;
 blocked:=false;
 begin update public.lumina_dossiers set review_state='Verified',verification_note='self',revision=revision+1 where id=c; exception when others then blocked:=true;end;
 if not blocked then raise exception 'Self review accepted';end if;
 perform set_config('request.jwt.claim.sub',b::text,true);
 update public.lumina_dossiers set review_state='Returned',verification_note='Retest',revision=revision+1 where id=c;
 perform set_config('request.jwt.claim.sub',a::text,true);
 plan:=jsonb_set(plan,'{reviews}',(plan->'reviews')||jsonb_build_object('actual',7,'evidence','Exercise C','due',current_date+4));
 update public.lumina_dossiers set evidence=jsonb_set(evidence,'{0,notes}',to_jsonb(plan::text)),revision=revision+1 where id=c;
 perform set_config('request.jwt.claim.sub',b::text,true);
 update public.lumina_dossiers set review_state='Verified',verification_note='Retest passed',revision=revision+1 where id=c;
 if not exists(select 1 from public.lumina_actions where correction_id=c and status='Completed') then raise exception 'Task failed to close';end if;
 reset role;
end $test$;
rollback;
