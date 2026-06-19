create table if not exists public.order_email_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null,
  event_type text not null,
  status text,
  recipient_email text,
  resend_email_id text,
  error_message text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists order_email_events_order_event_key
  on public.order_email_events(order_id, event_type);

create index if not exists order_email_events_order_id_idx
  on public.order_email_events(order_id);

create index if not exists order_email_events_user_id_idx
  on public.order_email_events(user_id);
