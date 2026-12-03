begin;

create table audit_center.leases (
  check_id text not null,
  observed_environment text not null,
  run_id uuid not null,
  expires_at timestamptz not null,
  primary key (check_id, observed_environment)
);
alter table audit_center.leases enable row level security;
revoke all on audit_center.leases from public, anon, authenticated, service_role;
grant select, insert, update, delete on audit_center.leases to service_role;

create function public.audit_center_start_check(p_check text, p_environment text, p_id uuid)
returns boolean language sql security invoker set search_path = ''
as $$
  with acquired as (
    insert into audit_center.leases (check_id, observed_environment, run_id, expires_at)
    select p_check, p_environment, p_id, clock_timestamp() + interval '55 seconds'
    where p_check in ('access-controls', 'security-controls', 'database-controls')
      and p_environment in ('aislado', 'produccion')
    on conflict (check_id, observed_environment) do update
      set run_id = excluded.run_id, expires_at = excluded.expires_at
      where audit_center.leases.expires_at <= clock_timestamp()
    returning run_id
  )
  select exists (select 1 from acquired);
$$;

create function public.audit_center_save_checks(
  p_id uuid, p_actor uuid, p_check text, p_execution_environment text,
  p_observed_environment text, p_version text, p_observations jsonb
) returns uuid language plpgsql security invoker set search_path = ''
as $$
declare
  v_audit text;
begin
  v_audit := case p_check when 'access-controls' then 'access'
    when 'security-controls' then 'security' when 'database-controls' then 'database' end;
  if v_audit is null then raise exception 'Unknown audit check'; end if;

  insert into audit_center.runs (id, performed_by, audit_id, check_id, source,
    execution_environment, observed_environment, version, observations)
  values (p_id, p_actor, v_audit, p_check, 'multiple', p_execution_environment,
    p_observed_environment, p_version, p_observations)
  on conflict (id) do nothing;
  if not exists (select 1 from audit_center.runs
    where id = p_id and performed_by = p_actor and check_id = p_check and observed_environment = p_observed_environment)
  then raise exception 'Audit request ID unavailable' using errcode = '23505'; end if;

  delete from audit_center.leases
  where check_id = p_check and observed_environment = p_observed_environment and run_id = p_id;
  return p_id;
end;
$$;

create function public.audit_center_list_checks(
  p_audit text, p_status text, p_environment text, p_source text,
  p_from date, p_through date, p_offset integer, p_priority text
) returns jsonb language sql stable security invoker set search_path = ''
as $$
  with filtered as (
    select id, audit_id, check_id, source, execution_environment, observed_environment, version, created_at, observations
    from audit_center.runs
    where (p_audit is null or audit_id = p_audit)
      and (p_environment is null or observed_environment = p_environment)
      and (p_from is null or created_at >= (p_from::timestamp at time zone 'UTC'))
      and (p_through is null or created_at < ((p_through + 1)::timestamp at time zone 'UTC'))
      and exists (
        select 1 from jsonb_array_elements(observations) o
        where (p_status is null or o->>'status' = p_status)
          and (p_source is null or o->>'source' = p_source)
          and (p_priority is null or o->>'priority' = p_priority)
      )
  ), page as (
    select * from filtered order by created_at desc, id desc
    limit 10 offset least(greatest(coalesce(p_offset, 0), 0), 9990)
  )
  select jsonb_build_object('total', (select count(*) from audit_center.runs),
    'filteredTotal', (select count(*) from filtered),
    'runs', coalesce((select jsonb_agg(to_jsonb(page) order by created_at desc, id desc) from page), '[]'::jsonb));
$$;

create function public.audit_center_latest_results(p_audit text, p_environment text)
returns jsonb language sql stable security invoker set search_path = ''
as $$
  with most_recent as (
    select id, created_at, observations from audit_center.runs
    where audit_id = p_audit and observed_environment = p_environment
    order by created_at desc, id desc limit 1
  ), latest_valid as (
    select distinct on (o->>'id', o->>'source', split_part(o->>'scope', ' · ', 1)) o
    from audit_center.runs r cross join lateral jsonb_array_elements(r.observations) o
    where r.audit_id = p_audit and r.observed_environment = p_environment
      and o->>'status' in ('conforme', 'no-conforme', 'parcial') and o ? 'id'
    order by o->>'id', o->>'source', split_part(o->>'scope', ' · ', 1), r.created_at desc, r.id desc
  )
  select jsonb_build_object('latest', (select to_jsonb(most_recent) from most_recent),
    'prior', coalesce((select jsonb_agg(p.o) from (
      select v.o from latest_valid v join most_recent m on true
      where exists (select 1 from jsonb_array_elements(m.observations) n
        where n->>'status' = 'pendiente' and n->>'id' = v.o->>'id'
          and n->>'source' = v.o->>'source'
          and split_part(n->>'scope', ' · ', 1) = split_part(v.o->>'scope', ' · ', 1))
      order by v.o->>'observedAt' desc limit 25
    ) p), '[]'::jsonb));
$$;

revoke all on function public.audit_center_start_check(text,text,uuid) from public, anon, authenticated, service_role;
revoke all on function public.audit_center_save_checks(uuid,uuid,text,text,text,text,jsonb) from public, anon, authenticated, service_role;
revoke all on function public.audit_center_list_checks(text,text,text,text,date,date,integer,text) from public, anon, authenticated, service_role;
revoke all on function public.audit_center_latest_results(text,text) from public, anon, authenticated, service_role;
grant execute on function public.audit_center_start_check(text,text,uuid) to service_role;
grant execute on function public.audit_center_save_checks(uuid,uuid,text,text,text,text,jsonb) to service_role;
grant execute on function public.audit_center_list_checks(text,text,text,text,date,date,integer,text) to service_role;
grant execute on function public.audit_center_latest_results(text,text) to service_role;

commit;
