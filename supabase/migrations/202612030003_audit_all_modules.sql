begin;

-- Extends only the audit_center RPC contract. Existing business objects stay untouched.
create or replace function public.audit_center_start_check(p_check text, p_environment text, p_id uuid)
returns boolean language sql security invoker set search_path = ''
as $$
  with acquired as (
    insert into audit_center.leases (check_id, observed_environment, run_id, expires_at)
    select p_check, p_environment, p_id, clock_timestamp() + interval '55 seconds'
    where p_check in (
      'access-controls', 'security-controls', 'database-controls',
      'log-controls', 'change-controls', 'integrity-controls',
      'compliance-controls', 'performance-controls', 'backup-controls'
    ) and p_environment in ('aislado', 'produccion')
    on conflict (check_id, observed_environment) do update
      set run_id = excluded.run_id, expires_at = excluded.expires_at
      where audit_center.leases.expires_at <= clock_timestamp()
    returning run_id
  )
  select exists (select 1 from acquired);
$$;

create or replace function public.audit_center_save_checks(
  p_id uuid, p_actor uuid, p_check text, p_execution_environment text,
  p_observed_environment text, p_version text, p_observations jsonb
) returns uuid language plpgsql security invoker set search_path = ''
as $$
declare
  v_audit text;
begin
  v_audit := case p_check
    when 'access-controls' then 'access'
    when 'security-controls' then 'security'
    when 'database-controls' then 'database'
    when 'log-controls' then 'logs'
    when 'change-controls' then 'changes'
    when 'integrity-controls' then 'integrity'
    when 'compliance-controls' then 'compliance'
    when 'performance-controls' then 'performance'
    when 'backup-controls' then 'backup'
  end;
  if v_audit is null then raise exception 'Unknown audit check'; end if;

  insert into audit_center.runs (id, performed_by, audit_id, check_id, source,
    execution_environment, observed_environment, version, observations)
  values (p_id, p_actor, v_audit, p_check, 'multiple', p_execution_environment,
    p_observed_environment, p_version, p_observations)
  on conflict (id) do nothing;
  if not exists (select 1 from audit_center.runs
    where id = p_id and performed_by = p_actor and check_id = p_check
      and observed_environment = p_observed_environment)
  then raise exception 'Audit request ID unavailable' using errcode = '23505'; end if;

  delete from audit_center.leases
  where check_id = p_check and observed_environment = p_observed_environment and run_id = p_id;
  return p_id;
end;
$$;

-- Grants from 202612030002 remain scoped to service_role and unchanged.
commit;
