'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import {
  mapAddressRow,
  mapOrderRow,
} from '@/lib/supabase/mappers';
import {
  createOrderSchema,
  shippingAddressInputSchema,
  type CreateOrderInput,
} from '@/lib/schemas/order';
import type { Order, ShippingAddress, UserSettings } from '@/types/propagation';

async function requireAuthUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error('Authentication required');
  }
  return { supabase, user };
}

function revalidatePortalRoutes() {
  revalidatePath('/dashboard');
  revalidatePath('/orders');
  revalidatePath('/catalog');
  revalidatePath('/saved');
  revalidatePath('/settings');
}

export async function createOrderAction(
  input: CreateOrderInput
): Promise<{ ok: true; order: Order } | { ok: false; error: string }> {
  const parsed = createOrderSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid order fields',
    };
  }

  try {
    const { supabase } = await requireAuthUser();
    const valid = parsed.data;

    const { data: orderId, error: rpcError } = await supabase.rpc(
      'create_propagation_order',
      {
        p_items: valid.items,
        p_thermal_protection: valid.thermalProtection,
        p_frost_hold: valid.frostHoldEnabled,
        p_delivery_window: valid.deliveryWindow,
        p_shipping_address: valid.shippingAddress,
        p_notes: valid.notes ?? undefined,
      }
    );

    if (rpcError || !orderId) {
      return {
        ok: false,
        error: rpcError?.message ?? 'Failed to create propagation order',
      };
    }

    const { data: orderRow, error: fetchError } = await supabase
      .from('orders')
      .select('*, order_items(*), order_events(*)')
      .eq('id', orderId)
      .single();

    if (fetchError || !orderRow) {
      return { ok: false, error: 'Order created, failed to load summary' };
    }

    revalidatePortalRoutes();
    return { ok: true, order: mapOrderRow(orderRow) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected server error',
    };
  }
}

export async function advanceOrderStageAction(
  orderId: string
): Promise<{ ok: true; order: Order } | { ok: false; error: string }> {
  try {
    const { supabase } = await requireAuthUser();
    const { error } = await supabase.rpc('simulate_next_order_stage', {
      p_order_id: orderId,
    });
    if (error) return { ok: false, error: error.message };

    const { data: row, error: fetchError } = await supabase
      .from('orders')
      .select('*, order_items(*), order_events(*)')
      .eq('id', orderId)
      .single();

    if (fetchError || !row) {
      return { ok: false, error: 'Failed to reload order stage' };
    }

    revalidatePortalRoutes();
    revalidatePath(`/orders/${orderId}`);
    return { ok: true, order: mapOrderRow(row) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Stage advance failed',
    };
  }
}

export async function toggleOrderHoldAction(
  orderId: string
): Promise<{ ok: true; order: Order } | { ok: false; error: string }> {
  try {
    const { supabase } = await requireAuthUser();
    const { error } = await supabase.rpc('toggle_order_frost_hold', {
      p_order_id: orderId,
    });
    if (error) return { ok: false, error: error.message };

    const { data: row, error: fetchError } = await supabase
      .from('orders')
      .select('*, order_items(*), order_events(*)')
      .eq('id', orderId)
      .single();

    if (fetchError || !row) {
      return { ok: false, error: 'Failed to reload order hold state' };
    }

    revalidatePortalRoutes();
    revalidatePath(`/orders/${orderId}`);
    return { ok: true, order: mapOrderRow(row) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Hold update failed',
    };
  }
}

export async function cancelOrderAction(
  orderId: string
): Promise<{ ok: true; order: Order } | { ok: false; error: string }> {
  try {
    const { supabase } = await requireAuthUser();
    const { error } = await supabase.rpc('cancel_client_order', {
      p_order_id: orderId,
    });
    if (error) return { ok: false, error: error.message };

    const { data: row, error: fetchError } = await supabase
      .from('orders')
      .select('*, order_items(*), order_events(*)')
      .eq('id', orderId)
      .single();

    if (fetchError || !row) {
      return { ok: false, error: 'Failed to reload cancelled order' };
    }

    revalidatePortalRoutes();
    revalidatePath(`/orders/${orderId}`);
    return { ok: true, order: mapOrderRow(row) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Cancellation failed',
    };
  }
}

export async function toggleSavedSpecimenAction(
  specimenId: string,
  nextSaved: boolean
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { supabase, user } = await requireAuthUser();
    if (nextSaved) {
      const { error } = await supabase
        .from('saved_specimens')
        .upsert(
          { user_id: user.id, specimen_id: specimenId },
          { onConflict: 'user_id,specimen_id' }
        );
      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await supabase
        .from('saved_specimens')
        .delete()
        .eq('user_id', user.id)
        .eq('specimen_id', specimenId);
      if (error) return { ok: false, error: error.message };
    }
    revalidatePath('/catalog');
    revalidatePath('/saved');
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Wishlist update failed',
    };
  }
}

export async function toggleRestockAlertAction(
  specimenId: string,
  restockAlert: boolean
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { supabase, user } = await requireAuthUser();
    const { error } = await supabase
      .from('saved_specimens')
      .update({ restock_alert: restockAlert })
      .eq('user_id', user.id)
      .eq('specimen_id', specimenId);
    if (error) return { ok: false, error: error.message };
    revalidatePath('/saved');
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Alert update failed',
    };
  }
}

const settingsPatchSchema = z.object({
  operatingMode: z.enum(['retail']).optional(),
  themeMode: z
    .enum(['obsidian', 'high_contrast', 'botanical_slate', 'daylight'])
    .optional(),
  densityMode: z.enum(['airy', 'compact']).optional(),
  frostGuardEnabled: z.boolean().optional(),
  frostThresholdF: z.number().int().min(20).max(65).optional(),
  autoThermalPack: z.boolean().optional(),
  minRootingThreshold: z.enum(['callusing', 'rooting', 'acclimated']).optional(),
  notifyStageChanges: z.boolean().optional(),
  notifyRestocks: z.boolean().optional(),
  nurserySimulatorMode: z.boolean().optional(),
});

export async function updateSettingsAction(
  patch: Partial<UserSettings>
): Promise<{ ok: boolean; error?: string }> {
  const parsed = settingsPatchSchema.safeParse(patch);
  if (!parsed.success) {
    return { ok: false, error: 'Invalid settings value' };
  }

  try {
    const { supabase, user } = await requireAuthUser();
    const d = parsed.data;
    const dbPatch: Record<string, unknown> = {
      user_id: user.id,
      updated_at: new Date().toISOString(),
    };
    if (d.operatingMode !== undefined) dbPatch.operating_mode = 'collector';
    if (d.themeMode !== undefined) dbPatch.theme_mode = d.themeMode;
    if (d.densityMode !== undefined) dbPatch.density_mode = d.densityMode;
    if (d.frostGuardEnabled !== undefined)
      dbPatch.frost_guard_enabled = d.frostGuardEnabled;
    if (d.frostThresholdF !== undefined)
      dbPatch.frost_threshold_f = d.frostThresholdF;
    if (d.autoThermalPack !== undefined)
      dbPatch.auto_thermal_pack = d.autoThermalPack;
    if (d.minRootingThreshold !== undefined)
      dbPatch.min_rooting_threshold = d.minRootingThreshold;
    if (d.notifyStageChanges !== undefined)
      dbPatch.notify_stage_changes = d.notifyStageChanges;
    if (d.notifyRestocks !== undefined)
      dbPatch.notify_restocks = d.notifyRestocks;
    if (d.nurserySimulatorMode !== undefined)
      dbPatch.nursery_simulator_mode = d.nurserySimulatorMode;

    const { error } = await supabase
      .from('user_settings')
      .upsert(dbPatch as never, { onConflict: 'user_id' });
    if (error) return { ok: false, error: error.message };

    revalidatePortalRoutes();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Settings update failed',
    };
  }
}

export async function addAddressAction(
  address: Omit<ShippingAddress, 'id'>
): Promise<{ ok: true; address: ShippingAddress } | { ok: false; error: string }> {
  const parsed = shippingAddressInputSchema.safeParse(address);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid address',
    };
  }

  try {
    const { supabase, user } = await requireAuthUser();
    if (address.isDefault) {
      await supabase
        .from('shipping_addresses')
        .update({ is_default: false })
        .eq('user_id', user.id);
    }

    const { data, error } = await supabase
      .from('shipping_addresses')
      .insert({
        user_id: user.id,
        label: parsed.data.label,
        recipient_name: parsed.data.recipientName,
        line1: parsed.data.line1,
        line2: parsed.data.line2 ?? null,
        city: parsed.data.city,
        state: parsed.data.state,
        postal_code: parsed.data.postalCode,
        country: parsed.data.country,
        is_default: Boolean(address.isDefault),
      })
      .select('*')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? 'Failed to save address' };
    }

    revalidatePath('/settings');
    revalidatePath('/orders/new');
    return { ok: true, address: mapAddressRow(data) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Address creation failed',
    };
  }
}

export async function removeAddressAction(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { supabase, user } = await requireAuthUser();
    const { error } = await supabase
      .from('shipping_addresses')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath('/settings');
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Address removal failed',
    };
  }
}

export async function setDefaultAddressAction(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { supabase, user } = await requireAuthUser();
    await supabase
      .from('shipping_addresses')
      .update({ is_default: false })
      .eq('user_id', user.id);
    const { error } = await supabase
      .from('shipping_addresses')
      .update({ is_default: true })
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath('/settings');
    revalidatePath('/orders/new');
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Default address update failed',
    };
  }
}

export async function seedSampleOrdersAction(): Promise<{
  ok: boolean;
  orders?: Order[];
  savedIds?: string[];
  error?: string;
}> {
  try {
    const { supabase, user } = await requireAuthUser();
    const { error } = await supabase.rpc('seed_sample_orders_for_user');
    if (error) return { ok: false, error: error.message };

    const [ordersRes, savedRes] = await Promise.all([
      supabase
        .from('orders')
        .select('*, order_items(*), order_events(*)')
        .order('created_at', { ascending: false }),
      supabase.from('saved_specimens').select('specimen_id').eq('user_id', user.id),
    ]);

    revalidatePortalRoutes();
    return {
      ok: true,
      orders: (ordersRes.data ?? []).map(mapOrderRow),
      savedIds: (savedRes.data ?? []).map((r) => r.specimen_id),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Sample seed failed',
    };
  }
}
