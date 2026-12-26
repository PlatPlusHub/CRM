-- A scheduled job that fails as a whole, or stops running, is reported (audit finding A-11).
--
-- public.scheduled_job_findings records an item that a job could not finish. It cannot record a job that failed as a
-- whole or stopped running, because that job wrote nothing. pg_cron already keeps that fact in its own run history, so
-- the existing reader gains two kinds of row from there; no table, no new function, the same columns and the same grants.
--   job_failed   every finished run since the last good one failed; open_items counts them
--   job_silent   no run started within the time its schedule allows, or no run is on record at all
-- An unfamiliar schedule is judged as a daily one; test 231 refuses a job whose schedule form is not covered here.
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
    order by 1, 2;
$function$;

-- pg_cron never clears its run history. One job runs every minute, so the history outgrew the customer data.
-- Seven days is the retention that the Supabase guide for pg_cron shows, and covers every schedule above.
select cron.schedule('job-history-cleanup', '50 0 * * *',
    $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);
