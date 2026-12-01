-- Sync user-added products from public/products/, assign across categories, switch RPC pricing to LKR, and remove old dummy products

-- 1. Upsert the 6 real products
insert into public.specimens (
  id, slug, sku, name, botanical_name, genus, cultivar_tier, rooting_medium,
  stage_available, price_cents, compare_at_cents, rating, stock_qty,
  image_url, badge_text, is_bestseller, humidity_target_pct, temp_range_f,
  estimated_root_days, acclimation_notes, is_active
) values
  (
    'couple',
    'couple-product',
    'CPL-001',
    'Couple Product',
    'Dual Heart Glass & Solid Wood Stand',
    'Philodendron',
    'Collector',
    'Water Culture',
    'Dual Glass Vessel',
    148000,
    175000,
    5.0,
    14,
    '/products/couple.jpeg',
    'Sale 15%',
    true,
    78,
    '72–79°F',
    14,
    'Refresh water every 5–7 days with filtered RO water; keep in bright indirect light (250 PPFD).',
    true
  ),
  (
    'circle',
    'circle-product',
    'CRL-001',
    'Circle Product',
    'Globe Glass Bowl & Cross-Wood Stand',
    'Philodendron',
    'Collector',
    'Water Culture',
    'Globe Vessel',
    185000,
    215000,
    4.9,
    12,
    '/products/circle.jpeg',
    'Sale 14%',
    true,
    80,
    '72–79°F',
    12,
    'Wide-mouth glass bowl promotes vigorous oxygen exchange for multi-stem foliage cuttings.',
    true
  ),
  (
    'heart',
    'heart-product',
    'HRT-001',
    'Heart Product',
    'Hexagon Twin-Bulb Wood Station',
    'Anthurium',
    'Ultra Rare',
    'Sphagnum Moss',
    'Twin Vessel',
    245000,
    285000,
    4.9,
    9,
    '/products/heart.jpeg',
    'Sale 14%',
    true,
    84,
    '70–77°F',
    18,
    'Pair with damp New Zealand sphagnum or aerated water for velvet Anthurium and rare node rooting.',
    true
  ),
  (
    'ovel',
    'ovel-product',
    'OVL-001',
    'Ovel Product',
    'Trio Oval Walnut Propagation Tubes',
    'Alocasia',
    'Lab Release',
    'Perlite / LECA',
    'Trio Set',
    325000,
    375000,
    4.8,
    7,
    '/products/ovel.jpeg',
    'Best Value',
    false,
    76,
    '72–80°F',
    15,
    'Three graduated walnut-framed tubes ideal for rooting corms, slender cuttings, and multi-stage propagation.',
    true
  ),
  (
    'scope',
    'scope-product',
    'SCP-001',
    'Scope Product',
    'Monstera Carved Wood & Test Tube',
    'Monstera',
    'Ultra Rare',
    'Bio-Agar Gel',
    'Carved Plaque',
    215000,
    250000,
    5.0,
    10,
    '/products/scope.jpeg',
    'Sale 14%',
    true,
    80,
    '73–79°F',
    16,
    'Removable borosilicate tube mounted on laser-carved hardwood plaque for wall or tabletop display.',
    true
  ),
  (
    'square',
    'square-product',
    'SQR-001',
    'Square Product',
    'Architectural Timber Frame Tube',
    'Monstera',
    'Collector',
    'Sphagnum Moss',
    'Timber Frame',
    165000,
    195000,
    5.0,
    16,
    '/products/square.jpeg',
    'New Drop',
    true,
    78,
    '72–79°F',
    14,
    'Minimal solid timber frame stabilizes tall cuttings while showcasing developing root architecture.',
    true
  )
on conflict (id) do update set
  slug = excluded.slug,
  sku = excluded.sku,
  name = excluded.name,
  botanical_name = excluded.botanical_name,
  genus = excluded.genus,
  cultivar_tier = excluded.cultivar_tier,
  rooting_medium = excluded.rooting_medium,
  stage_available = excluded.stage_available,
  price_cents = excluded.price_cents,
  compare_at_cents = excluded.compare_at_cents,
  rating = excluded.rating,
  stock_qty = excluded.stock_qty,
  image_url = excluded.image_url,
  badge_text = excluded.badge_text,
  is_bestseller = excluded.is_bestseller,
  humidity_target_pct = excluded.humidity_target_pct,
  temp_range_f = excluded.temp_range_f,
  estimated_root_days = excluded.estimated_root_days,
  acclimation_notes = excluded.acclimation_notes,
  is_active = excluded.is_active;

-- 2. Update order creation RPC to LKR fee scales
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
    raise exception 'At least one product is required';
  end if;

  select operating_mode, frost_guard_enabled
    into v_mode, v_frost_enabled
  from public.user_settings
  where user_id = v_uid;

  v_mode := coalesce(v_mode, 'collector');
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
    v_order_number, v_uid, v_customer_name, v_mode, 'harvested', 14,
    p_thermal_protection, coalesce(p_frost_hold, false) and v_frost_enabled,
    p_delivery_window, p_shipping_address, nullif(trim(coalesce(p_notes, '')), ''),
    0, v_shipping, 0, now() + interval '10 days'
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := coalesce((v_item ->> 'quantity')::int, 1);
    v_grade := coalesce(v_item ->> 'nodeGrade', 'Rooted Cut');
    v_medium := coalesce(v_item ->> 'rootingMedium', 'Water Culture');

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
      when 'Wholesale Tray (6x)' then round(v_spec.price_cents * 5.1)::int
      else v_spec.price_cents
    end;

    insert into public.order_items (
      order_id, specimen_id, specimen_name, genus, image_url,
      quantity, node_grade, rooting_medium, unit_price_cents
    )
    values (
      v_order_id, v_spec.id, v_spec.name, v_spec.genus, v_spec.image_url,
      v_qty, v_grade, v_medium, v_unit_price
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
    'Reserved ' || v_total_units || ' product unit(s); quality check scheduled.',
    88, 76, 2
  );

  return v_order_id;
end;
$$;

-- 3. Update sample order seeder to reference real products and LKR pricing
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
    'Prefer extra damp sphagnum collar around primary aerial root.',
    408000, 65000, 473000, now() + interval '5 days'
  ) returning id into v_o1;

  insert into public.order_items (order_id, specimen_id, specimen_name, genus, image_url, quantity, node_grade, rooting_medium, unit_price_cents)
  values
    (v_o1, 'scope', 'Scope Product', 'Monstera', '/products/scope.jpeg', 1, 'Rooted Cut', 'Bio-Agar Gel', 260000),
    (v_o1, 'couple', 'Couple Product', 'Philodendron', '/products/couple.jpeg', 1, 'Single Node', 'Water Culture', 148000);

  insert into public.order_events (order_id, stage, title, notes, humidity_pct, chamber_temp_f, root_length_mm, recorded_at)
  values
    (v_o1, 'harvested', 'Mother Node Excised & Sterilized', 'Prepared in clean borosilicate vessel.', 88, 75, 2, now() - interval '6 days'),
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
    290000, 150000, 440000, now() + interval '1 day'
  ) returning id into v_o2;

  insert into public.order_items (order_id, specimen_id, specimen_name, genus, image_url, quantity, node_grade, rooting_medium, unit_price_cents)
  values (v_o2, 'heart', 'Heart Product', 'Anthurium', '/products/heart.jpeg', 1, 'Rooted Cut', 'Sphagnum Moss', 290000);

  insert into public.order_events (order_id, stage, title, notes, humidity_pct, chamber_temp_f, root_length_mm, recorded_at)
  values
    (v_o2, 'harvested', 'Twin Vessel Prepared', 'Treated with mycorrhizal dust.', 90, 74, 8, now() - interval '9 days'),
    (v_o2, 'rooting', 'Root Mass Colonized', 'Healthy white roots wrapping twin vessel.', 86, 75, 31, now() - interval '5 days'),
    (v_o2, 'ready_to_ship', 'QC Passed · Queued for Thermal Pack', 'Awaiting morning carrier pickup.', 74, 73, 46, now() - interval '6 hours');

  insert into public.orders (
    order_number, user_id, customer_name, operating_mode, status, progress_pct,
    thermal_protection, frost_hold_active, delivery_window, shipping_address,
    subtotal_cents, shipping_cents, total_cents, estimated_ship_date
  ) values (
    'NH-' || nextval('public.order_number_seq')::text,
    v_uid, v_name, 'wholesale', 'acclimating', 78,
    'auto_weather_guard', true, 'Standard Thermal (2-Day)', v_addr,
    943500, 65000, 1008500, now() + interval '3 days'
  ) returning id into v_o3;

  insert into public.order_items (order_id, specimen_id, specimen_name, genus, image_url, quantity, node_grade, rooting_medium, unit_price_cents)
  values (v_o3, 'circle', 'Circle Product', 'Philodendron', '/products/circle.jpeg', 1, 'Wholesale Tray (6x)', 'Water Culture', 943500);

  insert into public.order_events (order_id, stage, title, notes, humidity_pct, chamber_temp_f, root_length_mm, recorded_at)
  values
    (v_o3, 'harvested', 'Globe Vessels Assigned', 'Wholesale batch selected and logged.', 95, 76, 10, now() - interval '7 days'),
    (v_o3, 'acclimating', 'Frost-Guard Hold Triggered During Acclimation', 'Holding in dome until dispatch window.', 82, 75, 29, now() - interval '12 hours');

  insert into public.saved_specimens (user_id, specimen_id, restock_alert)
  values
    (v_uid, 'couple', false),
    (v_uid, 'scope', true),
    (v_uid, 'heart', true)
  on conflict (user_id, specimen_id) do nothing;
end;
$$;
