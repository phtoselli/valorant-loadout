import type { Ability, ContentTier, LevelBorder, Skin, SkinChroma, Weapon } from '../api/types';
import { RANDOM_FAVORITE_THEME } from '../api/valorant';
import i18n from '../i18n';

export type CategoryKey = 'Sidearm' | 'SMG' | 'Shotgun' | 'Rifle' | 'Sniper' | 'Heavy' | 'Melee';

export const categoryOf = (w: Weapon): CategoryKey =>
  w.category.replace('EEquippableCategory::', '') as CategoryKey;

export const categoryLabel = (c: CategoryKey) => i18n.t(`categories.${c}`);

/**
 * Column layout of the in-game Collection loadout grid.
 * Each column is a stack of categories; weapons inside a category are ordered by price.
 */
export const COLLECTION_COLUMNS: CategoryKey[][] = [
  ['Sidearm'],
  ['SMG', 'Shotgun'],
  ['Rifle', 'Melee'],
  ['Sniper', 'Heavy'],
];

export const weaponsByCategory = (weapons: Weapon[], cat: CategoryKey) =>
  weapons
    .filter((w) => categoryOf(w) === cat)
    .sort((a, b) => (a.shopData?.cost ?? 0) - (b.shopData?.cost ?? 0));

export const isPickableSkin = (s: Skin) => s.themeUuid !== RANDOM_FAVORITE_THEME;

/** The API's "standard" skins carry a placeholder icon, so use the weapon art for them. */
export const skinThumb = (s: Skin, w: Weapon) =>
  s.uuid === w.defaultSkinUuid
    ? w.displayIcon
    : s.displayIcon ?? s.chromas[0]?.fullRender ?? s.chromas[0]?.displayIcon ?? '';

export const chromaRender = (c: SkinChroma | undefined, fallback: string) =>
  c?.fullRender ?? c?.displayIcon ?? fallback;

/** Strip the skin name + "Nível X" noise from a chroma name to get just the variant label. */
export function chromaLabel(chroma: SkinChroma, index: number) {
  if (index === 0) return i18n.t('weapon.defaultChroma');
  const m = chroma.displayName.match(/\(([^)]+)\)/);
  return (m ? m[1] : chroma.displayName).replace(/\s+/g, ' ').trim();
}

export function levelItemLabel(item: string | null) {
  if (!item) return i18n.t('levelItem.base');
  const key = `levelItem.${item.replace('EEquippableSkinLevelItem::', '')}`;
  return i18n.exists(key) ? i18n.t(key) : i18n.t('levelItem.upgrade');
}

export const tierColor = (t: ContentTier | undefined) =>
  t ? `#${t.highlightColor.slice(0, 6)}` : 'transparent';

export const borderForLevel = (borders: LevelBorder[], level: number) => {
  let best = borders[0];
  for (const b of borders) if (b.startingLevel <= level) best = b;
  return best;
};

export const ABILITY_KEY: Record<string, string> = {
  Grenade: 'C',
  Ability1: 'Q',
  Ability2: 'E',
  Ultimate: 'X',
  Passive: 'P',
};

const ABILITY_ORDER = ['Grenade', 'Ability1', 'Ability2', 'Ultimate', 'Passive'];
export const sortAbilities = (abs: Ability[] | null) =>
  [...(abs ?? [])].sort((a, b) => ABILITY_ORDER.indexOf(a.slot) - ABILITY_ORDER.indexOf(b.slot));

/** API gradient colors are RRGGBBAA. */
export const hexa = (c: string | undefined, fallback = '#0f1923') =>
  c ? `#${c}` : fallback;
