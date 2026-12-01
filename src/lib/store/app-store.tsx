'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  addAddressAction,
  advanceOrderStageAction,
  cancelOrderAction,
  createOrderAction,
  removeAddressAction,
  seedSampleOrdersAction,
  setDefaultAddressAction,
  toggleOrderHoldAction,
  toggleRestockAlertAction,
  toggleSavedSpecimenAction,
  updateSettingsAction,
} from '@/app/actions/portal';
import { SEED_SETTINGS } from '@/lib/data/seed';
import type { CreateOrderInput } from '@/lib/schemas/order';
import type { PortalSnapshot, PortalUser } from '@/lib/supabase/portal-data';
import { useToast, type ToastMessage } from '@/lib/store/toast-store';
import type {
  DraftTrayItem,
  Genus,
  NodeGrade,
  Order,
  ShippingAddress,
  Specimen,
  UserSettings,
} from '@/types/propagation';

interface AppStoreContextValue {
  user: PortalUser;
  specimens: Specimen[];
  orders: Order[];
  savedIds: string[];
  tray: DraftTrayItem[];
  settings: UserSettings;
  notify: (
    title: string,
    description?: string,
    tone?: ToastMessage['tone']
  ) => void;
  toggleSaved: (specimenId: string) => Promise<void>;
  toggleRestockAlert: (specimenId: string) => Promise<void>;
  addToTray: (item: DraftTrayItem) => void;
  updateTrayItem: (
    specimenId: string,
    patch: Partial<DraftTrayItem>,
    match?: { nodeGrade?: NodeGrade; species?: Genus }
  ) => void;
  removeFromTray: (
    specimenId: string,
    match?: { nodeGrade?: NodeGrade; species?: Genus }
  ) => void;
  clearTray: () => void;
  createOrder: (
    input: CreateOrderInput
  ) => Promise<{ ok: true; order: Order } | { ok: false; error: string }>;
  advanceOrderStage: (orderId: string) => Promise<void>;
  toggleOrderHold: (orderId: string) => Promise<void>;
  cancelOrder: (orderId: string) => Promise<void>;
  reorderToTray: (orderId: string) => void;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  addAddress: (address: Omit<ShippingAddress, 'id'>) => Promise<void>;
  removeAddress: (id: string) => Promise<void>;
  setDefaultAddress: (id: string) => Promise<void>;
  seedSampleOrders: () => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const EMPTY_TRAY: DraftTrayItem[] = [];
const emptySubscribe = () => () => {};
const trayListeners = new Set<() => void>();
let trayCacheKey: string | null = null;
let trayCacheValue: DraftTrayItem[] = EMPTY_TRAY;

function readTraySnapshot(storageKey: string): DraftTrayItem[] {
  if (typeof window === 'undefined') return EMPTY_TRAY;
  if (trayCacheKey === storageKey) return trayCacheValue;
  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : null;
    trayCacheKey = storageKey;
    trayCacheValue = Array.isArray(parsed) ? parsed : EMPTY_TRAY;
  } catch {
    trayCacheKey = storageKey;
    trayCacheValue = EMPTY_TRAY;
  }
  return trayCacheValue;
}

function writeTraySnapshot(storageKey: string, next: DraftTrayItem[]) {
  trayCacheKey = storageKey;
  trayCacheValue = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  trayListeners.forEach((l) => l());
}

function subscribeTray(listener: () => void) {
  trayListeners.add(listener);
  return () => {
    trayListeners.delete(listener);
  };
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

export function AppStoreProvider({
  initialSnapshot,
  children,
}: {
  initialSnapshot: PortalSnapshot;
  children: React.ReactNode;
}) {
  const { notify } = useToast();
  const [user] = useState<PortalUser>(initialSnapshot.user);
  const [specimens] = useState<Specimen[]>(initialSnapshot.specimens);
  const [orders, setOrders] = useState<Order[]>(initialSnapshot.orders);
  const [savedIds, setSavedIds] = useState<string[]>(initialSnapshot.savedIds);
  const [settings, setSettings] = useState<UserSettings>(
    initialSnapshot.settings
  );

  const trayStorageKey = `rooted-studio.tray.${initialSnapshot.user.id}`;
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const rawTray = useSyncExternalStore(
    subscribeTray,
    () => readTraySnapshot(trayStorageKey),
    () => EMPTY_TRAY
  );
  const tray = hydrated ? rawTray : EMPTY_TRAY;

  const setTray = useCallback(
    (updater: DraftTrayItem[] | ((prev: DraftTrayItem[]) => DraftTrayItem[])) => {
      const current = readTraySnapshot(trayStorageKey);
      const next = typeof updater === 'function' ? updater(current) : updater;
      writeTraySnapshot(trayStorageKey, next);
    },
    [trayStorageKey]
  );

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.themeMode);
    root.setAttribute('data-density', settings.densityMode);
  }, [settings.themeMode, settings.densityMode]);

  const toggleSaved = useCallback(
    async (specimenId: string) => {
      const spec = specimens.find((s) => s.id === specimenId);
      const exists = savedIds.includes(specimenId);
      const nextSaved = !exists;

      setSavedIds((prev) =>
        nextSaved
          ? [...prev, specimenId]
          : prev.filter((id) => id !== specimenId)
      );

      const res = await toggleSavedSpecimenAction(specimenId, nextSaved);
      if (!res.ok) {
        setSavedIds((prev) =>
          exists
            ? [...prev, specimenId]
            : prev.filter((id) => id !== specimenId)
        );
        notify('Could not update watchlist', res.error, 'coral');
        return;
      }

      notify(
        nextSaved ? 'Saved to Watchlist' : 'Removed from Saved',
        spec?.name,
        nextSaved ? 'lime' : 'neutral'
      );
    },
    [notify, savedIds, specimens]
  );

  const toggleRestockAlert = useCallback(
    async (specimenId: string) => {
      const active = settings.restockAlertIds.includes(specimenId);
      const nextAlert = !active;
      setSettings((prev) => ({
        ...prev,
        restockAlertIds: nextAlert
          ? [...prev.restockAlertIds, specimenId]
          : prev.restockAlertIds.filter((id) => id !== specimenId),
      }));

      const res = await toggleRestockAlertAction(specimenId, nextAlert);
      if (!res.ok) {
        setSettings((prev) => ({
          ...prev,
          restockAlertIds: active
            ? [...prev.restockAlertIds, specimenId]
            : prev.restockAlertIds.filter((id) => id !== specimenId),
        }));
        notify('Restock alert update failed', res.error, 'coral');
      }
    },
    [notify, settings.restockAlertIds]
  );

  const addToTray = useCallback(
    (item: DraftTrayItem) => {
      const spec = specimens.find((s) => s.id === item.specimenId);
      const targetSpecies = item.species ?? 'Monstera';
      setTray((prev) => {
        const existing = prev.find(
          (t) =>
            t.specimenId === item.specimenId &&
            (t.species ?? 'Monstera') === targetSpecies &&
            t.nodeGrade === item.nodeGrade &&
            t.rootingMedium === item.rootingMedium
        );
        return existing
          ? prev.map((t) =>
              t === existing
                ? { ...t, quantity: t.quantity + item.quantity }
                : t
            )
          : [...prev, { ...item, species: targetSpecies }];
      });
      notify(
        'Added to Order Tray',
        spec
          ? `${item.quantity}x ${spec.name} · ${targetSpecies} (${item.nodeGrade})`
          : undefined,
        'lime'
      );
    },
    [notify, setTray, specimens]
  );

  const updateTrayItem = useCallback(
    (
      specimenId: string,
      patch: Partial<DraftTrayItem>,
      match?: { nodeGrade?: NodeGrade; species?: Genus }
    ) => {
      setTray((prev) =>
        prev.map((item) => {
          const matchesId = item.specimenId === specimenId;
          const matchesGrade =
            !match?.nodeGrade || item.nodeGrade === match.nodeGrade;
          const matchesSpecies =
            !match?.species || (item.species ?? 'Monstera') === match.species;
          return matchesId && matchesGrade && matchesSpecies
            ? { ...item, ...patch }
            : item;
        })
      );
    },
    [setTray]
  );

  const removeFromTray = useCallback(
    (
      specimenId: string,
      match?: { nodeGrade?: NodeGrade; species?: Genus }
    ) => {
      setTray((prev) =>
        prev.filter(
          (item) =>
            !(
              item.specimenId === specimenId &&
              (!match?.nodeGrade || item.nodeGrade === match.nodeGrade) &&
              (!match?.species ||
                (item.species ?? 'Monstera') === match.species)
            )
        )
      );
    },
    [setTray]
  );

  const clearTray = useCallback(() => {
    setTray([]);
  }, [setTray]);

  const createOrder = useCallback(
    async (
      input: CreateOrderInput
    ): Promise<{ ok: true; order: Order } | { ok: false; error: string }> => {
      const res = await createOrderAction(input);
      if (!res.ok) return res;

      setOrders((prev) => [res.order, ...prev]);
      setTray([]);
      notify(
        `Order ${res.order.orderNumber} Created`,
        'Saved to Supabase & added to your Pending Orders pipeline.',
        'lime'
      );
      return res;
    },
    [notify, setTray]
  );

  const advanceOrderStage = useCallback(
    async (orderId: string) => {
      const res = await advanceOrderStageAction(orderId);
      if (!res.ok) {
        notify('Could not advance stage', res.error, 'coral');
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      notify('Propagation Stage Updated', 'Lab telemetry saved.', 'lime');
    },
    [notify]
  );

  const toggleOrderHold = useCallback(
    async (orderId: string) => {
      const res = await toggleOrderHoldAction(orderId);
      if (!res.ok) {
        notify('Hold update failed', res.error, 'coral');
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      notify('Shipping Hold Updated', undefined, 'amber');
    },
    [notify]
  );

  const cancelOrder = useCallback(
    async (orderId: string) => {
      const res = await cancelOrderAction(orderId);
      if (!res.ok) {
        notify('Cancellation failed', res.error, 'coral');
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      notify('Order Cancelled', 'Product allocation released.', 'coral');
    },
    [notify]
  );

  const reorderToTray = useCallback(
    (orderId: string) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      const next = target.items.map((item) => ({
        specimenId: item.specimenId,
        species: item.genus,
        quantity: item.quantity,
        nodeGrade: item.nodeGrade,
        rootingMedium: item.rootingMedium,
      }));
      setTray(next);
      notify(
        `Loaded ${target.orderNumber} into Tray`,
        'Ready to customize or place in New Order.',
        'lime'
      );
    },
    [notify, orders, setTray]
  );

  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>) => {
      const previous = settings;
      setSettings((prev) => ({ ...prev, ...patch }));
      const res = await updateSettingsAction(patch);
      if (!res.ok) {
        setSettings(previous);
        notify('Failed to save settings', res.error, 'coral');
        return;
      }
      notify('Settings Saved', 'Workspace preferences synced.', 'lime');
    },
    [notify, settings]
  );

  const addAddress = useCallback(
    async (address: Omit<ShippingAddress, 'id'>) => {
      const res = await addAddressAction(address);
      if (!res.ok) {
        notify('Failed to save address', res.error, 'coral');
        return;
      }
      setSettings((prev) => ({
        ...prev,
        savedAddresses: address.isDefault
          ? [
              ...prev.savedAddresses.map((a) => ({ ...a, isDefault: false })),
              res.address,
            ]
          : [...prev.savedAddresses, res.address],
      }));
      notify('Shipping Profile Saved', res.address.label, 'lime');
    },
    [notify]
  );

  const removeAddress = useCallback(
    async (id: string) => {
      const prevAddresses = settings.savedAddresses;
      setSettings((prev) => ({
        ...prev,
        savedAddresses: prev.savedAddresses.filter((a) => a.id !== id),
      }));
      const res = await removeAddressAction(id);
      if (!res.ok) {
        setSettings((prev) => ({ ...prev, savedAddresses: prevAddresses }));
        notify('Could not remove address', res.error, 'coral');
      }
    },
    [notify, settings.savedAddresses]
  );

  const setDefaultAddress = useCallback(
    async (id: string) => {
      const prevAddresses = settings.savedAddresses;
      setSettings((prev) => ({
        ...prev,
        savedAddresses: prev.savedAddresses.map((a) => ({
          ...a,
          isDefault: a.id === id,
        })),
      }));
      const res = await setDefaultAddressAction(id);
      if (!res.ok) {
        setSettings((prev) => ({ ...prev, savedAddresses: prevAddresses }));
        notify('Could not set default address', res.error, 'coral');
      }
    },
    [notify, settings.savedAddresses]
  );

  const seedSampleOrders = useCallback(async () => {
    const res = await seedSampleOrdersAction();
    if (!res.ok) {
      notify('Sample load failed', res.error, 'coral');
      return;
    }
    if (res.orders) setOrders(res.orders);
    if (res.savedIds) setSavedIds(res.savedIds);
    notify(
      'Sample Greenhouse Pipeline Loaded',
      '3 active propagation orders added.',
      'lime'
    );
  }, [notify]);

  const resetDemoData = useCallback(async () => {
    await updateSettings({
      operatingMode: SEED_SETTINGS.operatingMode,
      themeMode: SEED_SETTINGS.themeMode,
      densityMode: SEED_SETTINGS.densityMode,
      frostGuardEnabled: SEED_SETTINGS.frostGuardEnabled,
      frostThresholdF: SEED_SETTINGS.frostThresholdF,
      autoThermalPack: SEED_SETTINGS.autoThermalPack,
      minRootingThreshold: SEED_SETTINGS.minRootingThreshold,
      notifyStageChanges: SEED_SETTINGS.notifyStageChanges,
      notifyRestocks: SEED_SETTINGS.notifyRestocks,
      nurserySimulatorMode: SEED_SETTINGS.nurserySimulatorMode,
    });
  }, [updateSettings]);

  const value = useMemo<AppStoreContextValue>(
    () => ({
      user,
      specimens,
      orders,
      savedIds,
      tray,
      settings,
      notify,
      toggleSaved,
      toggleRestockAlert,
      addToTray,
      updateTrayItem,
      removeFromTray,
      clearTray,
      createOrder,
      advanceOrderStage,
      toggleOrderHold,
      cancelOrder,
      reorderToTray,
      updateSettings,
      addAddress,
      removeAddress,
      setDefaultAddress,
      seedSampleOrders,
      resetDemoData,
    }),
    [
      user,
      specimens,
      orders,
      savedIds,
      tray,
      settings,
      notify,
      toggleSaved,
      toggleRestockAlert,
      addToTray,
      updateTrayItem,
      removeFromTray,
      clearTray,
      createOrder,
      advanceOrderStage,
      toggleOrderHold,
      cancelOrder,
      reorderToTray,
      updateSettings,
      addAddress,
      removeAddress,
      setDefaultAddress,
      seedSampleOrders,
      resetDemoData,
    ]
  );

  return (
    <AppStoreContext.Provider value={value}>
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppStoreProvider');
  }
  return ctx;
}
