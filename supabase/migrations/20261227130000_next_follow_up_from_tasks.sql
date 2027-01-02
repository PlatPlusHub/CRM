-- The next follow-up of a lead is the earliest open task on it that the reader may see.
-- The column leads.next_follow_up_at has no writer in any function or screen; it stays as it is and the screens stop reading it.
-- One view with the reader's own rights, so the list can be filtered, sorted and paged by it. The tasks are grouped once:
-- a date worked out lead by lead would check the reader's access again for every lead.
-- Forward only: one view and one index.

create index tasks_lead_due_idx on public.tasks (tenant_id, related_entity_id, due_at)
    where related_entity_type = 'lead' and not is_archived;

create view public.leads_with_follow_up
with (security_invoker = true)
as
select l.id, l.tenant_id, l.branch_id, l.department_id, l.customer_id, l.assigned_user_id,
       l.title, l.lead_status_code, l.lead_source_code, l.priority_code, l.closure_reason_code,
       l.requested_service_type_code, l.expected_value, l.customer_name_snapshot, l.customer_phone_snapshot,
       l.last_contact_at, l.created_at, l.updated_at, l.closed_at, l.is_archived, l.attribution_click_id,
       f.follow_up_due_at
from public.leads l
left join (
    select t.tenant_id, t.related_entity_id, min(t.due_at) as follow_up_due_at
    from public.tasks t
    where t.related_entity_type = 'lead'
      and not t.is_archived
      and t.task_status_code not in ('completed', 'cancelled')
    group by t.tenant_id, t.related_entity_id
) f on f.tenant_id = l.tenant_id and f.related_entity_id = l.id;

comment on view public.leads_with_follow_up is
    'Leads as the reader may see them, with the date of the earliest open task on each among the tasks the reader may see.';

revoke all on public.leads_with_follow_up from public, anon, authenticated;
grant select on public.leads_with_follow_up to authenticated;
