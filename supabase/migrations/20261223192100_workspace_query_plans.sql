-- Preserve roles and predicates. Resolve the user once per statement.
create index lumina_inviter_idx on public.lumina_invitations(invited_by);
create index lumina_redeemer_idx on public.lumina_invitations(redeemed_by);
create index lumina_org_owner_idx on public.lumina_organisations(owner_id);
alter policy "Scoped actions create" on public.lumina_actions
 with check (((owner_id = (select auth.uid())) AND lumina_private.can_write(organisation_id, owner_id) AND lumina_private.valid_assignee(organisation_id, assigned_user_id)));
alter policy "Scoped actions delete" on public.lumina_actions
 using (
CASE
    WHEN (organisation_id IS NULL) THEN (owner_id = (select auth.uid()))
    ELSE (lumina_private.org_role(organisation_id) = ANY (ARRAY['owner'::text, 'admin'::text]))
END);
alter policy "Scoped dossiers create" on public.lumina_dossiers
 with check (((owner_id = (select auth.uid())) AND lumina_private.can_write(organisation_id, owner_id)));
alter policy "Scoped dossiers delete" on public.lumina_dossiers
 using (
CASE
    WHEN (organisation_id IS NULL) THEN (owner_id = (select auth.uid()))
    ELSE (lumina_private.org_role(organisation_id) = ANY (ARRAY['owner'::text, 'admin'::text]))
END);
alter policy "Managers issue invitations" on public.lumina_invitations
 with check (((invited_by = (select auth.uid())) AND (redeemed_at IS NULL) AND (redeemed_by IS NULL) AND (expires_at > now()) AND (expires_at <= (now() + '7 days 00:01:00'::interval)) AND ((lumina_private.org_role(organisation_id) = 'owner'::text) OR ((lumina_private.org_role(organisation_id) = 'admin'::text) AND (role = ANY (ARRAY['editor'::text, 'viewer'::text]))))));
alter policy "Manage team roles" on public.lumina_memberships
 using (((user_id <> (select auth.uid())) AND ((lumina_private.org_role(organisation_id) = 'owner'::text) OR ((lumina_private.org_role(organisation_id) = 'admin'::text) AND (role = ANY (ARRAY['editor'::text, 'viewer'::text]))))))
 with check (((user_id <> (select auth.uid())) AND ((lumina_private.org_role(organisation_id) = 'owner'::text) OR ((lumina_private.org_role(organisation_id) = 'admin'::text) AND (role = ANY (ARRAY['editor'::text, 'viewer'::text]))))));
alter policy "Remove team members" on public.lumina_memberships
 using (((user_id = (select auth.uid())) OR (lumina_private.org_role(organisation_id) = 'owner'::text) OR ((lumina_private.org_role(organisation_id) = 'admin'::text) AND (role = ANY (ARRAY['editor'::text, 'viewer'::text])))));
alter policy "Mark personal action notifications read" on public.lumina_notifications
 using (((recipient_id = (select auth.uid())) AND (EXISTS ( SELECT 1
   FROM public.lumina_actions a
  WHERE (a.id = lumina_notifications.action_id)))))
 with check (((recipient_id = (select auth.uid())) AND (EXISTS ( SELECT 1
   FROM public.lumina_actions a
  WHERE (a.id = lumina_notifications.action_id)))));
alter policy "Read personal action notifications" on public.lumina_notifications
 using (((recipient_id = (select auth.uid())) AND (EXISTS ( SELECT 1
   FROM public.lumina_actions a
  WHERE (a.id = lumina_notifications.action_id)))));
alter policy "Create own organisation" on public.lumina_organisations
 with check ((owner_id = (select auth.uid())));
alter policy "Team visible to members" on public.lumina_organisations
 using (((owner_id = (select auth.uid())) OR (lumina_private.org_role(id) IS NOT NULL)));
alter policy "Scoped scenarios create" on public.lumina_scenarios
 with check (((owner_id = (select auth.uid())) AND lumina_private.can_write(organisation_id, owner_id)));
alter policy "Scoped scenarios delete" on public.lumina_scenarios
 using (
CASE
    WHEN (organisation_id IS NULL) THEN (owner_id = (select auth.uid()))
    ELSE (lumina_private.org_role(organisation_id) = ANY (ARRAY['owner'::text, 'admin'::text]))
END);
