-- pgTAP invariant: RLS policies wrap app.current_tenant_id() in a scalar subquery (ARB A1).
-- Wrapping hoists the resolver to an InitPlan (evaluated once per query, not per row). This guard
-- keeps the performance pattern in place as new policies are added; semantics are unchanged.
create extension if not exists pgtap with schema extensions;

begin;
select plan(3);

-- How many EXISTS of a rule do not themselves end with `offset 0`. Quoted text and quoted names are taken out first; each
-- EXISTS is looked at from its own place, so one inside another is counted too. Brackets are matched four levels deep, and
-- what is deeper, or stands in another subquery, does not count as fenced.
create function pg_temp.unfenced(p_rule text) returns integer language plpgsql immutable as $$
declare
  v_in text := '[^()]';
  v_rule text := regexp_replace(p_rule, $q$'(?:[^']|'')*'|"(?:[^"]|"")*"$q$, 'q', 'g');
begin
  for i in 1..4 loop v_in := '(?:[^()]|\(' || v_in || '*\))'; end loop;
  return regexp_count(v_rule, 'EXISTS \(') - regexp_count(v_rule, 'EXISTS (?=\(' || v_in || '*\sOFFSET 0\))');
end $$;

select is(
  (select count(*)::int
     from pg_policies
    where schemaname = 'public'
      and (coalesce(qual, '') || coalesce(with_check, '')) ilike '%current_tenant_id%'
      and (coalesce(qual, '') || coalesce(with_check, '')) not ilike '%select app.current_tenant_id()%'),
  0,
  'Every RLS policy referencing app.current_tenant_id() wraps it in a scalar subquery (InitPlan)');

-- An EXISTS without `offset 0` is planned twice, and the tables it asks ask others: the work doubles at every level.
select is_empty(
  $$select tablename || '.' || policyname from pg_policies
     where schemaname = 'public'
       and pg_temp.unfenced(coalesce(qual, '') || ' ' || coalesce(with_check, '')) <> 0$$,
  'Every EXISTS in a row rule ends with offset 0, so it is planned once');
select is(
  array[pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE ((x.id = y.id) AND (x.k = ( SELECT f() AS f))) OFFSET 0))'),
        pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE (x.id = y.id)))'),
        pg_temp.unfenced('((EXISTS ( SELECT 1 FROM public.a x WHERE (x.id = y.id))) AND (k = ( SELECT b.k FROM public.b LIMIT 1 OFFSET 0)))'),
        pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE (x.k = ( SELECT b.k FROM public.b OFFSET 0))))'),
        pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE (x.k = '') OFFSET 0)''::text)))'),
        pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE ((x."it''s" = y.id) AND (x.k = '') OFFSET 0)''::text))))'),
        pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE (EXISTS ( SELECT 1 FROM public.b z WHERE (z.id = x.id) OFFSET 0)) OFFSET 0))'),
        pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE (EXISTS ( SELECT 1 FROM public.b z WHERE (z.id = x.id))) OFFSET 0))')],
  array[0, 1, 1, 1, 1, 1, 0, 1],
  'and an offset 0 in another subquery or in quoted text is not taken for its own');

select * from finish();
rollback;
