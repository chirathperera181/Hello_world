import type { Database } from '@/types/database';
import type {
  CultivarTier,
  DensityMode,
  Genus,
  NodeGrade,
  OperatingMode,
  Order,
  OrderEvent,
  OrderItem,
  OrderStatus,
  PropagationStage,
  RootingMedium,
  RootingThreshold,
  ShippingAddress,
  Specimen,
  StandCategory,
  ThemeMode,
  ThermalProtection,
  UserSettings,
} from '@/types/propagation';

type SpecimenRow = Database['public']['Tables']['specimens']['Row'];
type OrderRow = Database['public']['Tables']['orders']['Row'];
type OrderItemRow = Database['public']['Tables']['order_items']['Row'];
type OrderEventRow = Database['public']['Tables']['order_events']['Row'];
type AddressRow = Database['public']['Tables']['shipping_addresses']['Row'];
type SettingsRow = Database['public']['Tables']['user_settings']['Row'];
type SavedRow = Database['public']['Tables']['saved_specimens']['Row'];

export function mapSpecimenRow(row: SpecimenRow): Specimen {
  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    botanicalName: row.botanical_name,
    stand: (row.stand ?? row.id) as StandCategory,
    cultivarTier: row.cultivar_tier as CultivarTier,
    rootingMedium: 'Water Culture' as RootingMedium,
    stageAvailable: row.stage_available as Specimen['stageAvailable'],
    priceCents: row.price_cents,
    compareAtCents: row.compare_at_cents ?? undefined,
    rating: Number(row.rating),
    stockQty: row.stock_qty,
    imageUrl: row.image_url,
    badgeText: row.badge_text ?? undefined,
    isBestseller: row.is_bestseller,
    humidityTargetPct: row.humidity_target_pct,
    tempRangeF: row.temp_range_f,
    estimatedRootDays: row.estimated_root_days,
    acclimationNotes: row.acclimation_notes,
  };
}

export function mapAddressRow(row: AddressRow): ShippingAddress {
  return {
    id: row.id,
    label: row.label,
    recipientName: row.recipient_name,
    line1: row.line1,
    line2: row.line2 ?? undefined,
    city: row.city,
    state: row.state,
    postalCode: row.postal_code,
    country: row.country,
    isDefault: row.is_default,
  };
}

export function mapOrderRow(
  row: OrderRow & {
    order_items?: OrderItemRow[];
    order_events?: OrderEventRow[];
  }
): Order {
  const addr = (row.shipping_address ?? {}) as Record<string, unknown>;
  const items: OrderItem[] = (row.order_items ?? []).map((item) => ({
    id: item.id,
    specimenId: item.specimen_id,
    specimenName: item.specimen_name,
    genus: item.genus as Genus,
    imageUrl: item.image_url,
    quantity: item.quantity,
    nodeGrade: (item.node_grade === 'Rooted Cut'
      ? 'Rooted Cut'
      : 'Single Node') as NodeGrade,
    rootingMedium: 'Water Culture' as RootingMedium,
    unitPriceCents: item.unit_price_cents,
  }));

  const events: OrderEvent[] = [...(row.order_events ?? [])]
    .sort(
      (a, b) =>
        new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()
    )
    .map((ev) => ({
      id: ev.id,
      stage: ev.stage as PropagationStage | 'cancelled',
      title: ev.title,
      notes: ev.notes,
      humidityPct: ev.humidity_pct,
      chamberTempF: ev.chamber_temp_f,
      rootLengthMm: ev.root_length_mm,
      recordedAt: ev.recorded_at,
    }));

  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    operatingMode: 'retail' as OperatingMode,
    status: row.status as OrderStatus,
    progressPct: row.progress_pct,
    createdAt: row.created_at,
    estimatedShipDate: row.estimated_ship_date,
    thermalProtection: row.thermal_protection as ThermalProtection,
    frostHoldActive: row.frost_hold_active,
    deliveryWindow: row.delivery_window as Order['deliveryWindow'],
    shippingAddress: {
      label: String(addr.label ?? 'Primary Destination'),
      recipientName: String(addr.recipientName ?? row.customer_name),
      line1: String(addr.line1 ?? ''),
      line2: addr.line2 ? String(addr.line2) : undefined,
      city: String(addr.city ?? ''),
      state: String(addr.state ?? ''),
      postalCode: String(addr.postalCode ?? ''),
      country: String(addr.country ?? 'United States'),
    },
    notes: row.notes ?? undefined,
    items,
    subtotalCents: row.subtotal_cents,
    shippingCents: row.shipping_cents,
    totalCents: row.total_cents,
    events,
  };
}

export function mapSettingsRow(
  settings: SettingsRow | null,
  saved: SavedRow[],
  addresses: AddressRow[]
): UserSettings {
  return {
    operatingMode: 'retail' as OperatingMode,
    themeMode: (settings?.theme_mode as ThemeMode) ?? 'obsidian',
    densityMode: (settings?.density_mode as DensityMode) ?? 'airy',
    frostGuardEnabled: settings?.frost_guard_enabled ?? true,
    frostThresholdF: settings?.frost_threshold_f ?? 38,
    autoThermalPack: settings?.auto_thermal_pack ?? true,
    minRootingThreshold:
      (settings?.min_rooting_threshold as RootingThreshold) ?? 'rooting',
    notifyStageChanges: settings?.notify_stage_changes ?? true,
    notifyRestocks: settings?.notify_restocks ?? true,
    nurserySimulatorMode: settings?.nursery_simulator_mode ?? true,
    restockAlertIds: saved
      .filter((s) => s.restock_alert)
      .map((s) => s.specimen_id),
    savedAddresses: addresses.map(mapAddressRow),
  };
}
