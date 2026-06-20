-- Real pickup locations for "recojo en tienda" + wiring into orders/checkout.
-- Table starts empty: no real location data exists yet, admin fills it via /v2/admin/pickup-locations.

create table if not exists public.pickup_locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  district text not null,
  city text not null,
  latitude double precision,
  longitude double precision,
  phone text,
  opening_hours text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.pickup_locations enable row level security;

create policy "pickup_locations_select_active" on public.pickup_locations
  for select to authenticated
  using (is_active = true);

create policy "pickup_locations_admin_all" on public.pickup_locations
  for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'administrador'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'administrador'));

alter table public.orders
  add column if not exists pickup_location_id uuid references public.pickup_locations(id);

create or replace function public.create_checkout_order(
  p_address_id uuid,
  p_delivery_type text,
  p_payment_method text,
  p_notes text,
  p_items jsonb,
  p_pickup_location_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_order_item_id uuid;
  v_subtotal numeric := 0;
  v_discount numeric := 0;
  v_delivery_fee numeric := 0;
  v_total numeric := 0;
  v_item_count integer := 0;
  v_options text := '';
  v_order_notes text;
  v_address_id uuid := null;
  v_pickup_location_id uuid := null;
  v_district text;
  v_item record;
begin
  if v_user_id is null then
    raise exception 'Debes iniciar sesion.' using errcode = '28000';
  end if;

  if p_delivery_type not in ('delivery', 'pickup') then
    raise exception 'Tipo de entrega invalido.' using errcode = '22023';
  end if;

  if p_payment_method not in ('cash', 'card', 'transfer') then
    raise exception 'Metodo de pago invalido.' using errcode = '22023';
  end if;

  if p_delivery_type = 'delivery' then
    if p_address_id is null then
      raise exception 'Selecciona una direccion.' using errcode = '22023';
    end if;

    select id, lower(trim(district)) into v_address_id, v_district
    from public.addresses
    where id = p_address_id and user_id = v_user_id;

    if v_address_id is null then
      raise exception 'Direccion invalida.' using errcode = '42501';
    end if;

    if v_district not in ('piura', 'castilla', 'veintiseis de octubre', '26 de octubre') then
      raise exception 'La direccion seleccionada esta fuera de nuestra zona de cobertura.' using errcode = '22023';
    end if;

    v_delivery_fee := 5;
  else
    if p_pickup_location_id is null then
      raise exception 'Selecciona un local para recojo.' using errcode = '22023';
    end if;

    select id into v_pickup_location_id
    from public.pickup_locations
    where id = p_pickup_location_id and is_active = true;

    if v_pickup_location_id is null then
      raise exception 'Local de recojo invalido o inactivo.' using errcode = '42501';
    end if;
  end if;

  with normalized_items as (
    select
      ordinality::integer as line_no,
      item->>'productId' as product_id_text,
      nullif(item->>'optionsLabel', '') as options_label,
      (item->>'quantity')::integer as quantity,
      coalesce(item->'extras', '[]'::jsonb) as extras
    from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) with ordinality as item(item, ordinality)
  ), valid_items as (
    select
      line_no,
      product_id_text::uuid as product_id,
      options_label,
      quantity,
      extras
    from normalized_items
    where product_id_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      and quantity between 1 and 99
  ), product_prices as (
    select
      vi.line_no,
      vi.product_id,
      vi.options_label,
      vi.quantity,
      vi.extras,
      p.name,
      p.category_id,
      p.price as original_price,
      coalesce((
        select case d.type
          when 'fixed_amount' then least(d.value, p.price)
          else round(p.price * (least(d.value, 100) / 100), 2)
        end
        from public.discounts d
        where d.is_active = true
          and (d.starts_at is null or d.starts_at <= current_date)
          and (d.ends_at is null or d.ends_at >= current_date)
          and (
            d.target_type = 'global'
            or (d.target_type = 'category' and d.category_id = p.category_id)
            or (d.target_type = 'product' and d.product_id = p.id)
          )
        order by case when d.target_type = 'product' then 1 when d.target_type = 'category' then 2 else 3 end, d.value desc
        limit 1
      ), 0) as unit_discount
    from valid_items vi
    join public.products p on p.id = vi.product_id
    join public.categories c on c.id = p.category_id
    where coalesce(p.is_available, true) = true
      and coalesce(c.is_active, true) = true
  ), extra_prices as (
    select
      pp.line_no,
      coalesce(sum(e.price * greatest(1, least(coalesce(allowed.max_quantity, 99), normalized_extra.quantity))), 0) as extras_unit_total,
      coalesce(string_agg(e.name || ' x' || greatest(1, least(coalesce(allowed.max_quantity, 99), normalized_extra.quantity)), ', '), '') as extras_label
    from product_prices pp
    left join lateral (
      select
        extra_item->>'id' as id_text,
        greatest(1, least(99, coalesce((extra_item->>'quantity')::integer, 1))) as quantity
      from jsonb_array_elements(pp.extras) as extra_item
      where extra_item->>'id' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    ) normalized_extra on true
    left join lateral (
      select extra_id, max(max_quantity) as max_quantity
      from (
        select pe.extra_id, pe.max_quantity
        from public.product_extras pe
        where pe.product_id = pp.product_id and pe.extra_id = normalized_extra.id_text::uuid
        union all
        select ce.extra_id, ce.max_quantity
        from public.category_extras ce
        where ce.category_id = pp.category_id and ce.extra_id = normalized_extra.id_text::uuid
      ) source
      group by extra_id
    ) allowed on true
    left join public.extras e on e.id = allowed.extra_id and e.is_active = true
    group by pp.line_no
  ), priced_items as (
    select
      pp.*,
      ep.extras_unit_total,
      ep.extras_label,
      greatest(pp.original_price - pp.unit_discount, 0) as final_product_price
    from product_prices pp
    join extra_prices ep on ep.line_no = pp.line_no
  )
  select
    coalesce(sum((original_price + extras_unit_total) * quantity), 0),
    coalesce(sum(unit_discount * quantity), 0),
    count(*),
    coalesce(string_agg(case
      when nullif(concat_ws(' | ', options_label, nullif(extras_label, '')), '') is not null
      then name || ': ' || concat_ws(' | ', options_label, nullif(extras_label, ''))
    end, E'\n'), '')
  into v_subtotal, v_discount, v_item_count, v_options
  from priced_items;

  if v_item_count = 0 or v_item_count <> jsonb_array_length(coalesce(p_items, '[]'::jsonb)) then
    raise exception 'El carrito contiene productos invalidos o no disponibles.' using errcode = '22023';
  end if;

  v_total := v_subtotal - v_discount + v_delivery_fee;
  v_order_notes := concat_ws(E'\n\n',
    'Tipo de entrega: ' || case when p_delivery_type = 'delivery' then 'Delivery' else 'Recojo en tienda' end,
    nullif(trim(coalesce(p_notes, '')), ''),
    case when nullif(v_options, '') is not null then 'Opciones:' || E'\n' || v_options end
  );

  insert into public.orders (user_id, address_id, pickup_location_id, status, subtotal, delivery_fee, discount, total, notes)
  values (v_user_id, v_address_id, v_pickup_location_id, 'pending', v_subtotal, v_delivery_fee, v_discount, v_total, nullif(v_order_notes, ''))
  returning id into v_order_id;

  for v_item in
    with submitted as (
      select
        ordinality::integer as line_no,
        (item->>'productId')::uuid as product_id,
        (item->>'quantity')::integer as quantity,
        coalesce(item->'extras', '[]'::jsonb) as extras
      from jsonb_array_elements(p_items) with ordinality as item(item, ordinality)
    )
    select
      s.line_no,
      s.product_id,
      s.quantity,
      s.extras,
      p.category_id,
      p.price,
      coalesce((
        select case d.type
          when 'fixed_amount' then least(d.value, p.price)
          else round(p.price * (least(d.value, 100) / 100), 2)
        end
        from public.discounts d
        where d.is_active = true
          and (d.starts_at is null or d.starts_at <= current_date)
          and (d.ends_at is null or d.ends_at >= current_date)
          and (
            d.target_type = 'global'
            or (d.target_type = 'category' and d.category_id = p.category_id)
            or (d.target_type = 'product' and d.product_id = p.id)
          )
        order by case when d.target_type = 'product' then 1 when d.target_type = 'category' then 2 else 3 end, d.value desc
        limit 1
      ), 0) as unit_discount
    from submitted s
    join public.products p on p.id = s.product_id
    order by s.line_no
  loop
    insert into public.order_items (order_id, product_id, quantity, price_at_purchase)
    values (v_order_id, v_item.product_id, v_item.quantity, greatest(v_item.price - v_item.unit_discount, 0))
    returning id into v_order_item_id;

    insert into public.order_item_extras (order_item_id, extra_id, name, quantity, price_at_purchase)
    select
      v_order_item_id,
      e.id,
      e.name,
      greatest(1, least(allowed.max_quantity, normalized_extra.quantity)),
      e.price
    from (
      select
        extra_item->>'id' as id_text,
        greatest(1, least(99, coalesce((extra_item->>'quantity')::integer, 1))) as quantity
      from jsonb_array_elements(v_item.extras) as extra_item
      where extra_item->>'id' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    ) normalized_extra
    join lateral (
      select extra_id, max(max_quantity) as max_quantity
      from (
        select pe.extra_id, pe.max_quantity
        from public.product_extras pe
        where pe.product_id = v_item.product_id and pe.extra_id = normalized_extra.id_text::uuid
        union all
        select ce.extra_id, ce.max_quantity
        from public.category_extras ce
        where ce.category_id = v_item.category_id and ce.extra_id = normalized_extra.id_text::uuid
      ) source
      group by extra_id
    ) allowed on true
    join public.extras e on e.id = allowed.extra_id and e.is_active = true;
  end loop;

  insert into public.payments (order_id, method, status, amount)
  values (v_order_id, p_payment_method, case when p_payment_method = 'cash' then 'pending' else 'processing' end, v_total);

  insert into public.audit_logs (user_id, action, entity_type, entity_id, changes)
  values (
    v_user_id,
    'order.created',
    'order',
    v_order_id,
    jsonb_build_object(
      'delivery_type', p_delivery_type,
      'payment_method', p_payment_method,
      'subtotal', v_subtotal,
      'discount', v_discount,
      'total', v_total,
      'item_count', v_item_count
    )
  );

  return v_order_id;
end;
$function$;
