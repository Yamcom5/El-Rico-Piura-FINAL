begin;

do $$
begin
  if has_function_privilege('anon', 'public.audit_center_start_check(text,text,uuid)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.audit_center_save_checks(uuid,uuid,text,text,text,text,jsonb)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.audit_center_latest_results(text,text)', 'EXECUTE') then
    raise exception 'Unexpected Phase 2 privileges';
  end if;
end
$$;

set local role service_role;
do $$
declare
  first_id uuid := gen_random_uuid();
  second_id uuid := gen_random_uuid();
  actor uuid := gen_random_uuid();
  result jsonb;
begin
  if not public.audit_center_start_check('database-controls', 'aislado', first_id) then
    raise exception 'Could not reserve a run';
  end if;
  if public.audit_center_start_check('database-controls', 'aislado', second_id) then
    raise exception 'Concurrent reservation was accepted';
  end if;
  perform public.audit_center_save_checks(first_id, actor, 'database-controls', 'local', 'aislado', null,
    '[{"id":"control-a","scope":"Ventana · día 1", "source":"postgres","status":"no-conforme","priority":"Alta","observedAt":"2026-01-01"}]');
  if not public.audit_center_start_check('database-controls', 'aislado', second_id) then
    raise exception 'Reservation not released';
  end if;
  perform public.audit_center_save_checks(second_id, actor, 'database-controls', 'local', 'aislado', null,
    '[{"id":"control-a","scope":"Ventana · día 2","source":"postgres","status":"pendiente","observedAt":"2026-01-02"}]');
  -- Runs in a single test transaction share now(); use a deterministic created_at ordering.
  reset role;
  update audit_center.runs set created_at = clock_timestamp() + interval '1 second' where id = second_id;
  set local role service_role;
  result := public.audit_center_latest_results('database', 'aislado');
  if result->'latest'->>'id' <> second_id::text
    or result->'prior'->0->>'status' is distinct from 'no-conforme' then
    raise exception 'Previous evidence was lost: %', result;
  end if;
  result := public.audit_center_list_checks('database','no-conforme','aislado','postgres',null,null,0,'Alta');
  if not exists (select from jsonb_array_elements(result->'runs') x where x->>'id' = first_id::text) then
    raise exception 'History filtering did not return the known run';
  end if;
end
$$;

rollback;
