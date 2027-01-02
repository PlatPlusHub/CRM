-- A row rule is planned once: each question it asks another table is planned one time, not twice at every level.
--
-- FOUND / MEASURED (local, f1bfe03): a rule asks another table with `exists (select 1 from t where t.id = ...)`, and that
-- table's own rule asks the next one. For such an EXISTS PostgreSQL makes two plans, one by row and one by hash, and later
-- keeps one (make_subplan in the PostgreSQL 17 source, subselect.c), so the work doubles with every table in the chain.
-- Planning one read by id took 72 MB for an event, 48 MB for a document version and 24 MB for a document. The first save of
-- a document on a new connection took 0.7 to 1.5 seconds, a connection grew to 300 to 430 MB, and in a full browser run
-- saves and the agenda met the 8 second limit.
--
-- THE SHAPE. Each of these EXISTS gets `offset 0`, as app.item_financials did in 20261206100000. It leaves out no row, so
-- every answer stays the same; it only stops the second plan. Every lookup is by the first column of an index.
-- The change is made from the rules as they stand and checks itself: 34 rules, each equal to its old text but for the
-- added words, or nothing is changed.
--
-- DERIVED (same data): 8, 4 and 4 MB; the first save 0.06 seconds; lists of 40, 2,000 and 10,000 documents show the same
-- rows in the same time or less. NOT CHANGED: who sees what, roles, grants, functions, and the rules on storage.objects,
-- which ask one question each. Forward only.
do $migration$
declare
  v_ask constant text := '(EXISTS \( SELECT 1\s+FROM [\w.]+ \w+\s+WHERE \((?:[^()]|\([^()]*\))*\))\)';
  v_path text := current_setting('search_path');
  v_rule record;
  v_text text[];
  v_old text[];
  v_done int := 0;
begin
  -- With an empty path every table in a rule's text carries its schema.
  perform set_config('search_path', '', true);
  for v_rule in
    select p.oid, p.polname, c.oid::regclass as tbl
      from pg_policy p join pg_class c on c.oid = p.polrelid
     where c.relnamespace = 'public'::regnamespace
       and concat(pg_get_expr(p.polqual, p.polrelid), pg_get_expr(p.polwithcheck, p.polrelid)) like '%EXISTS (%'
     order by c.relname, p.polname
  loop
    -- Quoted text that looks like a question is data, not a question: such a rule needs a hand-written change.
    select array[pg_get_expr(polqual, polrelid), pg_get_expr(polwithcheck, polrelid)] into v_text from pg_policy where oid = v_rule.oid;
    if exists (select 1 from regexp_matches(concat_ws(' ', v_text[1], v_text[2]), '''(?:[^'']|'''')*''', 'g') q where q[1] ~ 'EXISTS|OFFSET') then
      raise exception 'the row rule % on % holds quoted text that looks like a question; nothing was changed', v_rule.polname, v_rule.tbl;
    end if;
    -- Round 1 stores the rule's own text again, because PostgreSQL writes ((a or b) or c) back as (a or b or c); round 2 adds the words.
    for v_round in 1..2 loop
      select array[pg_get_expr(polqual, polrelid), pg_get_expr(polwithcheck, polrelid)] into v_text from pg_policy where oid = v_rule.oid;
      if v_round = 2 then
        v_old := v_text;
        v_text := array[regexp_replace(v_text[1], v_ask, '\1 OFFSET 0)', 'g'), regexp_replace(v_text[2], v_ask, '\1 OFFSET 0)', 'g')];
      end if;
      execute format('alter policy %I on %s', v_rule.polname, v_rule.tbl)
        || coalesce(' using (' || v_text[1] || ')', '') || coalesce(' with check (' || v_text[2] || ')', '');
    end loop;
    select array[pg_get_expr(polqual, polrelid), pg_get_expr(polwithcheck, polrelid)] into v_text from pg_policy where oid = v_rule.oid;
    if array[regexp_replace(v_text[1], '\s+OFFSET 0\)', ')', 'g'), regexp_replace(v_text[2], '\s+OFFSET 0\)', ')', 'g')] is distinct from v_old
       or regexp_count(concat(v_text[1], v_text[2]), 'EXISTS \(') <> regexp_count(concat(v_text[1], v_text[2]), '\sOFFSET 0\)') then
      raise exception 'the row rule % on % would change by more than offset 0; nothing was changed', v_rule.polname, v_rule.tbl;
    end if;
    v_done := v_done + 1;
  end loop;
  if v_done <> 34 then raise exception 'expected 34 row rules that ask another table, found %; nothing was changed', v_done; end if;
  perform set_config('search_path', v_path, true);
end
$migration$;
