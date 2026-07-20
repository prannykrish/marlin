-- Nightly sweep of the cloud mirror tables, so real-account test runs never
-- pile up in the dashboard. (The shared demo account never writes to the
-- cloud at all, and the on-device day reseeds itself — see src/lib/db.ts.)
--
-- Run once in the SQL editor (or via management API). For an immediate
-- manual reset, use: npm run demo:reset

create extension if not exists pg_cron;

create or replace function public.reset_demo_mirror()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.tasks;
  delete from public.readings;
  delete from public.photos;
  delete from public.issues;
  delete from public.jobs;
end;
$$;

select cron.unschedule('reset-demo-mirror')
  where exists (select 1 from cron.job where jobname = 'reset-demo-mirror');
select cron.schedule('reset-demo-mirror', '0 9 * * *', $$select public.reset_demo_mirror();$$);
-- 09:00 UTC = 3–4am Central, well outside pitch hours.
