import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import {
  mapOrderRow,
  mapSettingsRow,
  mapSpecimenRow,
} from '@/lib/supabase/mappers';
import type { Order, Specimen, UserSettings } from '@/types/propagation';

export interface PortalUser {
  id: string;
  email: string;
  fullName: string;
}

export interface PortalSnapshot {
  user: PortalUser;
  specimens: Specimen[];
  orders: Order[];
  savedIds: string[];
  settings: UserSettings;
}

export async function getPublicSpecimens(): Promise<Specimen[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('specimens')
    .select('*')
    .eq('is_active', true)
    .order('is_bestseller', { ascending: false })
    .order('name', { ascending: true });

  if (error || !data) return [];
  return data.map(mapSpecimenRow);
}

export async function loadPortalSnapshot(): Promise<PortalSnapshot> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login');
  }

  const [
    profileRes,
    specimensRes,
    ordersRes,
    savedRes,
    settingsRes,
    addressesRes,
  ] = await Promise.all([
    supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
    supabase
      .from('specimens')
      .select('*')
      .eq('is_active', true)
      .order('is_bestseller', { ascending: false })
      .order('name', { ascending: true }),
    supabase
      .from('orders')
      .select('*, order_items(*), order_events(*)')
      .order('created_at', { ascending: false }),
    supabase.from('saved_specimens').select('*').eq('user_id', user.id),
    supabase.from('user_settings').select('*').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('shipping_addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: true }),
  ]);

  const fullName =
    profileRes.data?.full_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split('@')[0] ||
    'Collector';

  const savedRows = savedRes.data ?? [];
  const addressRows = addressesRes.data ?? [];

  return {
    user: {
      id: user.id,
      email: user.email ?? '',
      fullName,
    },
    specimens: (specimensRes.data ?? []).map(mapSpecimenRow),
    orders: (ordersRes.data ?? []).map(mapOrderRow),
    savedIds: savedRows.map((r) => r.specimen_id),
    settings: mapSettingsRow(settingsRes.data, savedRows, addressRows),
  };
}
