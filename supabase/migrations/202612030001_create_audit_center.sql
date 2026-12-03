begin;

create schema audit_center;
revoke all on schema audit_center from public, anon, authenticated, service_role;
grant usage on schema audit_center to service_role;

create table audit_center.runs (
  id uuid primary key,
  performed_by uuid not null,
  audit_id text not null,
  check_id text not null,
  source text not null,
  execution_environment text not null check (execution_environment in ('local', 'demo')),
  observed_environment text not null check (observed_environment in ('produccion', 'aislado')),
  version text check (version ~ '^[a-fA-F0-9]{7,40}$'),
  created_at timestamptz not null default now(),
  observations jsonb not null check (
    jsonb_typeof(observations) = 'array' and jsonb_array_length(observations) between 1 and 25
  )
);

create index audit_center_runs_history_idx on audit_center.runs (audit_id, created_at desc, id desc);
alter table audit_center.runs enable row level security;
revoke all on audit_center.runs from public, anon, authenticated, service_role;
grant select, insert on audit_center.runs to service_role;

create function public.audit_center_save_run(
  p_id uuid, p_actor uuid, p_execution_environment text, p_observed_environment text,
  p_version text, p_observations jsonb
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
begin
  insert into audit_center.runs (
    id, performed_by, audit_id, check_id, source, execution_environment, observed_environment, version, observations
  ) values (
    p_id, p_actor, 'availability', 'public-http', 'http', p_execution_environment,
    p_observed_environment, p_version, p_observations
  ) on conflict (id) do nothing;

  if not exists (select 1 from audit_center.runs where id = p_id and performed_by = p_actor) then
    raise exception 'Audit request ID unavailable' using errcode = '23505';
  end if;
  return p_id;
end;
$$;

create function public.audit_center_list_runs(
  p_audit text, p_status text, p_environment text, p_source text,
  p_from date, p_through date, p_offset integer
) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with filtered as (
    select id, audit_id, check_id, source, execution_environment, observed_environment,
           version, created_at, observations
    from audit_center.runs
    where (p_audit is null or audit_id = p_audit)
      and (p_environment is null or observed_environment = p_environment)
      and (p_source is null or source = p_source)
      and (p_from is null or created_at >= (p_from::timestamp at time zone 'UTC'))
      and (p_through is null or created_at < ((p_through + 1)::timestamp at time zone 'UTC'))
      and (p_status is null or exists (
        select 1 from jsonb_array_elements(observations) observation where observation->>'status' = p_status
      ))
  ), page as (
    select * from filtered order by created_at desc, id desc
    limit 10 offset least(greatest(coalesce(p_offset, 0), 0), 9990)
  )
  select jsonb_build_object(
    'total', (select count(*) from audit_center.runs),
    'filteredTotal', (select count(*) from filtered),
    'runs', coalesce((select jsonb_agg(to_jsonb(page) order by created_at desc, id desc) from page), '[]'::jsonb)
  );
$$;

revoke all on function public.audit_center_save_run(uuid, uuid, text, text, text, jsonb) from public, anon, authenticated, service_role;
revoke all on function public.audit_center_list_runs(text, text, text, text, date, date, integer) from public, anon, authenticated, service_role;
grant execute on function public.audit_center_save_run(uuid, uuid, text, text, text, jsonb) to service_role;
grant execute on function public.audit_center_list_runs(text, text, text, text, date, date, integer) to service_role;

commit;
