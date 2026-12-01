import { describe, expect, it } from 'vitest';
import { sanitizeNextPath } from '@/lib/auth/safe-next';
import { SEED_SPECIMENS } from '@/lib/data/seed';
import {
  computeUnitPriceCents,
  formatCents,
  getNextPropagationStage,
  getStageInfo,
  isPendingOrderStatus,
  THERMAL_OPTIONS,
} from '@/lib/propagation/stages';
import { createOrderSchema } from '@/lib/schemas/order';
import {
  mapOrderRow,
  mapSettingsRow,
  mapSpecimenRow,
} from '@/lib/supabase/mappers';

describe('Propagation Domain & Pricing Logic', () => {
  it('computes authoritative node grade pricing accurately', () => {
    const base = 100000; // LKR 1,000
    expect(computeUnitPriceCents(base, 'Single Node')).toBe(100000);
    expect(computeUnitPriceCents(base, 'Rooted Cut')).toBe(145000);
  });

  it('formats LKR cents cleanly', () => {
    expect(formatCents(148000)).toBe('LKR\u00a01,480');
    expect(formatCents(136550)).toBe('LKR\u00a01,365.50');
  });

  it('advances biological stages sequentially and stops cleanly at delivered/cancelled', () => {
    expect(getNextPropagationStage('harvested')).toBe('callusing');
    expect(getNextPropagationStage('callusing')).toBe('rooting');
    expect(getNextPropagationStage('rooting')).toBe('acclimating');
    expect(getNextPropagationStage('acclimating')).toBe('ready_to_ship');
    expect(getNextPropagationStage('ready_to_ship')).toBe('shipped');
    expect(getNextPropagationStage('shipped')).toBe('delivered');
    expect(getNextPropagationStage('delivered')).toBeNull();
    expect(getNextPropagationStage('cancelled')).toBeNull();
  });

  it('identifies pending vs terminal order statuses accurately', () => {
    expect(isPendingOrderStatus('harvested')).toBe(true);
    expect(isPendingOrderStatus('shipped')).toBe(true);
    expect(isPendingOrderStatus('delivered')).toBe(false);
    expect(isPendingOrderStatus('cancelled')).toBe(false);
    expect(getStageInfo('cancelled').progressPct).toBe(0);
  });

  it('provides expected thermal fee configurations', () => {
    expect(THERMAL_OPTIONS.auto_weather_guard.feeCents).toBe(65000);
    expect(THERMAL_OPTIONS.heat_pack_72h.feeCents).toBe(55000);
    expect(THERMAL_OPTIONS.none.feeCents).toBe(0);
  });
});

describe('Security & Validation Guards', () => {
  it('rejects open-redirect targets and allows safe relative paths', () => {
    expect(sanitizeNextPath('/dashboard')).toBe('/dashboard');
    expect(sanitizeNextPath('/orders/new?tab=all')).toBe('/orders/new?tab=all');
    expect(sanitizeNextPath('//evil.example/phish')).toBe('/dashboard');
    expect(sanitizeNextPath('https://evil.example')).toBe('/dashboard');
    expect(sanitizeNextPath('\\\\evil')).toBe('/dashboard');
    expect(sanitizeNextPath('dashboard')).toBe('/dashboard');
    expect(sanitizeNextPath(null)).toBe('/dashboard');
  });

  it('validates createOrderSchema inputs strictly', () => {
    const valid = createOrderSchema.safeParse({
      items: [
        {
          specimenId: SEED_SPECIMENS[0].id,
          species: 'Anthurium',
          quantity: 2,
          nodeGrade: 'Rooted Cut',
          rootingMedium: 'Water Culture',
        },
      ],
      thermalProtection: 'auto_weather_guard',
      frostHoldEnabled: true,
      deliveryWindow: 'Standard Thermal (2-Day)',
      shippingAddress: {
        label: 'Conservatory',
        recipientName: 'Elena Vance',
        line1: '420 Glasshouse Way',
        city: 'Portland',
        state: 'OR',
        postalCode: '97209',
        country: 'United States',
      },
    });
    expect(valid.success).toBe(true);

    const invalidEmpty = createOrderSchema.safeParse({
      items: [],
      thermalProtection: 'auto_weather_guard',
      frostHoldEnabled: true,
      deliveryWindow: 'Standard Thermal (2-Day)',
      shippingAddress: {
        label: 'A',
        recipientName: 'E',
        line1: '12',
        city: 'P',
        state: 'O',
        postalCode: '9',
        country: 'U',
      },
    });
    expect(invalidEmpty.success).toBe(false);
  });
});

describe('Supabase Row Mappers', () => {
  it('maps product, order, and settings database rows deterministically', () => {
    const specimen = mapSpecimenRow({
      id: 'couple',
      slug: 'twin-heart-stand',
      sku: 'CPL-001',
      name: 'Twin Heart Stand',
      botanical_name: 'Dual Heart Glass & Solid Wood Stand',
      stand: 'couple',
      genus: 'Philodendron',
      cultivar_tier: 'Collector',
      rooting_medium: 'Water Culture',
      stage_available: 'Dual Glass Vessel',
      price_cents: 148000,
      compare_at_cents: 175000,
      rating: 5.0,
      stock_qty: 10,
      image_url: '/products/couple.jpeg',
      badge_text: 'Sale 15%',
      is_bestseller: true,
      humidity_target_pct: 78,
      temp_range_f: '72–79°F',
      estimated_root_days: 14,
      acclimation_notes: 'Keep bright.',
      is_active: true,
      created_at: '2026-11-30T00:00:00Z',
    });
    expect(specimen.name).toBe('Twin Heart Stand');
    expect(specimen.priceCents).toBe(148000);
    expect(specimen.stand).toBe('couple');
    expect('genus' in specimen).toBe(false);
    expect(specimen.rootingMedium).toBe('Water Culture');
    expect(specimen.isBestseller).toBe(true);

    const order = mapOrderRow({
      id: 'ord-1',
      order_number: 'NH-26100',
      user_id: 'usr-1',
      customer_name: 'Elena',
      operating_mode: 'collector',
      status: 'rooting',
      progress_pct: 58,
      thermal_protection: 'auto_weather_guard',
      frost_hold_active: false,
      delivery_window: 'Standard Thermal (2-Day)',
      shipping_address: {
        label: 'Lab',
        recipientName: 'Elena',
        line1: '123 Main',
        city: 'Portland',
        state: 'OR',
        postalCode: '97209',
        country: 'US',
      },
      notes: null,
      subtotal_cents: 18300,
      shipping_cents: 1400,
      total_cents: 19700,
      estimated_ship_date: '2026-12-08T00:00:00Z',
      created_at: '2026-11-30T00:00:00Z',
      updated_at: '2026-11-30T00:00:00Z',
      order_events: [
        {
          id: 'ev-2',
          order_id: 'ord-1',
          stage: 'rooting',
          title: 'Rooting',
          notes: 'Active',
          humidity_pct: 84,
          chamber_temp_f: 76,
          root_length_mm: 24,
          recorded_at: '2026-11-30T02:00:00Z',
        },
        {
          id: 'ev-1',
          order_id: 'ord-1',
          stage: 'harvested',
          title: 'Harvested',
          notes: 'Excised',
          humidity_pct: 88,
          chamber_temp_f: 75,
          root_length_mm: 2,
          recorded_at: '2026-11-30T01:00:00Z',
        },
      ],
    });
    expect(order.events[0].id).toBe('ev-1');
    expect(order.events[1].id).toBe('ev-2');
    expect(order.operatingMode).toBe('retail');

    const settings = mapSettingsRow(null, [], []);
    expect(settings.themeMode).toBe('obsidian');
    expect(settings.operatingMode).toBe('retail');
    expect(settings.frostGuardEnabled).toBe(true);
  });

  it('keeps seed catalog aligned with Stand categories, no fixed species, and Water Culture only', () => {
    const validStands = new Set([
      'couple',
      'square',
      'ovel',
      'circle',
      'heart',
      'scope',
    ]);
    const expectedNames = new Set([
      'Twin Heart Stand',
      'Leaf Wall Mount',
      'Pillar Stand',
      'Sphere Stand',
      'Twin Hex Stand',
      'Trinity Arch',
    ]);
    expect(SEED_SPECIMENS).toHaveLength(6);
    for (const item of SEED_SPECIMENS) {
      expect(validStands.has(item.stand)).toBe(true);
      expect(expectedNames.has(item.name)).toBe(true);
      expect('genus' in item).toBe(false);
      expect(item.rootingMedium).toBe('Water Culture');
    }
  });
});
