begin;

do $$
begin
  if has_schema_privilege('anon', 'audit_center', 'USAGE')
    or has_schema_privilege('authenticated', 'audit_center', 'USAGE')
    or has_function_privilege('anon', 'public.audit_center_list_runs(text,text,text,text,date,date,integer)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.audit_center_list_runs(text,text,text,text,date,date,integer)', 'EXECUTE')
    or has_function_privilege('anon', 'public.audit_center_save_run(uuid,uuid,text,text,text,jsonb)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.audit_center_save_run(uuid,uuid,text,text,text,jsonb)', 'EXECUTE')
    or has_table_privilege('service_role', 'audit_center.runs', 'UPDATE,DELETE') then
    raise exception 'Unexpected audit privilege';
  end if;
end
$$;

set local role service_role;
do $$
declare
  test_id uuid := gen_random_uuid();
  actor uuid := gen_random_uuid();
  report jsonb;
begin
  perform public.audit_center_save_run(test_id, actor, 'local', 'aislado', null, '[{"status":"conforme"}]');
  perform public.audit_center_save_run(test_id, actor, 'local', 'aislado', null, '[{"status":"no-conforme"}]');
  report := public.audit_center_list_runs('availability', 'conforme', 'aislado', 'http',
    (now() at time zone 'UTC')::date, (now() at time zone 'UTC')::date, 0);

  if not exists (select from jsonb_array_elements(report->'runs') run where run->>'id' = test_id::text)
     or not exists (select from audit_center.runs where id = test_id and observations = '[{"status":"conforme"}]') then
    raise exception 'Persisted or filtered result does not match';
  end if;

  if exists (select from jsonb_array_elements(
      public.audit_center_list_runs('availability', null, 'produccion', 'http', null, null, 0)->'runs'
    ) run where run->>'id' = test_id::text) then
    raise exception 'Environment filter does not match';
  end if;
end
$$;

rollback;
