-- A scheduled job that is gone or switched off is reported.
--
-- app.scheduled_job_health() judged the jobs pg_cron holds, so a job that was removed left no row to judge and the
-- answer was "healthy". The jobs the product needs are named here once, and each one that is absent is a finding.
-- A migration that adds a job adds its name: test 231 compares this list with pg_cron in both directions.
create function app.required_scheduled_jobs() returns setof text
language sql
immutable
set search_path to ''
as $function$
    values ('document-storage-reconciliation'), ('job-history-cleanup'), ('lead-sla-processor'),
           ('staff-reminders'), ('subscription-lifecycle');
$function$;

revoke execute on function app.required_scheduled_jobs() from public, anon, authenticated;

create or replace function app.scheduled_job_health()
returns table (job_name text, finding_type_code text, open_items bigint, tenants_affected bigint,
               oldest_open_age interval, last_seen_at timestamptz, max_attempts integer)
language sql
stable
security definer
set search_path to ''
as $function$
    with jobs as (
        select j.jobid,
               j.jobname,
               case when j.schedule ~ '^\* \* \* \* \*$'    then interval '15 minutes'
                    when j.schedule ~ '^\d+ \* \* \* \*$'   then interval '3 hours'
                    else interval '26 hours' end                        as allowed,
               max(d.start_time)                                        as last_start,
               max(d.runid) filter (where d.status = 'succeeded')       as last_good
        from cron.job j
        left join cron.job_run_details d on d.jobid = j.jobid
        group by j.jobid, j.jobname, j.schedule
    )
    select f.job_name,
           f.finding_type_code,
           count(*)                            as open_items,
           count(distinct f.tenant_id)         as tenants_affected,
           now() - min(f.first_seen_at)        as oldest_open_age,
           max(f.last_seen_at)                 as last_seen_at,
           max(f.attempt_count)                as max_attempts
    from public.scheduled_job_findings f
    where f.resolved_at is null
    group by f.job_name, f.finding_type_code
    union all
    select j.jobname, 'job_failed', count(*), 0, now() - min(coalesce(d.start_time, d.end_time)),
           max(coalesce(d.end_time, d.start_time)), count(*)::integer
    from jobs j
    join cron.job_run_details d on d.jobid = j.jobid and d.status = 'failed' and d.runid > coalesce(j.last_good, 0)
    group by j.jobid, j.jobname
    union all
    select j.jobname, 'job_silent', 1, 0, now() - j.last_start, j.last_start, 0
    from jobs j
    where j.last_start is null or now() - j.last_start > j.allowed
    union all
    select r.job_name, 'job_missing', 1, 0, null, null, 0
    from app.required_scheduled_jobs() as r (job_name)
    where not exists (select 1 from cron.job j where j.jobname = r.job_name and j.active)
    order by 1, 2;
$function$;
