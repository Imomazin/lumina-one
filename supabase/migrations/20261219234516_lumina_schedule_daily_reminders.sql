alter policy "Team visible to members" on public.lumina_organisations using (owner_id=auth.uid() or lumina_private.org_role(id) is not null);
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;
select cron.schedule('lumina-due-date-notifications','0 8 * * *','select lumina_private.generate_notifications();');