-- Synthetic schema for the isolated observation database only.
create table public.profiles (
  id uuid primary key, role text, is_active boolean
);
create table public.categories (
  id uuid primary key, name text not null unique
);
create table public.products (
  id uuid primary key, category_id uuid references public.categories, name text not null, price numeric not null
);
create table public.addresses (
  id uuid primary key, user_id uuid references public.profiles
);
create table public.pickup_locations (
  id uuid primary key, name text not null
);
create table public.orders (
  id uuid primary key, user_id uuid references public.profiles, address_id uuid references public.addresses,
  pickup_location_id uuid references public.pickup_locations, status text not null,
  subtotal numeric not null, discount numeric not null, delivery_fee numeric not null,
  total numeric not null, created_at timestamptz not null default now()
);
create table public.order_items (
  id uuid primary key, order_id uuid not null references public.orders, product_id uuid not null references public.products,
  quantity integer not null, price_at_purchase numeric not null
);
create table public.payments (
  id uuid primary key, order_id uuid not null references public.orders, amount numeric not null,
  method text not null, status text not null, created_at timestamptz not null default now()
);
create table public.extras (
  id uuid primary key, price numeric not null check (price >= 0), name text not null, is_active boolean not null default true
);
create table public.category_extras (
  category_id uuid references public.categories, extra_id uuid references public.extras,
  max_quantity integer not null check (max_quantity between 1 and 99), unique(category_id, extra_id)
);
create table public.product_extras (
  product_id uuid references public.products, extra_id uuid references public.extras,
  max_quantity integer not null check (max_quantity between 1 and 99), unique(product_id, extra_id)
);
create table public.order_item_extras (
  id uuid primary key default gen_random_uuid(), order_item_id uuid references public.order_items,
  extra_id uuid references public.extras, quantity integer not null check (quantity between 1 and 99),
  price_at_purchase numeric not null
);
create table public.discounts (
  id uuid primary key, type text, value numeric, target_type text, product_id uuid references public.products,
  category_id uuid references public.categories, starts_at date, ends_at date, is_active boolean not null default true
);
create table public.notifications (id uuid primary key);
create table public.order_email_events (id uuid primary key);
create table public.password_reset_codes (id uuid primary key);
create table public.audit_logs (id uuid primary key, user_id uuid references public.profiles, action text not null);

alter table public.profiles enable row level security;
create policy fixture_profile_observer on public.profiles for select to audit_observer using (true);
alter table public.categories enable row level security;
create policy fixture_category_observer on public.categories for select to audit_observer using (true);
alter table public.products enable row level security;
create policy fixture_product_observer on public.products for select to audit_observer using (true);
alter table public.audit_logs enable row level security;
create policy fixture_log_observer on public.audit_logs for select to audit_observer using (true);
alter table public.order_email_events enable row level security;
alter table public.password_reset_codes enable row level security;
grant usage on schema public to audit_observer;
grant select on public.profiles, public.categories, public.products, public.addresses, public.pickup_locations,
  public.orders, public.order_items, public.payments, public.extras, public.category_extras, public.product_extras,
  public.order_item_extras, public.discounts, public.notifications, public.audit_logs to audit_observer;
