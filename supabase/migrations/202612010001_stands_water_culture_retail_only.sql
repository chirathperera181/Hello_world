-- Add stand primary category on specimens, standardize all products & RPCs to Water Culture and retail-only behavior

-- 1. Add stand column & index on public.specimens
alter table public.specimens
  add column if not exists stand text not null default 'couple'
  check (stand in ('couple', 'square', 'ovel', 'circle', 'heart', 'scope'));

create index if not exists specimens_stand_active_idx
  on public.specimens (stand, is_active);

-- 2. Normalize all existing specimens & order_items to Water Culture and populate stands
update public.specimens
set rooting_medium = 'Water Culture'
where rooting_medium <> 'Water Culture';

update public.specimens set stand = 'couple' where id = 'couple';
update public.specimens set stand = 'square' where id = 'square';
update public.specimens set stand = 'ovel' where id = 'ovel';
update public.specimens set stand = 'circle' where id = 'circle';
update public.specimens set stand = 'heart',
  acclimation_notes = 'Pair with aerated filtered RO water for velvet Anthurium and rare node rooting.'
where id = 'heart';
update public.specimens set stand = 'scope' where id = 'scope';

update public.order_items
set rooting_medium = 'Water Culture',
    node_grade = case
      when node_grade = 'Wholesale Tray (6x)' then 'Rooted Cut'
      else node_grade
    end
where rooting_medium <> 'Water Culture' or node_grade = 'Wholesale Tray (6x)';

-- Ensure no wholesale rows remain in orders or user_settings (stored internally as single retail 'collector' slot)
update public.orders
set operating_mode = 'collector'
where operating_mode <> 'collector';

update public.user_settings
set operating_mode = 'collector'
where operating_mode <> 'collector';

-- 3. Update order creation RPC to retail-only & Water Culture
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
  v_unit_price int;
  v_customer_name text;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'At least one product is required';
  end if;

  select frost_guard_enabled
    into v_frost_enabled
  from public.user_settings
  where user_id = v_uid;

  v_frost_enabled := coalesce(v_frost_enabled, true);
  v_customer_name := coalesce(nullif(trim(p_shipping_address ->> 'recipientName'), ''), 'Client');
  v_order_number := 'NH-' || nextval('public.order_number_seq')::text;

  -- LKR thermal & courier fees (in cents)
  v_shipping := case p_thermal_protection
    when 'auto_weather_guard' then 65000
    when 'heat_pack_72h' then 55000
    when 'cold_gel_pack' then 55000
    else 0
  end;

  if p_delivery_window = 'Overnight Priority' then
    v_shipping := v_shipping + 95000;
  end if;

  insert into public.orders (
    order_number, user_id, customer_name, operating_mode, status, progress_pct,
    thermal_protection, frost_hold_active, delivery_window, shipping_address, notes,
    subtotal_cents, shipping_cents, total_cents, estimated_ship_date
  )
  values (
    v_order_number, v_uid, v_customer_name, 'collector', 'harvested', 14,
    p_thermal_protection, coalesce(p_frost_hold, false) and v_frost_enabled,
    p_delivery_window, p_shipping_address, nullif(trim(coalesce(p_notes, '')), ''),
    0, v_shipping, 0, now() + interval '10 days'
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := coalesce((v_item ->> 'quantity')::int, 1);
    v_grade := case
      when (v_item ->> 'nodeGrade') = 'Rooted Cut' then 'Rooted Cut'
      else 'Single Node'
    end;

    if v_qty < 1 or v_qty > 100 then
      raise exception 'Invalid quantity';
    end if;

    select * into v_spec
    from public.specimens
    where id = (v_item ->> 'specimenId') and is_active = true
    for update;

    if not found then
      raise exception 'Product not found: %', v_item ->> 'specimenId';
    end if;

    if v_spec.stock_qty < v_qty then
      raise exception 'Insufficient stock for %', v_spec.name;
    end if;

    update public.specimens
    set stock_qty = stock_qty - v_qty
    where id = v_spec.id;

    v_unit_price := case v_grade
      when 'Rooted Cut' then v_spec.price_cents + 45000
      else v_spec.price_cents
    end;

    insert into public.order_items (
      order_id, specimen_id, specimen_name, genus, image_url,
      quantity, node_grade, rooting_medium, unit_price_cents
    )
    values (
      v_order_id, v_spec.id, v_spec.name, v_spec.genus, v_spec.image_url,
      v_qty, v_grade, 'Water Culture', v_unit_price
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
    order_id, stage, title, notes, humidity_pct, chamber_temp_f, root_length_mm
  )
  values (
    v_order_id,
    'harvested',
    'Order Assigned to Propagation Chamber',
    'Reserved ' || v_total_units || ' product unit(s) in Water Culture; quality check scheduled.',
    88, 76, 2
  );

  return v_order_id;
end;
$$;

-- 4. Update sample order seeder to retail-only & Water Culture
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
  v_name := coalesce(nullif(trim(v_name), ''), 'Elena Vance');

  v_addr := jsonb_build_object(
    'label', 'Primary Conservatory',
    'recipientName', v_name,
    'line1', '420 Glasshouse Way, Suite 3B',
    'city', 'Colombo',
    'state', 'Western',
    'postalCode', '00300',
    'country', 'Sri Lanka'
  );

  insert into public.orders (
    order_number, user_id, customer_name, operating_mode, status, progress_pct,
    thermal_protection, frost_hold_active, delivery_window, shipping_address, notes,
    subtotal_cents, shipping_cents, total_cents, estimated_ship_date
  ) values (
    'NH-' || nextval('public.order_number_seq')::text,
    v_uid, v_name, 'collector', 'rooting', 58,
    'auto_weather_guard', false, 'Standard Thermal (2-Day)', v_addr,
    'Keep RO water level above lower root node.',
    408000, 65000, 473000, now() + interval '5 days'
  ) returning id into v_o1;

  insert into public.order_items (order_id, specimen_id, specimen_name, genus, image_url, quantity, node_grade, rooting_medium, unit_price_cents)
  values
    (v_o1, 'scope', 'Scope Product', 'Monstera', '/products/scope.jpeg', 1, 'Rooted Cut', 'Water Culture', 260000),
    (v_o1, 'couple', 'Couple Product', 'Philodendron', '/products/couple.jpeg', 1, 'Single Node', 'Water Culture', 148000);

  insert into public.order_events (order_id, stage, title, notes, humidity_pct, chamber_temp_f, root_length_mm, recorded_at)
  values
    (v_o1, 'harvested', 'Mother Node Excised & Sterilized', 'Prepared in clean borosilicate Water Culture vessel.', 88, 75, 2, now() - interval '6 days'),
    (v_o1, 'callusing', 'Callus Layer Cured Cleanly', 'Zero browning observed; placed in oxygenated RO Water Culture.', 86, 76, 6, now() - interval '4 days'),
    (v_o1, 'rooting', 'Secondary Root Branching Active', '3 vigorous white roots measuring 24mm.', 84, 76, 24, now() - interval '1 day');

  insert into public.orders (
    order_number, user_id, customer_name, operating_mode, status, progress_pct,
    thermal_protection, frost_hold_active, delivery_window, shipping_address,
    subtotal_cents, shipping_cents, total_cents, estimated_ship_date
  ) values (
    'NH-' || nextval('public.order_number_seq')::text,
    v_uid, v_name, 'collector', 'ready_to_ship', 92,
    'heat_pack_72h', false, 'Overnight Priority', v_addr,
    290000, 150000, 440000, now() + interval '1 day'
  ) returning id into v_o2;

  insert into public.order_items (order_id, specimen_id, specimen_name, genus, image_url, quantity, node_grade, rooting_medium, unit_price_cents)
  values (v_o2, 'heart', 'Heart Product', 'Anthurium', '/products/heart.jpeg', 1, 'Rooted Cut', 'Water Culture', 290000);

  insert into public.order_events (order_id, stage, title, notes, humidity_pct, chamber_temp_f, root_length_mm, recorded_at)
  values
    (v_o2, 'harvested', 'Twin Vessel Prepared', 'Placed in sterile glass vessel with filtered water.', 90, 74, 8, now() - interval '9 days'),
    (v_o2, 'rooting', 'Root Mass Colonized', 'Healthy white roots wrapping twin vessel.', 86, 75, 31, now() - interval '5 days'),
    (v_o2, 'ready_to_ship', 'QC Passed · Queued for Dispatch', 'Awaiting morning carrier pickup.', 74, 73, 46, now() - interval '6 hours');

  insert into public.orders (
    order_number, user_id, customer_name, operating_mode, status, progress_pct,
    thermal_protection, frost_hold_active, delivery_window, shipping_address,
    subtotal_cents, shipping_cents, total_cents, estimated_ship_date
  ) values (
    'NH-' || nextval('public.order_number_seq')::text,
    v_uid, v_name, 'collector', 'acclimating', 78,
    'auto_weather_guard', false, 'Standard Thermal (2-Day)', v_addr,
    230000, 65000, 295000, now() + interval '3 days'
  ) returning id into v_o3;

  insert into public.order_items (order_id, specimen_id, specimen_name, genus, image_url, quantity, node_grade, rooting_medium, unit_price_cents)
  values (v_o3, 'circle', 'Circle Product', 'Philodendron', '/products/circle.jpeg', 1, 'Rooted Cut', 'Water Culture', 230000);

  insert into public.order_events (order_id, stage, title, notes, humidity_pct, chamber_temp_f, root_length_mm, recorded_at)
  values
    (v_o3, 'harvested', 'Globe Vessel Assigned', 'Retail order selected and logged in Water Culture.', 90, 76, 10, now() - interval '7 days'),
    (v_o3, 'acclimating', 'Ambient Acclimation Active', 'Ready for hydrated transit wrap.', 82, 75, 29, now() - interval '12 hours');

  insert into public.saved_specimens (user_id, specimen_id, restock_alert)
  values
    (v_uid, 'couple', false),
    (v_uid, 'scope', true),
    (v_uid, 'heart', true)
  on conflict (user_id, specimen_id) do nothing;
end;
$$;
