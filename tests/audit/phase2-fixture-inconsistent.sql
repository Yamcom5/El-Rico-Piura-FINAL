-- Drift seeded only to verify the collector on synthetic data.
alter table public.categories drop constraint categories_name_key;
insert into public.categories values
 ('00000000-0000-4000-8000-000000000021','Entradas sintéticas'),
 ('00000000-0000-4000-8000-000000000022','');
alter table public.products drop constraint products_category_id_fkey;
insert into public.products values
 ('00000000-0000-4000-8000-000000000023','00000000-0000-4000-8000-000000000099','',-5);
insert into public.orders (id,user_id,status,subtotal,discount,delivery_fee,total) values
 ('00000000-0000-4000-8000-000000000024','00000000-0000-4000-8000-000000000001','estado_sintetico',15,0,5,18);
insert into public.order_items values
 ('00000000-0000-4000-8000-000000000025','00000000-0000-4000-8000-000000000024','00000000-0000-4000-8000-000000000023',0,-3);
insert into public.payments (id,order_id,amount,method,status) values
 ('00000000-0000-4000-8000-000000000026','00000000-0000-4000-8000-000000000024',-1,'cash','pending');
grant update (role,is_active) on public.profiles to authenticated;
create policy fixture_edit_profile on public.profiles for update to authenticated using (true) with check (true);
grant insert on public.audit_logs, public.orders, public.order_items, public.payments to authenticated;
create policy fixture_insert_audit_log on public.audit_logs for insert to authenticated with check (true);
create function public.is_admin() returns boolean language sql security definer as $$ select false $$;
