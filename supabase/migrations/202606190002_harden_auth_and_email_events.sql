create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  insert into public.profiles (
    id,
    first_name,
    last_name,
    role
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'first_name', null),
    coalesce(new.raw_user_meta_data ->> 'last_name', null),
    'cliente'
  )
  on conflict (id) do nothing;

  return new;
end;
$function$;

alter table if exists public.order_email_events enable row level security;

alter table if exists public.password_reset_codes enable row level security;

drop policy if exists password_reset_codes_insert on public.password_reset_codes;
drop policy if exists password_reset_codes_select on public.password_reset_codes;
drop policy if exists password_reset_codes_update on public.password_reset_codes;
