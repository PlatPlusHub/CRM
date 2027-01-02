-- pgTAP: a scheduled job that fails as a whole, or stops running, is reported.
--
-- FOUND: public.scheduled_job_health() reported items a job could not finish, and nothing when the job itself failed or
-- stopped. pg_cron's run history held the answer, nobody read it, and nobody cleared it.
--
-- ATTACK-CLASSES: PRIVILEGE STATE
create extension if not exists pgtap with schema extensions;

begin;
select plan(35);

-- The fixture jobs live only in this transaction, so pg_cron never sees them and only the rows below are their history.
select cron.schedule('t231-minute', '* * * * *', 'select 1');
select cron.schedule('t231-hourly', '5 * * * *', 'select 1');
select cron.schedule('t231-daily', '10 0 * * *', 'select 1');

-- pg_cron keeps its run counter to itself, so the fixture rows bring their own numbers, above every real one.
create temporary sequence t231_run start 900000000000;
create function pg_temp.ran(p_job text, p_status text, p_ago interval) returns void language sql as $$
    insert into cron.job_run_details (runid, jobid, database, username, command, status, start_time, end_time)
    select nextval('pg_temp.t231_run'), jobid, current_database(), current_user, command, p_status, now() - p_ago,
           case when p_status in ('succeeded', 'failed') then now() - p_ago end
    from cron.job where jobname = p_job;
$$;
create function pg_temp.said(p_job text) returns text language sql as $$
    select coalesce(string_agg(finding_type_code || ':' || open_items, ',' order by finding_type_code), 'healthy')
    from app.scheduled_job_health() where job_name = p_job;
$$;

-- 1-3. A job with no run on record is not assumed healthy.
select is(pg_temp.said('t231-minute'), 'job_silent:1', 'a job that never ran is reported');
select is((select oldest_open_age from app.scheduled_job_health() where job_name = 't231-minute'), null::interval,
  '...and its age is unknown rather than invented');
select is(pg_temp.said('t231-daily'), 'job_silent:1', 'the same for a daily job');

-- 4-6. Positive control: a good run on time is silence from the reader.
select pg_temp.ran('t231-minute', 'succeeded', '10 minutes'), pg_temp.ran('t231-hourly', 'succeeded', '2 hours'),
       pg_temp.ran('t231-daily', 'succeeded', '25 hours');
select is(pg_temp.said('t231-minute'), 'healthy', 'a minute job that ran 10 minutes ago is healthy');
select is(pg_temp.said('t231-hourly'), 'healthy', 'an hourly job that ran 2 hours ago is healthy');
select is(pg_temp.said('t231-daily'), 'healthy', 'a daily job that ran 25 hours ago is healthy');

-- 7-10. A failure counts from the last good run and clears itself on the next one.
select pg_temp.ran('t231-minute', 'failed', '3 minutes');
select pg_temp.ran('t231-minute', 'failed', '2 minutes');
select is(pg_temp.said('t231-minute'), 'job_failed:2', 'two failed runs since the last good one are reported as two');
select is((select oldest_open_age from app.scheduled_job_health() where job_name = 't231-minute'), interval '3 minutes',
  '...aged from the first of them');
select pg_temp.ran('t231-minute', 'running', '1 minute');
select is(pg_temp.said('t231-minute'), 'job_failed:2', 'a run still in progress does not hide the failures before it');
select pg_temp.ran('t231-minute', 'succeeded', '0 minutes');
select is(pg_temp.said('t231-minute'), 'healthy', 'the next good run clears it');

-- 11-15. A job that stopped, or hangs in one endless run, is late by its own schedule.
update cron.job_run_details set start_time = now() - interval '16 minutes'
 where jobid = (select jobid from cron.job where jobname = 't231-minute');
select is(pg_temp.said('t231-minute'), 'job_silent:1', 'a minute job last started 16 minutes ago is reported');
select pg_temp.ran('t231-minute', 'succeeded', '1 minute');
select is(pg_temp.said('t231-minute'), 'healthy', '...and is judged by its latest start, not its first');
select pg_temp.ran('t231-hourly', 'running', '4 hours');
update cron.job_run_details set start_time = now() - interval '5 hours'
 where jobid = (select jobid from cron.job where jobname = 't231-hourly') and status = 'succeeded';
select is(pg_temp.said('t231-hourly'), 'job_silent:1', 'an hourly job hanging for 4 hours is reported');
select pg_temp.ran('t231-daily', 'failed', '1 hour');
select is(pg_temp.said('t231-daily'), 'job_failed:1', 'a daily job that ran on time but failed is a failure, not a silence');
select cron.schedule('t231-daily-late', '20 0 * * *', 'select 1');
select pg_temp.ran('t231-daily-late', 'succeeded', '27 hours');
select is(pg_temp.said('t231-daily-late'), 'job_silent:1', 'a daily job last started 27 hours ago is reported');

-- 16-19. A job that never succeeded is reported too, and a run with a missing time is still dated by the other one.
select cron.schedule('t231-broken', '* * * * *', 'select 1');
create function pg_temp.broke(p_start interval, p_end interval) returns void language sql as $$
    insert into cron.job_run_details (runid, jobid, database, username, command, status, start_time, end_time)
    select nextval('pg_temp.t231_run'), jobid, current_database(), current_user, command, 'failed', now() - p_start, now() - p_end
    from cron.job where jobname = 't231-broken';
$$;
create function pg_temp.broken() returns table (open_items bigint, oldest interval, seen interval) language sql as $$
    select open_items, oldest_open_age, now() - last_seen_at from app.scheduled_job_health()
    where job_name = 't231-broken' and finding_type_code = 'job_failed';
$$;
select pg_temp.broke('4 minutes', '2 minutes');
select is((select open_items from pg_temp.broken()), 1::bigint, 'a job whose every run failed is reported');
select is((select seen from pg_temp.broken()), interval '2 minutes', '...last seen when the run ended, not when it began');
select pg_temp.broke(null, '9 minutes');
select is((select oldest from pg_temp.broken()), interval '9 minutes', 'a failure that never started is aged from its end');
select pg_temp.broke('1 minute', null);
select is((select seen from pg_temp.broken()), interval '1 minute', 'a failure with no end is last seen at its start');

-- 20-22. An open item is reported beside the whole-job rows, in job order, until it is resolved.
insert into public.scheduled_job_findings (job_name, finding_type_code) values ('t231-item', 'item_failed');
select is((select array_agg(h.job_name || ':' || h.finding_type_code order by h.n)
             from app.scheduled_job_health() with ordinality
               as h (job_name, finding_type_code, open_items, tenants, age, seen, attempts, n)
            where h.job_name like 't231-%'),
  array['t231-broken:job_failed', 't231-daily:job_failed', 't231-daily-late:job_silent', 't231-hourly:job_silent',
        't231-item:item_failed'], 'the rows come in job order whatever their kind');
select is(pg_temp.said('t231-item'), 'item_failed:1', 'an open item is reported');
update public.scheduled_job_findings set resolved_at = now() where job_name = 't231-item';
select is(pg_temp.said('t231-item'), 'healthy', '...and a resolved one is not');

-- 23. Every job of the product has a schedule form the reader knows.
select is((select count(*)::int from cron.job
            where jobname not like 't231-%' and schedule !~ '^(\*|\d+) \* \* \* \*$' and schedule !~ '^\d+ \d+ \* \* \*$'),
  0, 'every scheduled job is every-minute, hourly or daily, the three forms the reader judges');

-- 24-26. The history is cleared after seven days and not before.
select is((select schedule from cron.job where jobname = 'job-history-cleanup'), '50 0 * * *', 'the cleanup is scheduled daily');
select pg_temp.ran('t231-daily', 'succeeded', '8 days');
select pg_temp.ran('t231-daily', 'succeeded', '6 days');
do $$ begin execute (select command from cron.job where jobname = 'job-history-cleanup'); end $$;
select is((select count(*)::int from cron.job_run_details where end_time < now() - interval '7 days'), 0,
  'the cleanup removes runs older than seven days');
select is((select count(*)::int from cron.job_run_details d join cron.job j using (jobid)
            where j.jobname = 't231-daily'), 3, '...and keeps the newer ones');

-- 27-29. The boundary is unchanged: the platform reads it, a tenant and a visitor do not.
select pg_temp.ran('t231-daily', 'failed', '0 minutes');
set local role service_role;
select isnt_empty($$select 1 from public.scheduled_job_health() where job_name = 't231-daily'$$,
  'the platform role reads whole-job rows through the public wrapper');
set local role authenticated;
select throws_ok('select * from public.scheduled_job_health()', '42501', null, 'a signed-in tenant user cannot');
set local role anon;
select throws_ok('select * from public.scheduled_job_health()', '42501', null, 'a visitor cannot');
reset role;

-- 30-35. A job that is gone or switched off leaves no history to judge, so its absence is the finding.
select set_eq('select app.required_scheduled_jobs()', $$select jobname from cron.job where jobname not like 't231-%'$$,
  'the list of required jobs is exactly what the product schedules');
select is((select count(*)::int from app.scheduled_job_health() where finding_type_code = 'job_missing'), 0,
  'with every job in place nothing is missing');
select cron.unschedule('staff-reminders');
select is(pg_temp.said('staff-reminders'), 'job_missing:1', 'a job that was removed is reported');
select cron.alter_job((select jobid from cron.job where jobname = 'subscription-lifecycle'), active := false);
select isnt_empty($$select 1 from app.scheduled_job_health() where job_name = 'subscription-lifecycle' and finding_type_code = 'job_missing'$$,
  'and so is a job that was switched off');
select is((select count(*)::int from app.scheduled_job_health() where finding_type_code = 'job_missing'), 2,
  'the jobs still in place are not');
select ok(not has_function_privilege('authenticated', 'app.required_scheduled_jobs()', 'execute')
          and not has_function_privilege('anon', 'app.required_scheduled_jobs()', 'execute'), 'the list is not a tenant''s to read');

select * from finish();
rollback;
