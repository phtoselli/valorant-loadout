import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { useToast } from '../components/Toast';
import i18n from '../i18n';

export interface WeaponSlot {
  skinId: string;
  chromaId: string;
  levelId: string;
  buddyId: string | null;
}

export interface Profile {
  name: string;
  tag: string;
  level: number;
  cardId: string | null;
  titleId: string | null;
}

export const SPRAY_SLOTS = 4;

export interface Loadout {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  profile: Profile;
  /** keyed by weapon uuid; missing = default skin */
  weapons: Record<string, WeaponSlot>;
  sprays: (string | null)[];
}

interface State {
  version: 1;
  activeId: string;
  loadouts: Loadout[];
}

export const EXPORT_APP = 'valorant-loadout';
export const DEFAULT_CARD = '9fb348bc-41a0-91ad-8a3e-818035c4e561';
const STORAGE_KEY = 'vlb:state';

const uid = () =>
  (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);

export function newLoadout(name = i18n.t('inventory.defaultName')): Loadout {
  const now = Date.now();
  return {
    id: uid(),
    name,
    createdAt: now,
    updatedAt: now,
    profile: { name: i18n.t('profile.defaultName'), tag: 'BR1', level: 1, cardId: DEFAULT_CARD, titleId: null },
    weapons: {},
    sprays: Array(SPRAY_SLOTS).fill(null),
  };
}

/* ---------- validation (imports + corrupted storage) ---------- */

/*
 * Imported files come from other people (shared on Discord, forums…), so treat them as hostile:
 * every id must look like a valorant-api UUID (which also rules out keys like "__proto__"),
 * text is length-capped and stripped of control / bidi-override characters that could spoof
 * what the UI shows, and file size and inventory count are bounded so a crafted file can't
 * freeze the tab or blow the localStorage quota.
 */
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const MAX_LOADOUTS = 100;
const MAX_WEAPON_SLOTS = 64;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// C0/C1 controls, zero-width chars, bidi embeddings/overrides/isolates
const UNSAFE_CHARS = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩﻿]/g;

const text = (v: unknown, fb: string, max: number) =>
  (typeof v === 'string' ? v.replace(UNSAFE_CHARS, '').trim().slice(0, max) : '') || fb;
const uuidOr = (v: unknown, fb: string) => (typeof v === 'string' && UUID.test(v) ? v.toLowerCase() : fb);
const uuidOrNull = (v: unknown) => (typeof v === 'string' && UUID.test(v) ? v.toLowerCase() : null);
const time = (v: unknown, fb: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 && n < 8.64e15 ? n : fb;
};

export function sanitizeLoadout(raw: unknown): Loadout | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const base = newLoadout();
  const p = (r.profile && typeof r.profile === 'object' ? r.profile : {}) as Record<string, unknown>;
  const lvl = Number(p.level);
  const weapons: Record<string, WeaponSlot> = {};
  if (r.weapons && typeof r.weapons === 'object' && !Array.isArray(r.weapons)) {
    for (const [wid, slot] of Object.entries(r.weapons as Record<string, unknown>).slice(0, MAX_WEAPON_SLOTS)) {
      if (!UUID.test(wid) || !slot || typeof slot !== 'object') continue;
      const s = slot as Record<string, unknown>;
      const skinId = uuidOrNull(s.skinId);
      if (!skinId) continue;
      weapons[wid.toLowerCase()] = {
        skinId,
        chromaId: uuidOr(s.chromaId, ''),
        levelId: uuidOr(s.levelId, ''),
        buddyId: uuidOrNull(s.buddyId),
      };
    }
  }
  const sprays = Array.isArray(r.sprays) ? r.sprays.slice(0, SPRAY_SLOTS).map(uuidOrNull) : [];
  return {
    ...base,
    id: typeof r.id === 'string' && /^[\w-]{1,64}$/.test(r.id) ? r.id : base.id,
    name: text(r.name, base.name, 60),
    createdAt: time(r.createdAt, base.createdAt),
    updatedAt: time(r.updatedAt, base.updatedAt),
    profile: {
      name: text(p.name, base.profile.name, 16),
      tag: text(p.tag, base.profile.tag, 5).replace(/^#/, '') || base.profile.tag,
      level: Number.isFinite(lvl) ? Math.min(9999, Math.max(1, Math.round(lvl))) : 1,
      cardId: uuidOr(p.cardId, DEFAULT_CARD),
      titleId: uuidOrNull(p.titleId),
    },
    weapons,
    sprays: Array.from({ length: SPRAY_SLOTS }, (_, i) => sprays[i] ?? null),
  };
}

/** Accepts the app export envelope, an array, or a single loadout. */
export function parseImport(text: string): Loadout[] {
  if (text.length > MAX_IMPORT_BYTES) throw new Error(i18n.t('errors.fileTooLarge'));
  const json = JSON.parse(text);
  const list: unknown[] = Array.isArray(json)
    ? json
    : Array.isArray(json?.loadouts)
      ? json.loadouts
      : [json];
  const out = list.slice(0, MAX_LOADOUTS).map(sanitizeLoadout).filter((l): l is Loadout => !!l);
  if (!out.length) throw new Error(i18n.t('errors.noValidLoadout'));
  return out;
}

export function exportPayload(loadouts: Loadout[]) {
  return JSON.stringify(
    { app: EXPORT_APP, version: 1, exportedAt: new Date().toISOString(), loadouts },
    null,
    2,
  );
}

function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const j = JSON.parse(raw);
      const loadouts = (Array.isArray(j.loadouts) ? j.loadouts : [])
        .map(sanitizeLoadout)
        .filter(Boolean) as Loadout[];
      if (loadouts.length) {
        const activeId = loadouts.some((l) => l.id === j.activeId) ? j.activeId : loadouts[0].id;
        return { version: 1, activeId, loadouts };
      }
    }
  } catch {
    /* storage blocked or corrupted: fall through to a fresh state */
  }
  const first = newLoadout(i18n.t('inventory.defaultName'));
  return { version: 1, activeId: first.id, loadouts: [first] };
}

/* ---------- reducer ---------- */

type Action =
  | { type: 'create'; name?: string }
  | { type: 'duplicate'; id: string }
  | { type: 'rename'; id: string; name: string }
  | { type: 'remove'; id: string }
  | { type: 'select'; id: string }
  | { type: 'import'; loadouts: Loadout[] }
  | { type: 'equip'; weaponId: string; slot: WeaponSlot | null }
  | { type: 'profile'; patch: Partial<Profile> }
  | { type: 'spray'; index: number; sprayId: string | null };

function patchActive(s: State, fn: (l: Loadout) => Loadout): State {
  return {
    ...s,
    loadouts: s.loadouts.map((l) =>
      l.id === s.activeId ? { ...fn(l), updatedAt: Date.now() } : l,
    ),
  };
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'create': {
      const l = newLoadout(a.name || i18n.t('inventory.numberedName', { n: s.loadouts.length + 1 }));
      return { ...s, activeId: l.id, loadouts: [...s.loadouts, l] };
    }
    case 'duplicate': {
      const src = s.loadouts.find((l) => l.id === a.id);
      if (!src) return s;
      const now = Date.now();
      const copy: Loadout = {
        ...structuredClone(src),
        id: uid(),
        name: i18n.t('inventory.copyName', { name: src.name }).slice(0, 60),
        createdAt: now,
        updatedAt: now,
      };
      const i = s.loadouts.indexOf(src);
      const loadouts = [...s.loadouts];
      loadouts.splice(i + 1, 0, copy);
      return { ...s, activeId: copy.id, loadouts };
    }
    case 'rename':
      return {
        ...s,
        loadouts: s.loadouts.map((l) =>
          l.id === a.id ? { ...l, name: a.name.slice(0, 60) || l.name, updatedAt: Date.now() } : l,
        ),
      };
    case 'remove': {
      let loadouts = s.loadouts.filter((l) => l.id !== a.id);
      if (!loadouts.length) loadouts = [newLoadout(i18n.t('inventory.defaultName'))];
      const activeId = loadouts.some((l) => l.id === s.activeId) ? s.activeId : loadouts[0].id;
      return { ...s, activeId, loadouts };
    }
    case 'select':
      return s.loadouts.some((l) => l.id === a.id) ? { ...s, activeId: a.id } : s;
    case 'import': {
      // fresh ids so an import never overwrites an existing inventory
      const fresh = a.loadouts.map((l) => ({ ...l, id: uid() }));
      return { ...s, activeId: fresh[0].id, loadouts: [...s.loadouts, ...fresh] };
    }
    case 'equip':
      return patchActive(s, (l) => {
        const weapons = { ...l.weapons };
        if (a.slot) weapons[a.weaponId] = a.slot;
        else delete weapons[a.weaponId];
        return { ...l, weapons };
      });
    case 'profile':
      return patchActive(s, (l) => ({ ...l, profile: { ...l.profile, ...a.patch } }));
    case 'spray':
      return patchActive(s, (l) => {
        const sprays = [...l.sprays];
        sprays[a.index] = a.sprayId;
        return { ...l, sprays };
      });
  }
}

/* ---------- context ---------- */

interface Api {
  state: State;
  active: Loadout;
  dispatch: React.Dispatch<Action>;
}

const Ctx = createContext<Api | null>(null);

export function LoadoutProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const toast = useToast();
  const saveFailed = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      saveFailed.current = false;
    } catch {
      // quota exceeded or storage blocked: keep working in memory, but say so once per failure
      // streak so the user can export before closing the tab
      if (!saveFailed.current) {
        saveFailed.current = true;
        toast(i18n.t('errors.storage'), true);
      }
    }
  }, [state, toast]);

  const api = useMemo<Api>(() => {
    const active = state.loadouts.find((l) => l.id === state.activeId) ?? state.loadouts[0];
    return { state, active, dispatch };
  }, [state]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useLoadouts() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLoadouts fora do LoadoutProvider');
  return v;
}

export function downloadJson(filename: string, text: string) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const slugify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'inventario';
