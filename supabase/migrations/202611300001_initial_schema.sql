-- Initial schema for NODEHAUS Plant Propagation SaaS
-- Follows Supabase RLS & Postgres Best Practices:
-- 1) RLS enabled on every public table
-- 2) (select auth.uid()) wrapped in SELECT and combined with TO authenticated
-- 3) Foreign keys and RLS predicate columns indexed
-- 4) Authoritative server-side order pricing & stock decrement inside RPC

create extension if not exists pgcrypto;

create sequence if not exists public.order_number_seq start 26100;

-- Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  business_name text,
  role text not null default 'client' check (role in ('client', 'nursery_admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- User settings & workspace modes
create table if not exists public.user_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  operating_mode text not null default 'collector' check (operating_mode in ('collector', 'wholesale')),
  theme_mode text not null default 'obsidian' check (theme_mode in ('obsidian', 'high_contrast', 'botanical_slate', 'daylight')),
  density_mode text not null default 'airy' check (density_mode in ('airy', 'compact')),
  frost_guard_enabled boolean not null default true,
  frost_threshold_f int not null default 38 check (frost_threshold_f between 20 and 65),
  auto_thermal_pack boolean not null default true,
  min_rooting_threshold text not null default 'rooting' check (min_rooting_threshold in ('callusing', 'rooting', 'acclimated')),
  notify_stage_changes boolean not null default true,
  notify_restocks boolean not null default true,
  nursery_simulator_mode boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.user_settings enable row level security;

create policy "user_settings_select_own"
  on public.user_settings for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_settings_insert_own"
  on public.user_settings for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_settings_update_own"
  on public.user_settings for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Shipping addresses
create table if not exists public.shipping_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null,
  recipient_name text not null,
  line1 text not null,
  line2 text,
  city text not null,
  state text not null,
  postal_code text not null,
  country text not null default 'United States',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists shipping_addresses_user_id_idx
  on public.shipping_addresses (user_id);

alter table public.shipping_addresses enable row level security;

create policy "shipping_addresses_select_own"
  on public.shipping_addresses for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "shipping_addresses_insert_own"
  on public.shipping_addresses for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "shipping_addresses_update_own"
  on public.shipping_addresses for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "shipping_addresses_delete_own"
  on public.shipping_addresses for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Catalog specimens (publicly readable active items, never writable by clients)
create table if not exists public.specimens (
  id text primary key,
  slug text not null unique,
  sku text not null unique,
  name text not null,
  botanical_name text not null,
  genus text not null check (genus in ('Monstera', 'Philodendron', 'Anthurium', 'Alocasia')),
  cultivar_tier text not null check (cultivar_tier in ('Ultra Rare', 'Collector', 'Lab Release')),
  rooting_medium text not null check (rooting_medium in ('Sphagnum Moss', 'Water Culture', 'Bio-Agar Gel', 'Perlite / LECA')),
  stage_available text not null,
  price_cents int not null check (price_cents > 0),
  compare_at_cents int,
  rating numeric(2, 1) not null default 5.0,
  stock_qty int not null default 0 check (stock_qty >= 0),
  image_url text not null,
  badge_text text,
  is_bestseller boolean not null default false,
  humidity_target_pct int not null default 80,
  temp_range_f text not null default '72–79°F',
  estimated_root_days int not null default 14,
  acclimation_notes text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.specimens enable row level security;

create policy "specimens_public_read"
  on public.specimens for select
  to anon, authenticated
  using (is_active = true);

-- Saved specimens (wishlist + restock alert preference)
create table if not exists public.saved_specimens (
  user_id uuid not null references public.profiles(id) on delete cascade,
  specimen_id text not null references public.specimens(id) on delete cascade,
  restock_alert boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, specimen_id)
);

create index if not exists saved_specimens_specimen_id_idx
  on public.saved_specimens (specimen_id);

alter table public.saved_specimens enable row level security;

create policy "saved_specimens_select_own"
  on public.saved_specimens for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "saved_specimens_insert_own"
  on public.saved_specimens for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "saved_specimens_update_own"
  on public.saved_specimens for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "saved_specimens_delete_own"
  on public.saved_specimens for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  customer_name text not null,
  operating_mode text not null check (operating_mode in ('collector', 'wholesale')),
  status text not null check (status in ('harvested', 'callusing', 'rooting', 'acclimating', 'ready_to_ship', 'shipped', 'delivered', 'cancelled')),
  progress_pct int not null check (progress_pct between 0 and 100),
  thermal_protection text not null check (thermal_protection in ('auto_weather_guard', 'heat_pack_72h', 'cold_gel_pack', 'none')),
  frost_hold_active boolean not null default false,
  delivery_window text not null check (delivery_window in ('Standard Thermal (2-Day)', 'Overnight Priority', 'Weekend Hold')),
  shipping_address jsonb not null,
  notes text,
  subtotal_cents int not null check (subtotal_cents >= 0),
  shipping_cents int not null check (shipping_cents >= 0),
  total_cents int not null check (total_cents >= 0),
  estimated_ship_date timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_user_id_created_at_idx
  on public.orders (user_id, created_at desc);

alter table public.orders enable row level security;

create policy "orders_select_own"
  on public.orders for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Order items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  specimen_id text not null references public.specimens(id),
  specimen_name text not null,
  genus text not null,
  image_url text not null,
  quantity int not null check (quantity > 0),
  node_grade text not null,
  rooting_medium text not null,
  unit_price_cents int not null check (unit_price_cents >= 0)
);

create index if not exists order_items_order_id_idx
  on public.order_items (order_id);

create index if not exists order_items_specimen_id_idx
  on public.order_items (specimen_id);

alter table public.order_items enable row level security;

create policy "order_items_select_own"
  on public.order_items for select
  to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = (select auth.uid())
    )
  );

-- Order propagation chamber events
create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  stage text not null,
  title text not null,
  notes text not null,
  humidity_pct int not null,
  chamber_temp_f int not null,
  root_length_mm int not null,
  recorded_at timestamptz not null default now()
);

create index if not exists order_events_order_id_recorded_at_idx
  on public.order_events (order_id, recorded_at asc);

alter table public.order_events enable row level security;

create policy "order_events_select_own"
  on public.order_events for select
  to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = (select auth.uid())
    )
  );

-- Explicit minimal grants for exposed Data API roles
grant usage on schema public to anon, authenticated;
grant select on public.specimens to anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, business_name, updated_at) on public.profiles to authenticated;
grant select, insert, update on public.user_settings to authenticated;
grant select, insert, update, delete on public.shipping_addresses to authenticated;
grant select, insert, update, delete on public.saved_specimens to authenticated;
grant select on public.orders, public.order_items, public.order_events to authenticated;

-- Automatically bootstrap profile, settings, and sample address when user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));

  insert into public.profiles (id, full_name)
  values (new.id, v_name)
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.shipping_addresses (
    user_id, label, recipient_name, line1, city, state, postal_code, country, is_default
  )
  values (
    new.id,
    'Primary Conservatory',
    v_name,
    '420 Glasshouse Way, Suite 3B',
    'Portland',
    'OR',
    '97209',
    'United States',
    true
  );

  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Authoritative RPC to create a propagation order atomically with server-computed pricing
create or replace function public.create_propagation_order(
  p_items jsonb,
  p_thermal_protection text,
  p_frost_hold boolean,
  p_delivery_window text,
  p_shipping_address jsonb,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_mode text;
  v_frost_enabled boolean;
  v_order_id uuid;
  v_order_number text;
  v_subtotal int := 0;
  v_shipping int := 0;
  v_total int := 0;
  v_max_root_days int := 14;
  v_total_units int := 0;
  v_item jsonb;
  v_spec record;
  v_qty int;
  v_grade text;
  v_medium text;
  v_unit_price int;
  v_customer_name text;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'At least one propagation specimen is required';
  end if;

  select operating_mode, frost_guard_enabled
    into v_mode, v_frost_enabled
  from public.user_settings
  where user_id = v_uid;

  v_mode := coalesce(v_mode, 'collector');
  v_frost_enabled := coalesce(v_frost_enabled, true);

  v_customer_name := coalesce(nullif(trim(p_shipping_address ->> 'recipientName'), ''), 'Client');
  v_order_number := 'NH-' || nextval('public.order_number_seq')::text;

  -- Compute thermal & carrier fees authoritatively
  v_shipping := case p_thermal_protection
    when 'auto_weather_guard' then 1400
    when 'heat_pack_72h' then 1200
    when 'cold_gel_pack' then 1200
    else 0
  end;

  if p_delivery_window = 'Overnight Priority' then
    v_shipping := v_shipping + 2800;
  end if;

  insert into public.orders (
    order_number,
    user_id,
    customer_name,
    operating_mode,
    status,
    progress_pct,
    thermal_protection,
    frost_hold_active,
    delivery_window,
    shipping_address,
    notes,
    subtotal_cents,
    shipping_cents,
    total_cents,
    estimated_ship_date
  )
  values (
    v_order_number,
    v_uid,
    v_customer_name,
    v_mode,
    'harvested',
    14,
    p_thermal_protection,
    coalesce(p_frost_hold, false) and v_frost_enabled,
    p_delivery_window,
    p_shipping_address,
    nullif(trim(coalesce(p_notes, '')), ''),
    0,
    v_shipping,
    0,
    now() + interval '10 days'
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := coalesce((v_item ->> 'quantity')::int, 1);
    v_grade := coalesce(v_item ->> 'nodeGrade', 'Rooted Cut');
    v_medium := coalesce(v_item ->> 'rootingMedium', 'Sphagnum Moss');

    if v_qty < 1 or v_qty > 100 then
      raise exception 'Invalid quantity';
    end if;

    select * into v_spec
    from public.specimens
    where id = (v_item ->> 'specimenId') and is_active = true
    for update;

    if not found then
      raise exception 'Specimen not found: %', v_item ->> 'specimenId';
    end if;

    if v_spec.stock_qty < v_qty then
      raise exception 'Insufficient stock for %', v_spec.name;
    end if;

    update public.specimens
    set stock_qty = stock_qty - v_qty
    where id = v_spec.id;

    v_unit_price := case v_grade
      when 'Rooted Cut' then v_spec.price_cents + 3500
      when 'Wholesale Tray (6x)' then round(v_spec.price_cents * 5.1)::int
      else v_spec.price_cents
    end;

    insert into public.order_items (
      order_id,
      specimen_id,
      specimen_name,
      genus,
      image_url,
      quantity,
      node_grade,
      rooting_medium,
      unit_price_cents
    )
    values (
      v_order_id,
      v_spec.id,
      v_spec.name,
      v_spec.genus,
      v_spec.image_url,
      v_qty,
      v_grade,
      v_medium,
      v_unit_price
    );

    v_subtotal := v_subtotal + (v_unit_price * v_qty);
    v_total_units := v_total_units + v_qty;
    if v_spec.estimated_root_days > v_max_root_days then
      v_max_root_days := v_spec.estimated_root_days;
    end if;
  end loop;

  v_total := v_subtotal + v_shipping;

  update public.orders
  set subtotal_cents = v_subtotal,
      total_cents = v_total,
      estimated_ship_date = now() + (greatest(5, round(v_max_root_days * 0.7))::text || ' days')::interval,
      updated_at = now()
  where id = v_order_id;

  insert into public.order_events (
    order_id,
    stage,
    title,
    notes,
    humidity_pct,
    chamber_temp_f,
    root_length_mm
  )
  values (
    v_order_id,
    'harvested',
    'Order Assigned to Propagation Chamber',
    'Reserved ' || v_total_units || ' specimen unit(s); sterile mother-cut check scheduled.',
    88,
    76,
    2
  );

  return v_order_id;
end;
$$;

revoke execute on function public.create_propagation_order(jsonb, text, boolean, text, jsonb, text) from public;
grant execute on function public.create_propagation_order(jsonb, text, boolean, text, jsonb, text) to authenticated;

-- Advance stage RPC (owned order only, for interactive stage simulator)
create or replace function public.simulate_next_order_stage(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_order record;
  v_next text;
  v_pct int;
  v_title text;
  v_notes text;
  v_hum int;
  v_root int;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id and user_id = v_uid
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  case v_order.status
    when 'harvested' then
      v_next := 'callusing'; v_pct := 30; v_title := 'Callusing Verified';
      v_notes := 'Cut stem callus cured in antiseptic growth chamber.';
      v_hum := 86; v_root := 6;
    when 'callusing' then
      v_next := 'rooting'; v_pct := 58; v_title := 'Active Rooting Verified';
      v_notes := 'Primary & secondary adventitious roots elongating in medium.';
      v_hum := 84; v_root := 22;
    when 'rooting' then
      v_next := 'acclimating'; v_pct := 78; v_title := 'Acclimating Verified';
      v_notes := 'Stepping humidity down from 90% dome to ambient conservatory air.';
      v_hum := 75; v_root := 36;
    when 'acclimating' then
      v_next := 'ready_to_ship'; v_pct := 92; v_title := 'Ready to Ship Verified';
      v_notes := 'Root mass verified >=35mm; queued for insulated dispatch.';
      v_hum := 72; v_root := 44;
    when 'ready_to_ship' then
      v_next := 'shipped'; v_pct := 97; v_title := 'In Transit Verified';
      v_notes := 'Thermal-shielded parcel en route via express climate carrier.';
      v_hum := 72; v_root := 46;
    when 'shipped' then
      v_next := 'delivered'; v_pct := 100; v_title := 'Delivered Verified';
      v_notes := 'Specimen arrived safely; 7-day acclimation guarantee active.';
      v_hum := 72; v_root := 48;
    else
      return;
  end case;

  update public.orders
  set status = v_next,
      progress_pct = v_pct,
      frost_hold_active = case when v_next in ('shipped', 'delivered') then false else frost_hold_active end,
      updated_at = now()
  where id = p_order_id;

  insert into public.order_events (
    order_id, stage, title, notes, humidity_pct, chamber_temp_f, root_length_mm
  )
  values (
    p_order_id, v_next, v_title, v_notes, v_hum, 75, v_root
  );
end;
$$;

revoke execute on function public.simulate_next_order_stage(uuid) from public;
grant execute on function public.simulate_next_order_stage(uuid) to authenticated;

-- Toggle frost hold on owned order
create or replace function public.toggle_order_frost_hold(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_order record;
  v_next boolean;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id and user_id = v_uid
  for update;

  if not found or v_order.status in ('cancelled', 'delivered') then
    return;
  end if;

  v_next := not v_order.frost_hold_active;

  update public.orders
  set frost_hold_active = v_next, updated_at = now()
  where id = p_order_id;

  insert into public.order_events (
    order_id, stage, title, notes, humidity_pct, chamber_temp_f, root_length_mm
  )
  values (
    p_order_id,
    v_order.status,
    case when v_next then 'Frost-Guard Climate Hold Enabled' else 'Climate Hold Released' end,
    case when v_next then 'Dispatch paused until transit route exceeds safe temperature threshold.' else 'Specimen cleared for next thermal dispatch window.' end,
    80,
    74,
    coalesce((select root_length_mm from public.order_events where order_id = p_order_id order by recorded_at desc limit 1), 12)
  );
end;
$$;

revoke execute on function public.toggle_order_frost_hold(uuid) from public;
grant execute on function public.toggle_order_frost_hold(uuid) to authenticated;

-- Cancel owned order cleanly
create or replace function public.cancel_client_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_order record;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id and user_id = v_uid
  for update;

  if not found or v_order.status in ('cancelled', 'delivered') then
    return;
  end if;

  update public.orders
  set status = 'cancelled',
      progress_pct = 0,
      frost_hold_active = false,
      updated_at = now()
  where id = p_order_id;

  insert into public.order_events (
    order_id, stage, title, notes, humidity_pct, chamber_temp_f, root_length_mm
  )
  values (
    p_order_id, 'cancelled', 'Order Cancelled by Client', 'Node allocation returned to greenhouse inventory.', 80, 74, 0
  );
end;
$$;

revoke execute on function public.cancel_client_order(uuid) from public;
grant execute on function public.cancel_client_order(uuid) to authenticated;

-- Optional helper RPC so newly registered accounts can populate sample propagation orders with 1 click
create or replace function public.seed_sample_orders_for_user()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_name text;
  v_o1 uuid;
  v_o2 uuid;
  v_o3 uuid;
  v_addr jsonb;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if exists (select 1 from public.orders where user_id = v_uid) then
    return;
  end if;

  select full_name into v_name from public.profiles where id = v_uid;
  v_name := coalesce(nullif(v_name, ''), 'Elena Vance');

  v_addr := jsonb_build_object(
    'label', 'Primary Conservatory',
    'recipientName', v_name,
    'line1', '420 Glasshouse Way, Suite 3B',
    'city', 'Portland',
    'state', 'OR',
    'postalCode', '97209',
    'country', 'United States'
  );

  insert into public.orders (
    order_number, user_id, customer_name, operating_mode, status, progress_pct,
    thermal_protection, frost_hold_active, delivery_window, shipping_address, notes,
    subtotal_cents, shipping_cents, total_cents, estimated_ship_date
  ) values (
    'NH-' || nextval('public.order_number_seq')::text,
    v_uid, v_name, 'collector', 'rooting', 58,
    'auto_weather_guard', false, 'Standard Thermal (2-Day)', v_addr,
    'Prefer extra damp sphagnum collar around primary aerial root.',
    36800, 1400, 38200, now() + interval '5 days'
  ) returning id into v_o1;

  insert into public.order_items (order_id, specimen_id, specimen_name, genus, image_url, quantity, node_grade, rooting_medium, unit_price_cents)
  values
    (v_o1, 'spec-monstera-albo', 'Monstera Albo Half-Moon', 'Monstera', '/images/specimens/monstera-albo.jpg', 1, 'Rooted Cut', 'Water Culture', 25000),
    (v_o1, 'spec-alocasia-frydek', 'Alocasia Frydek Variegata', 'Alocasia', '/images/specimens/alocasia-frydek.jpg', 1, 'Single Node', 'Perlite / LECA', 11800);

  insert into public.order_events (order_id, stage, title, notes, humidity_pct, chamber_temp_f, root_length_mm, recorded_at)
  values
    (v_o1, 'harvested', 'Mother Node Excised & Sterilized', 'Cut from verified 50/50 sectoral parent.', 88, 75, 2, now() - interval '6 days'),
    (v_o1, 'callusing', 'Callus Layer Cured Cleanly', 'Zero browning observed; placed on oxygenated RO root mist.', 86, 76, 6, now() - interval '4 days'),
    (v_o1, 'rooting', 'Secondary Root Branching Active', '3 vigorous white roots measuring 24mm.', 84, 76, 24, now() - interval '1 day');

  insert into public.orders (
    order_number, user_id, customer_name, operating_mode, status, progress_pct,
    thermal_protection, frost_hold_active, delivery_window, shipping_address,
    subtotal_cents, shipping_cents, total_cents, estimated_ship_date
  ) values (
    'NH-' || nextval('public.order_number_seq')::text,
    v_uid, v_name, 'collector', 'ready_to_ship', 92,
    'heat_pack_72h', false, 'Overnight Priority', v_addr,
    22400, 4000, 26400, now() + interval '1 day'
  ) returning id into v_o2;

  insert into public.order_items (order_id, specimen_id, specimen_name, genus, image_url, quantity, node_grade, rooting_medium, unit_price_cents)
  values (v_o2, 'spec-anthurium-waroc', 'Anthurium Warocqueanum', 'Anthurium', '/images/specimens/anthurium-waroc.jpg', 1, 'Rooted Cut', 'Sphagnum Moss', 22400);

  insert into public.order_events (order_id, stage, title, notes, humidity_pct, chamber_temp_f, root_length_mm, recorded_at)
  values
    (v_o2, 'harvested', 'Velvety Crown Excised', 'Treated with mycorrhizal dust.', 90, 74, 8, now() - interval '9 days'),
    (v_o2, 'rooting', 'Sphagnum Cup Colonized', 'Thick fuzzy white velamen roots wrapping cup perimeter.', 86, 75, 31, now() - interval '5 days'),
    (v_o2, 'ready_to_ship', 'QC Passed · Queued for 72h Thermal Pack', 'Awaiting morning carrier pickup.', 74, 73, 46, now() - interval '6 hours');

  insert into public.orders (
    order_number, user_id, customer_name, operating_mode, status, progress_pct,
    thermal_protection, frost_hold_active, delivery_window, shipping_address,
    subtotal_cents, shipping_cents, total_cents, estimated_ship_date
  ) values (
    'NH-' || nextval('public.order_number_seq')::text,
    v_uid, v_name, 'wholesale', 'acclimating', 78,
    'auto_weather_guard', true, 'Standard Thermal (2-Day)', v_addr,
    135150, 1400, 136550, now() + interval '3 days'
  ) returning id into v_o3;

  insert into public.order_items (order_id, specimen_id, specimen_name, genus, image_url, quantity, node_grade, rooting_medium, unit_price_cents)
  values (v_o3, 'spec-spiritus-sancti', 'Philodendron Spiritus Sancti', 'Philodendron', '/images/specimens/spiritus-sancti.jpg', 1, 'Wholesale Tray (6x)', 'Bio-Agar Gel', 135150);

  insert into public.order_events (order_id, stage, title, notes, humidity_pct, chamber_temp_f, root_length_mm, recorded_at)
  values
    (v_o3, 'harvested', 'TC Lab Flasks Assigned', 'Batch #SS-409 sterile micropropagation clusters selected.', 95, 76, 10, now() - interval '7 days'),
    (v_o3, 'acclimating', 'Frost-Guard Hold Triggered During Acclimation', 'Holding in 82% dome until overnight route exceeds threshold.', 82, 75, 29, now() - interval '12 hours');

  insert into public.saved_specimens (user_id, specimen_id, restock_alert)
  values
    (v_uid, 'spec-thai-con', false),
    (v_uid, 'spec-monstera-albo', true),
    (v_uid, 'spec-spiritus-sancti', true)
  on conflict (user_id, specimen_id) do nothing;
end;
$$;

revoke execute on function public.seed_sample_orders_for_user() from public;
grant execute on function public.seed_sample_orders_for_user() to authenticated;
