-- Move auth trigger function into unexposed private schema and revoke anon/public RPC access
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.handle_new_user()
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

revoke all on function private.handle_new_user() from public, anon, authenticated;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.create_propagation_order(jsonb, text, boolean, text, jsonb, text) from public, anon;
revoke execute on function public.simulate_next_order_stage(uuid) from public, anon;
revoke execute on function public.toggle_order_frost_hold(uuid) from public, anon;
revoke execute on function public.cancel_client_order(uuid) from public, anon;
revoke execute on function public.seed_sample_orders_for_user() from public, anon;
