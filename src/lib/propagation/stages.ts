import type {
  Genus,
  NodeGrade,
  OrderStatus,
  PropagationStage,
  StandCategory,
  ThermalProtection,
} from '@/types/propagation';

export const STAND_CATEGORIES: { key: StandCategory; label: string }[] = [
  { key: 'couple', label: 'Twin Heart Stand' },
  { key: 'square', label: 'Pillar Stand' },
  { key: 'ovel', label: 'Trinity Arch' },
  { key: 'circle', label: 'Sphere Stand' },
  { key: 'heart', label: 'Twin Hex Stand' },
  { key: 'scope', label: 'Leaf Wall Mount' },
];

export const PLANT_SPECIES: Genus[] = [
  'Monstera',
  'Philodendron',
  'Anthurium',
  'Alocasia',
];

export function getStandLabel(stand: StandCategory): string {
  return STAND_CATEGORIES.find((c) => c.key === stand)?.label ?? stand;
}

export interface StageDefinition {
  key: PropagationStage;
  stepIndex: number;
  label: string;
  shortLabel: string;
  progressPct: number;
  description: string;
  tone: 'lime' | 'amber' | 'emerald' | 'slate';
}

export const PROPAGATION_PIPELINE: StageDefinition[] = [
  {
    key: 'harvested',
    stepIndex: 0,
    label: 'Harvested Node',
    shortLabel: 'Harvested',
    progressPct: 14,
    description: 'Sterilized mother-plant node excised and sealed.',
    tone: 'slate',
  },
  {
    key: 'callusing',
    stepIndex: 1,
    label: 'Callusing',
    shortLabel: 'Callusing',
    progressPct: 30,
    description: 'Cut stem callus cured in antiseptic growth chamber.',
    tone: 'amber',
  },
  {
    key: 'rooting',
    stepIndex: 2,
    label: 'Active Rooting',
    shortLabel: 'Rooting',
    progressPct: 58,
    description: 'Primary & secondary adventitious roots elongating in medium.',
    tone: 'lime',
  },
  {
    key: 'acclimating',
    stepIndex: 3,
    label: 'Acclimating',
    shortLabel: 'Acclimating',
    progressPct: 78,
    description: 'Stepping humidity down from 90% dome to ambient conservatory air.',
    tone: 'amber',
  },
  {
    key: 'ready_to_ship',
    stepIndex: 4,
    label: 'Ready to Ship',
    shortLabel: 'Ready',
    progressPct: 92,
    description: 'Root mass verified >=35mm; queued for insulated dispatch.',
    tone: 'lime',
  },
  {
    key: 'shipped',
    stepIndex: 5,
    label: 'In Transit',
    shortLabel: 'Shipped',
    progressPct: 97,
    description: 'Thermal-shielded parcel en route via express climate carrier.',
    tone: 'emerald',
  },
  {
    key: 'delivered',
    stepIndex: 6,
    label: 'Delivered',
    shortLabel: 'Delivered',
    progressPct: 100,
    description: 'Product arrived safely; 7-day acclimation guarantee active.',
    tone: 'emerald',
  },
];

export const STAGE_MAP: Record<PropagationStage, StageDefinition> =
  Object.fromEntries(
    PROPAGATION_PIPELINE.map((stage) => [stage.key, stage])
  ) as Record<PropagationStage, StageDefinition>;

export function getStageInfo(status: OrderStatus): {
  label: string;
  shortLabel: string;
  progressPct: number;
  stepIndex: number;
  tone: 'lime' | 'amber' | 'emerald' | 'slate' | 'coral';
  description: string;
} {
  if (status === 'cancelled') {
    return {
      label: 'Cancelled',
      shortLabel: 'Cancelled',
      progressPct: 0,
      stepIndex: -1,
      tone: 'coral',
      description: 'Order was cancelled before dispatch.',
    };
  }
  return STAGE_MAP[status];
}

export function getNextPropagationStage(
  current: OrderStatus
): PropagationStage | null {
  if (current === 'cancelled' || current === 'delivered') return null;
  const idx = PROPAGATION_PIPELINE.findIndex((s) => s.key === current);
  if (idx < 0 || idx >= PROPAGATION_PIPELINE.length - 1) return null;
  return PROPAGATION_PIPELINE[idx + 1].key;
}

export function isPendingOrderStatus(status: OrderStatus): boolean {
  return status !== 'delivered' && status !== 'cancelled';
}

export const NODE_GRADE_MULTIPLIER: Record<
  NodeGrade,
  { multiplier: number; addonCents: number; badge: string }
> = {
  'Single Node': { multiplier: 1, addonCents: 0, badge: '1x Unit' },
  'Rooted Cut': { multiplier: 1, addonCents: 45000, badge: '+LKR 450 Rooted' },
};

export function computeUnitPriceCents(
  basePriceCents: number,
  nodeGrade: NodeGrade
): number {
  const rule = NODE_GRADE_MULTIPLIER[nodeGrade];
  return Math.round(basePriceCents * rule.multiplier + rule.addonCents);
}

export const THERMAL_OPTIONS: Record<
  ThermalProtection,
  { label: string; feeCents: number; description: string }
> = {
  auto_weather_guard: {
    label: 'Auto Weather-Guard',
    feeCents: 65000,
    description: 'Dynamic heat or cool pack selected from route forecast.',
  },
  heat_pack_72h: {
    label: '72h Insulated Heat Pack',
    feeCents: 55000,
    description: 'Phase-change thermal liner + 72-hour charcoal heat cell.',
  },
  cold_gel_pack: {
    label: 'Chilled Gel Insulation',
    feeCents: 55000,
    description: 'Reflective foil shield + buffered cold pack for warm routes.',
  },
  none: {
    label: 'Standard Breathable Wrap',
    feeCents: 0,
    description: 'Hydrated Water Culture collar inside rigid ventilated sleeve.',
  },
};

export function formatCents(cents: number): string {
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}
