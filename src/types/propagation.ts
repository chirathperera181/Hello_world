export type StandCategory =
  | 'couple'
  | 'square'
  | 'ovel'
  | 'circle'
  | 'heart'
  | 'scope';

export type Genus = 'Monstera' | 'Philodendron' | 'Anthurium' | 'Alocasia';

export type PlantSpecies = Genus;

export type CultivarTier = 'Ultra Rare' | 'Collector' | 'Lab Release';

export type RootingMedium = 'Water Culture';

export type NodeGrade = 'Single Node' | 'Rooted Cut';

export type PropagationStage =
  | 'harvested'
  | 'callusing'
  | 'rooting'
  | 'acclimating'
  | 'ready_to_ship'
  | 'shipped'
  | 'delivered';

export type OrderStatus = PropagationStage | 'cancelled';

export type ThermalProtection =
  | 'auto_weather_guard'
  | 'heat_pack_72h'
  | 'cold_gel_pack'
  | 'none';

export type OperatingMode = 'retail';
export type ThemeMode =
  | 'obsidian'
  | 'high_contrast'
  | 'botanical_slate'
  | 'daylight';
export type DensityMode = 'airy' | 'compact';
export type RootingThreshold = 'callusing' | 'rooting' | 'acclimated';

export interface Specimen {
  id: string;
  slug: string;
  sku: string;
  name: string;
  botanicalName: string;
  stand: StandCategory;
  cultivarTier: CultivarTier;
  rootingMedium: RootingMedium;
  stageAvailable: string;
  priceCents: number;
  compareAtCents?: number;
  rating: number;
  stockQty: number;
  imageUrl: string;
  badgeText?: string;
  isBestseller: boolean;
  humidityTargetPct: number;
  tempRangeF: string;
  estimatedRootDays: number;
  acclimationNotes: string;
}

export interface OrderItem {
  id: string;
  specimenId: string;
  specimenName: string;
  genus: Genus;
  imageUrl: string;
  quantity: number;
  nodeGrade: NodeGrade;
  rootingMedium: RootingMedium;
  unitPriceCents: number;
}

export interface OrderEvent {
  id: string;
  stage: PropagationStage | 'cancelled';
  title: string;
  notes: string;
  humidityPct: number;
  chamberTempF: number;
  rootLengthMm: number;
  recordedAt: string;
}

export interface ShippingAddress {
  id: string;
  label: string;
  recipientName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  operatingMode: OperatingMode;
  status: OrderStatus;
  progressPct: number;
  createdAt: string;
  estimatedShipDate: string;
  thermalProtection: ThermalProtection;
  frostHoldActive: boolean;
  deliveryWindow: 'Standard Thermal (2-Day)' | 'Overnight Priority' | 'Weekend Hold';
  shippingAddress: Omit<ShippingAddress, 'id' | 'isDefault'>;
  notes?: string;
  items: OrderItem[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  events: OrderEvent[];
}

export interface DraftTrayItem {
  specimenId: string;
  species?: Genus;
  quantity: number;
  nodeGrade: NodeGrade;
  rootingMedium: RootingMedium;
}

export interface UserSettings {
  operatingMode: OperatingMode;
  themeMode: ThemeMode;
  densityMode: DensityMode;
  frostGuardEnabled: boolean;
  frostThresholdF: number;
  autoThermalPack: boolean;
  minRootingThreshold: RootingThreshold;
  notifyStageChanges: boolean;
  notifyRestocks: boolean;
  nurserySimulatorMode: boolean;
  restockAlertIds: string[];
  savedAddresses: ShippingAddress[];
}
