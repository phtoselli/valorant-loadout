import type { Weapon } from '../api/types';
import { categoryOf } from './catalog';
import type { useCatalog } from '../store/CatalogContext';
import type { Loadout } from '../store/loadouts';

type Catalog = ReturnType<typeof useCatalog>;

/**
 * Estimated store price of an inventory's skins, in VP.
 *
 * valorant-api.com has no prices, so this uses the usual store price of each edition
 * (content tier); melee skins cost twice as much. Some skins are sold above their tier's
 * usual price, so the total is an estimate. Battle pass, free and default skins have no
 * tier and are left out (they aren't bought with VP); upgrades and variants cost Radianite,
 * not VP, so they don't count either.
 */
const TIER_VP: Record<string, number> = {
  Select: 875,
  Deluxe: 1275,
  Premium: 1775,
  Exclusive: 2175,
  Ultra: 2475,
};

export interface LoadoutPrice {
  /** estimated VP for the priced skins */
  total: number;
  /** skins counted in the total */
  priced: number;
  /** customized skins left out (pass / free / unknown edition) */
  notForSale: number;
}

export function skinPrice(weapon: Weapon, tierDevName: string | undefined): number | null {
  const base = tierDevName ? TIER_VP[tierDevName] : undefined;
  if (!base) return null;
  return categoryOf(weapon) === 'Melee' ? base * 2 : base;
}

export function loadoutPrice(l: Loadout, c: Catalog): LoadoutPrice {
  let total = 0;
  let priced = 0;
  let notForSale = 0;
  for (const [wid, slot] of Object.entries(l.weapons)) {
    const weapon = c.weaponById.get(wid);
    if (!weapon || slot.skinId === weapon.defaultSkinUuid) continue;
    const skin = weapon.skins.find((s) => s.uuid === slot.skinId);
    if (!skin) continue;
    const tier = skin.contentTierUuid ? c.tierById.get(skin.contentTierUuid) : undefined;
    const vp = skinPrice(weapon, tier?.devName);
    if (vp === null) {
      notForSale++;
      continue;
    }
    total += vp;
    priced++;
  }
  return { total, priced, notForSale };
}
