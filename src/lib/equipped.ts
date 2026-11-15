import type { Buddy, Skin, SkinChroma, SkinLevel, Weapon } from '../api/types';
import type { WeaponSlot } from '../store/loadouts';

export interface Resolved {
  skin: Skin;
  chroma: SkinChroma;
  level: SkinLevel;
  buddy: Buddy | null;
  render: string;
}

/** Turn a stored slot into concrete API objects, falling back to the default skin when ids are stale. */
export function resolveSlot(
  weapon: Weapon,
  slot: Partial<WeaponSlot> | undefined,
  buddyById: Map<string, Buddy>,
): Resolved {
  const skin =
    weapon.skins.find((s) => s.uuid === slot?.skinId) ??
    weapon.skins.find((s) => s.uuid === weapon.defaultSkinUuid) ??
    weapon.skins[0];
  const chroma = skin.chromas.find((c) => c.uuid === slot?.chromaId) ?? skin.chromas[0];
  const level = skin.levels.find((l) => l.uuid === slot?.levelId) ?? skin.levels[0];
  const buddy = slot?.buddyId ? buddyById.get(slot.buddyId) ?? null : null;
  const render = chroma?.fullRender ?? chroma?.displayIcon ?? skin.displayIcon ?? weapon.displayIcon;
  return { skin, chroma, level, buddy, render };
}
