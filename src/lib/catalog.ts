import type { Ability, ContentTier, LevelBorder, Skin, SkinChroma, Weapon } from '../api/types';
import { RANDOM_FAVORITE_THEME } from '../api/valorant';

export type CategoryKey = 'Sidearm' | 'SMG' | 'Shotgun' | 'Rifle' | 'Sniper' | 'Heavy' | 'Melee';

export const categoryOf = (w: Weapon): CategoryKey =>
  w.category.replace('EEquippableCategory::', '') as CategoryKey;

export const CATEGORY_LABEL: Record<CategoryKey, string> = {
  Sidearm: 'Pistolas',
  SMG: 'Submetralhadoras',
  Shotgun: 'Escopetas',
  Rifle: 'Fuzis',
  Sniper: 'Fuzis de precisão',
  Heavy: 'Armas pesadas',
  Melee: 'Corpo a corpo',
};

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
  if (index === 0) return 'Padrão';
  const m = chroma.displayName.match(/\(([^)]+)\)/);
  return (m ? m[1] : chroma.displayName).replace(/\s+/g, ' ').trim();
}

const LEVEL_ITEM_LABEL: Record<string, string> = {
  VFX: 'Efeitos visuais',
  Animation: 'Animação',
  Finisher: 'Finalizador',
  SoundEffects: 'Efeitos sonoros',
  KillCounter: 'Contador de abates',
  KillBanner: 'Banner de abate',
  KillEffect: 'Efeito de abate',
  InspectAndKill: 'Inspeção e abate',
  TopFrag: 'Top frag',
  Transformation: 'Transformação',
  HeartbeatAndMapSensor: 'Sensor de batimentos',
  FishAnimation: 'Animação do peixe',
  SongShuffle: 'Troca de música',
  AttackerDefenderSwap: 'Troca ataque/defesa',
  Randomizer: 'Aleatório',
  Voiceover: 'Narração',
};

export const levelItemLabel = (item: string | null) =>
  item ? LEVEL_ITEM_LABEL[item.replace('EEquippableSkinLevelItem::', '')] ?? 'Melhoria' : 'Base';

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
