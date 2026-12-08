create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'customer')),
  created_at timestamptz not null default now()
);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  intro text not null default '',
  season text not null default '',
  chapter text not null default '',
  image_url text not null default '',
  image_alt text not null default '',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections(id),
  category_id uuid not null references public.categories(id),
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  material text not null default '',
  care text not null default '',
  fit text not null default '',
  price_cents integer not null check (price_cents between 100 and 10000000),
  featured boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_collection_idx on public.products(collection_id);
create index products_category_idx on public.products(category_id);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text not null,
  color text,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index product_images_position_idx on public.product_images(product_id, sort_order);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  size text not null,
  color text not null,
  stock integer not null default 0 check (stock >= 0),
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, size, color)
);

create table public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.wishlist_items (
  wishlist_id uuid not null references public.wishlists(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (wishlist_id, product_id)
);
create index wishlist_items_product_idx on public.wishlist_items(product_id);

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.cart_items (
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity integer not null check (quantity between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (cart_id, variant_id)
);
create index cart_items_variant_idx on public.cart_items(variant_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  request_id uuid not null,
  status text not null default 'placed' check (status in ('placed', 'processing', 'shipped', 'cancelled')),
  total_cents integer not null check (total_cents >= 0),
  currency text not null default 'EUR' check (currency = 'EUR'),
  is_demo boolean not null default true check (is_demo),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, request_id)
);
create index orders_customer_recent_idx on public.orders(user_id, created_at desc);
create index orders_recent_idx on public.orders(created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  name text not null,
  size text not null,
  color text not null,
  quantity integer not null check (quantity between 1 and 10),
  unit_price_cents integer not null check (unit_price_cents > 0)
);
create index order_items_order_idx on public.order_items(order_id);
create index order_items_product_idx on public.order_items(product_id);
create index order_items_variant_idx on public.order_items(variant_id);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  street text not null,
  city text not null,
  postal_code text not null,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_owner_idx on public.addresses(user_id);

create table public.journal_articles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 160),
  category text not null default '',
  excerpt text not null default '',
  body text[] not null default array[]::text[],
  image_url text not null default '',
  image_alt text not null default '',
  published_at timestamptz not null default now(),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index journal_published_at_idx on public.journal_articles(published_at desc) where published;

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) between 3 and 254),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'unsubscribed', 'suppressed')),
  token uuid not null unique default gen_random_uuid(),
  consent_at timestamptz not null,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  test_mode boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index newsletter_subscribers_created_idx on public.newsletter_subscribers(created_at desc);

create table public.email_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  subject text not null check (char_length(subject) between 1 and 180),
  body text not null check (char_length(body) between 1 and 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.email_events (
  id uuid primary key default gen_random_uuid(),
  event_id text not null unique,
  email_id text not null,
  campaign_id uuid references public.email_campaigns(id) on delete set null,
  kind text not null,
  test_mode boolean not null default true,
  occurred_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index email_events_email_idx on public.email_events(email_id);
create index email_events_campaign_idx on public.email_events(campaign_id, occurred_at desc);
create index email_events_date_idx on public.email_events(occurred_at desc);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  subject text not null check (char_length(subject) between 1 and 160),
  message text not null check (char_length(message) between 1 and 2000),
  status text not null default 'new' check (status in ('new', 'read', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index contact_messages_created_idx on public.contact_messages(created_at desc);

create table public.email_dispatches (
  email_id text primary key,
  campaign_id uuid references public.email_campaigns(id) on delete set null,
  subscriber_id uuid references public.newsletter_subscribers(id) on delete set null,
  test_mode boolean not null default true,
  created_at timestamptz not null default now()
);
create index email_dispatches_campaign_idx on public.email_dispatches(campaign_id);
create index email_dispatches_subscriber_idx on public.email_dispatches(subscriber_id);

create table private.request_limits (
  key text not null,
  window_start timestamptz not null,
  used integer not null,
  primary key (key, window_start)
);
create index request_limits_expiration_idx on private.request_limits(window_start);

create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'admin'
  );
$$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

create or replace function public.is_admin()
returns boolean language sql stable security invoker set search_path = '' as $$
  select private.is_admin();
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create or replace function private.create_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
revoke all on function private.create_profile() from public;
create trigger velor_user_created after insert on auth.users
  for each row execute function private.create_profile();
insert into public.profiles(id) select id from auth.users on conflict do nothing;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'user_roles', 'collections', 'categories', 'products', 'product_images',
    'product_variants', 'wishlists', 'wishlist_items', 'carts', 'cart_items', 'orders',
    'order_items', 'addresses', 'journal_articles', 'newsletter_subscribers',
    'email_campaigns', 'email_events', 'contact_messages', 'email_dispatches'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from anon, authenticated', table_name);
    execute format('grant all on public.%I to service_role', table_name);
  end loop;
  foreach table_name in array array[
    'profiles', 'collections', 'categories', 'products', 'product_images', 'product_variants',
    'wishlists', 'carts', 'cart_items', 'orders', 'addresses', 'journal_articles',
    'newsletter_subscribers', 'email_campaigns', 'contact_messages'
  ] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function private.touch_updated_at()', table_name);
  end loop;
  foreach table_name in array array[
    'collections', 'categories', 'products', 'product_images',
    'product_variants', 'journal_articles', 'email_campaigns'
  ] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', table_name);
    execute format('create policy admin_manage on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', table_name);
  end loop;
end;
$$;

alter table private.request_limits enable row level security;

grant select on public.collections, public.categories, public.products,
  public.product_images, public.product_variants, public.journal_articles to anon;
create policy read_collections on public.collections for select to anon, authenticated using (published);
create policy read_categories on public.categories for select to anon, authenticated using (published);
create policy read_products on public.products for select to anon, authenticated
  using (published
    and exists (select 1 from public.collections where id = collection_id and published)
    and exists (select 1 from public.categories where id = category_id and published));
create policy read_images on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products where id = product_id));
create policy read_variants on public.product_variants for select to anon, authenticated
  using (published and exists (select 1 from public.products where id = product_id and published));
create policy read_journal on public.journal_articles for select to anon, authenticated
  using (published and published_at <= now());

grant select on public.profiles, public.orders, public.order_items, public.contact_messages,
  public.newsletter_subscribers, public.email_events to authenticated;
grant update(display_name) on public.profiles to authenticated;
grant update(status) on public.orders, public.contact_messages to authenticated;
grant select, insert, update, delete on public.addresses, public.wishlists, public.wishlist_items,
  public.carts, public.cart_items to authenticated;

create policy read_profiles on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy own_profile_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));
create policy own_addresses on public.addresses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_wishlists on public.wishlists for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_wishlist_items on public.wishlist_items for all to authenticated
  using (exists (select 1 from public.wishlists where id = wishlist_id and user_id = (select auth.uid())))
  with check (exists (select 1 from public.wishlists where id = wishlist_id and user_id = (select auth.uid())));
create policy own_carts on public.carts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_cart_items on public.cart_items for all to authenticated
  using (exists (select 1 from public.carts where id = cart_id and user_id = (select auth.uid())))
  with check (exists (select 1 from public.carts where id = cart_id and user_id = (select auth.uid())));
create policy read_orders on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy read_order_lines on public.order_items for select to authenticated
  using (exists (select 1 from public.orders where id = order_id));
create policy admin_order_status on public.orders for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy admin_read_contact on public.contact_messages for select to authenticated using ((select private.is_admin()));
create policy admin_contact_status on public.contact_messages for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy admin_read_subscribers on public.newsletter_subscribers for select to authenticated using ((select private.is_admin()));
create policy admin_read_email_events on public.email_events for select to authenticated using ((select private.is_admin()));

create or replace function private.place_demo_order(request_items jsonb, client_request uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  receipt public.orders%rowtype;
  item jsonb;
  selected record;
  units integer;
  subtotal integer := 0;
  snapshot jsonb := '[]'::jsonb;
begin
  if actor is null then raise exception 'Sign in to save a demo order.'; end if;
  if client_request is null or jsonb_typeof(request_items) is distinct from 'array' then
    raise exception 'Invalid bag.';
  end if;
  if jsonb_array_length(request_items) not between 1 and 20 then raise exception 'Invalid bag.'; end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text, 0));
  select * into receipt from public.orders as o
    where o.user_id = actor and o.request_id = client_request;
  if found then
    return jsonb_build_object('id', receipt.id, 'total_cents', receipt.total_cents,
      'status', receipt.status, 'created_at', receipt.created_at);
  end if;
  if (select count(*) from public.orders where user_id = actor and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many orders. Please try again later.';
  end if;

  for item in select value from jsonb_array_elements(request_items) order by value->>'variant_id' loop
    if coalesce(item->>'variant_id', '') !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      or coalesce(item->>'quantity', '') !~ '^([1-9]|10)$'
      or snapshot @> jsonb_build_array(jsonb_build_object('variant_id', lower(item->>'variant_id'))) then
      raise exception 'Invalid bag item.';
    end if;

    units := (item->>'quantity')::integer;
    select v.id, v.stock, v.size, v.color, p.id as product_id, p.name, p.price_cents
      into selected
      from public.product_variants as v
      join public.products as p on p.id = v.product_id
      join public.collections as c on c.id = p.collection_id
      join public.categories as g on g.id = p.category_id
      where v.id = (item->>'variant_id')::uuid and v.published and p.published and c.published and g.published
      for share of v, p, c, g;
    if not found or selected.stock < units then raise exception 'Some items are no longer available.'; end if;

    subtotal := subtotal + (units * selected.price_cents);
    snapshot := snapshot || jsonb_build_array(jsonb_build_object(
      'variant_id', selected.id, 'product_id', selected.product_id, 'name', selected.name, 'size', selected.size,
      'color', selected.color, 'quantity', units, 'unit_price_cents', selected.price_cents
    ));
  end loop;

  insert into public.orders(user_id, request_id, total_cents)
    values (actor, client_request, subtotal) returning * into receipt;
  insert into public.order_items(order_id, product_id, variant_id, name, size, color, quantity, unit_price_cents)
    select receipt.id, product_id, variant_id, name, size, color, quantity, unit_price_cents
    from jsonb_to_recordset(snapshot)
      as line(product_id uuid, variant_id uuid, name text, size text, color text, quantity integer, unit_price_cents integer);

  return jsonb_build_object('id', receipt.id, 'total_cents', receipt.total_cents,
    'status', receipt.status, 'created_at', receipt.created_at);
end;
$$;
revoke all on function private.place_demo_order(jsonb, uuid) from public;
grant execute on function private.place_demo_order(jsonb, uuid) to authenticated;

create or replace function public.place_demo_order(items jsonb, request_id uuid)
returns jsonb language sql security invoker set search_path = '' as $$
  select private.place_demo_order(items, request_id);
$$;
revoke all on function public.place_demo_order(jsonb, uuid) from public;
grant execute on function public.place_demo_order(jsonb, uuid) to authenticated;

create or replace function public.use_request_slot(counter_key text, allowed integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  current_window timestamptz := to_timestamp(floor(extract(epoch from now()) / 3600) * 3600);
  attempts integer;
begin
  if char_length(counter_key) > 128 or allowed not between 1 and 100 then return false; end if;
  delete from private.request_limits where window_start < current_window - interval '1 day';
  insert into private.request_limits as l(key, window_start, used)
    values (counter_key, current_window, 1)
    on conflict (key, window_start) do update set used = l.used + 1
    where l.used < allowed returning used into attempts;
  return attempts is not null;
end;
$$;
revoke all on function public.use_request_slot(text, integer) from public, anon, authenticated;
grant execute on function public.use_request_slot(text, integer) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('velor-media', 'velor-media', true, 5242880, array['image/avif', 'image/webp', 'image/jpeg', 'image/png'])
  on conflict (id) do nothing;
create policy velor_admin_media on storage.objects for all to authenticated
  using (bucket_id = 'velor-media' and (select private.is_admin()))
  with check (bucket_id = 'velor-media' and (select private.is_admin()));

create or replace function public.admin_report(date_from date, date_to date, selected_campaign uuid default null)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  report jsonb;
begin
  if not public.is_admin() then raise exception 'Administrator access is required.' using errcode = '42501'; end if;
  if date_from is null or date_to is null or date_to < date_from or date_to - date_from > 366 then
    raise exception 'Choose a date range up to one year.';
  end if;

  with eligible_orders as (
    select o.id, o.total_cents, (o.created_at at time zone 'UTC')::date as day
    from public.orders as o
    where o.created_at >= date_from::timestamp at time zone 'UTC'
      and o.created_at < (date_to + 1)::timestamp at time zone 'UTC'
      and o.status <> 'cancelled'
  ), subscribers as (
    select (s.created_at at time zone 'UTC')::date as day, count(*) as new_subscribers
    from public.newsletter_subscribers as s
    where s.created_at >= date_from::timestamp at time zone 'UTC'
      and s.created_at < (date_to + 1)::timestamp at time zone 'UTC'
    group by 1
  ), orders_by_day as (
    select day, count(*) as orders, sum(total_cents) as total_cents from eligible_orders group by day
  ), calendar as (
    select date_from + d as day from generate_series(0, date_to - date_from) as d
  ), totals as (
    select count(*) as orders, coalesce(sum(total_cents), 0) as total_cents from eligible_orders
  ), products as (
    select line.name, coalesce(sum(line.quantity), 0) as units,
      coalesce(sum(line.quantity * line.unit_price_cents), 0) as total_cents
    from public.order_items as line join eligible_orders as o on o.id = line.order_id
    group by line.name order by units desc, line.name limit 15
  ), collections as (
    select coalesce(c.name, 'Archived collection') as name, coalesce(sum(line.quantity), 0) as units,
      coalesce(sum(line.quantity * line.unit_price_cents), 0) as total_cents
    from public.order_items as line join eligible_orders as o on o.id = line.order_id
    left join public.products as p on p.id = line.product_id
    left join public.collections as c on c.id = p.collection_id
    group by 1 order by units desc, 1 limit 15
  ), events as (
    select e.kind, count(distinct e.email_id) as messages
    from public.email_events as e
    where e.occurred_at >= date_from::timestamp at time zone 'UTC'
      and e.occurred_at < (date_to + 1)::timestamp at time zone 'UTC'
      and (selected_campaign is null or e.campaign_id = selected_campaign)
    group by e.kind
  )
  select jsonb_build_object(
    'orders', (select orders from totals),
    'total_cents', (select total_cents from totals),
    'new_subscribers', (select coalesce(sum(new_subscribers), 0) from subscribers),
    'unsubscribed', (select count(*) from public.newsletter_subscribers as s
      where s.unsubscribed_at >= date_from::timestamp at time zone 'UTC'
        and s.unsubscribed_at < (date_to + 1)::timestamp at time zone 'UTC'),
    'products', coalesce((select jsonb_agg(to_jsonb(p)) from products as p), '[]'::jsonb),
    'collections', coalesce((select jsonb_agg(to_jsonb(c)) from collections as c), '[]'::jsonb),
    'events', coalesce((select jsonb_object_agg(kind, messages) from events), '{}'::jsonb),
    'days', coalesce((select jsonb_agg(jsonb_build_object('date', c.day, 'orders', coalesce(o.orders, 0),
      'total_cents', coalesce(o.total_cents, 0), 'new_subscribers', coalesce(s.new_subscribers, 0)) order by c.day)
      from calendar as c left join orders_by_day as o on o.day = c.day left join subscribers as s on s.day = c.day), '[]'::jsonb)
  ) into report;
  return report;
end;
$$;
revoke all on function public.admin_report(date, date, uuid) from public, anon;
grant execute on function public.admin_report(date, date, uuid) to authenticated;


