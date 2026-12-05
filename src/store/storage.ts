import { PosState, ShopSnapshot } from '../types';
import { createSeedState } from '../data/seed';

export const STORAGE_KEY = 'dvulabs_hardware_pos_demo_v2';

/** Browsers that saved the earlier sample shop pick up the real shop details. */
function renameSampleShop(state: PosState): PosState {
  const real = createSeedState().settings;
  const rename = (shop: ShopSnapshot): ShopSnapshot =>
    shop.shopName === 'Lanka Builders Hardware'
      ? { ...shop, shopName: real.shopName, address: real.address, contactNumber: real.contactNumber }
      : shop;
  return {
    ...state,
    settings: rename(state.settings),
    sales: state.sales.map((sale) => ({ ...sale, shopSnapshot: rename(sale.shopSnapshot) })),
  };
}

export function loadPosState(): PosState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      savePosState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<PosState>;
    if (
      !parsed ||
      !Array.isArray(parsed.products) ||
      !Array.isArray(parsed.sales) ||
      !Array.isArray(parsed.warranties) ||
      !Array.isArray(parsed.stockMovements) ||
      !Array.isArray(parsed.users) ||
      !Array.isArray(parsed.customers) ||
      !parsed.settings
    ) {
      const seed = createSeedState();
      savePosState(seed);
      return seed;
    }
    return renameSampleShop({
      ...createSeedState(),
      ...parsed,
    } as PosState);
  } catch {
    return createSeedState();
  }
}

export function savePosState(state: PosState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in demo mode
  }
}

export function resetPosState(): PosState {
  const seed = createSeedState();
  savePosState(seed);
  return seed;
}
