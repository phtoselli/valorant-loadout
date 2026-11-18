/**
 * Share an inventory as a link: `#/compartilhar/<data>`.
 *
 * <data> = one mode letter + base64url:
 *   z… deflate-raw compressed JSON (CompressionStream), j… plain JSON (old browsers).
 * The JSON keeps only what the catalog can't rebuild, with ids cut to 8 hex chars:
 *   { v: 1, n: name, p: [player, tag, level, card8|0, title8|0],
 *     w: [[weapon8, skin8, variantIndex, levelIndex, buddy8|0], …], s: [spray8|0 ×4] }
 * Variants/levels travel as indexes into the skin's lists, which keeps a full inventory short.
 *
 * Opening a link is untrusted input: size caps before and after decompression, strict shape
 * checks, ids resolved only against the loaded catalog, and the result goes through the same
 * sanitizer as JSON imports.
 */
import type { useCatalog } from '../store/CatalogContext';
import { SPRAY_SLOTS, sanitizeLoadout, type Loadout, type WeaponSlot } from '../store/loadouts';

type Catalog = ReturnType<typeof useCatalog>;
type SlotTuple = [string, string, number, number, string | 0];
interface Payload {
  v: 1;
  n: string;
  p: [string, string, number, string | 0, string | 0];
  w: SlotTuple[];
  s: (string | 0)[];
}

const PREFIX = 8;
const MAX_DATA_CHARS = 4000;
const MAX_JSON_BYTES = 16 * 1024;

const short = (uuid: string) => uuid.replace(/-/g, '').slice(0, PREFIX).toLowerCase();
const isShort = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}$/.test(v);
const index = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 64 ? v : 0);

function byPrefix<T extends { uuid: string }>(list: Iterable<T>, prefix: string): T | undefined {
  for (const x of list) if (short(x.uuid) === prefix) return x;
  return undefined;
}

/* ---------- bytes <-> base64url ---------- */

function toB64(bytes: Uint8Array) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64(s: string) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const canCompress = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

/** Run bytes through a (de)compression stream, aborting past `limit` bytes (zip-bomb guard). */
async function transform(bytes: Uint8Array, stream: CompressionStream | DecompressionStream, limit: number) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw new Error('payload too large');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

/* ---------- encode ---------- */

export async function encodeShare(l: Loadout, c: Catalog): Promise<string> {
  const w: SlotTuple[] = [];
  for (const [wid, slot] of Object.entries(l.weapons)) {
    const weapon = c.weaponById.get(wid);
    const skin = weapon?.skins.find((s) => s.uuid === slot.skinId);
    if (!weapon || !skin) continue;
    w.push([
      short(weapon.uuid),
      short(skin.uuid),
      Math.max(0, skin.chromas.findIndex((x) => x.uuid === slot.chromaId)),
      Math.max(0, skin.levels.findIndex((x) => x.uuid === slot.levelId)),
      slot.buddyId ? short(slot.buddyId) : 0,
    ]);
  }
  const p = l.profile;
  const payload: Payload = {
    v: 1,
    n: l.name,
    p: [p.name, p.tag, p.level, p.cardId ? short(p.cardId) : 0, p.titleId ? short(p.titleId) : 0],
    w,
    s: l.sprays.map((s) => (s ? short(s) : 0)),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  if (canCompress) return `z${toB64(await transform(bytes, new CompressionStream('deflate-raw'), Infinity))}`;
  return `j${toB64(bytes)}`;
}

export const shareUrl = (data: string) =>
  `${window.location.origin}${window.location.pathname}#/compartilhar/${data}`;

/* ---------- decode ---------- */

export interface SharedLoadout {
  loadout: Loadout;
  /** items in the link that no longer exist in the game data (removed or renamed ids) */
  missing: number;
}

export async function decodeShare(data: string, c: Catalog): Promise<SharedLoadout | null> {
  if (!new RegExp(`^[zj][A-Za-z0-9_-]{1,${MAX_DATA_CHARS}}$`).test(data)) return null;
  try {
    let bytes = fromB64(data.slice(1));
    if (data[0] === 'z') {
      if (!canCompress) return null;
      bytes = await transform(bytes, new DecompressionStream('deflate-raw'), MAX_JSON_BYTES);
    } else if (bytes.length > MAX_JSON_BYTES) {
      return null;
    }
    return resolve(JSON.parse(new TextDecoder().decode(bytes)), c);
  } catch {
    return null;
  }
}

function resolve(raw: unknown, c: Catalog): SharedLoadout | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Partial<Payload>;
  if (r.v !== 1) return null;
  let missing = 0;

  const weapons: Record<string, WeaponSlot> = {};
  for (const slot of Array.isArray(r.w) ? r.w.slice(0, 64) : []) {
    if (!Array.isArray(slot)) continue;
    const [wp, sp, ci, li, bp] = slot;
    const weapon = isShort(wp) ? byPrefix(c.weapons, wp) : undefined;
    const skin = weapon && isShort(sp) ? byPrefix(weapon.skins, sp) : undefined;
    if (!weapon || !skin) {
      missing++;
      continue;
    }
    const buddy = isShort(bp) ? byPrefix(c.buddies, bp) : undefined;
    if (bp && !buddy) missing++;
    weapons[weapon.uuid] = {
      skinId: skin.uuid,
      chromaId: (skin.chromas[index(ci)] ?? skin.chromas[0])?.uuid ?? '',
      levelId: (skin.levels[index(li)] ?? skin.levels[0])?.uuid ?? '',
      buddyId: buddy?.uuid ?? null,
    };
  }

  const p = Array.isArray(r.p) ? r.p : [];
  const card = isShort(p[3]) ? byPrefix(c.cards, p[3]) : undefined;
  const title = isShort(p[4]) ? byPrefix(c.titles, p[4]) : undefined;
  if (p[3] && !card) missing++;
  if (p[4] && !title) missing++;
  const sprays = (Array.isArray(r.s) ? r.s.slice(0, SPRAY_SLOTS) : []).map((s) => {
    const found = isShort(s) ? byPrefix(c.sprays, s) : undefined;
    if (s && !found) missing++;
    return found?.uuid ?? null;
  });

  const loadout = sanitizeLoadout({
    name: r.n,
    profile: { name: p[0], tag: p[1], level: p[2], cardId: card?.uuid, titleId: title?.uuid ?? null },
    weapons,
    sprays,
  });
  return loadout ? { loadout, missing } : null;
}
