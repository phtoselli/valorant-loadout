import { useEffect, useState } from 'react';
import type { GameMap, MapCallout } from '../api/types';
import { loadMaps, type Lang } from '../api/valorant';

export type MapKind = 'standard' | 'tdm' | 'skirmish' | 'other';
export const MAP_KINDS: MapKind[] = ['standard', 'tdm', 'skirmish', 'other'];

/**
 * Internal codename: the folder that holds the level, e.g. "Duality" for Bind
 * (/Game/Maps/Duality/Duality) or "HURM_Alley" for District (/Game/Maps/HURM/HURM_Alley/HURM_Alley).
 */
export const codename = (m: GameMap) => {
  const parts = m.mapUrl.split('/').filter(Boolean);
  return parts[parts.length - 2] ?? '';
};

/**
 * The API has no "mode" field, so the kind comes from the asset path:
 * /Maps/HURM/… = Team Deathmatch, /Maps/Duel/… = Skirmish, and standard maps are the ones
 * with bomb sites (tactical description + a minimap transform).
 */
export function mapKind(m: GameMap): MapKind {
  if (m.mapUrl.includes('/Maps/HURM/')) return 'tdm';
  if (m.mapUrl.includes('/Maps/Duel/')) return 'skirmish';
  if (m.tacticalDescription && m.xMultiplier) return 'standard';
  return 'other';
}

export type RegionKey = 'A' | 'B' | 'C' | 'Mid' | 'AttackerSide' | 'DefenderSide' | 'Other';
export const REGION_ORDER: RegionKey[] = ['A', 'B', 'C', 'Mid', 'AttackerSide', 'DefenderSide', 'Other'];

export const regionKey = (c: MapCallout): RegionKey => {
  const k = c.superRegion.replace('ECalloutSuperRegion::', '');
  return (REGION_ORDER as string[]).includes(k) ? (k as RegionKey) : 'Other';
};

/** Bomb sites present on the map, from its callouts (A, B and sometimes C). */
export function sitesOf(m: GameMap): string[] {
  const s = new Set<string>();
  for (const c of m.callouts ?? []) {
    const r = regionKey(c);
    if (r === 'A' || r === 'B' || r === 'C') s.add(r);
  }
  return [...s].sort();
}

/** True when callouts can be placed on the minimap. */
export const hasMinimapTransform = (m: GameMap) => !!m.displayIcon && !!m.xMultiplier && !!m.yMultiplier;

/** Callout position on the minimap image, 0–1 on each axis (valorant-api's documented transform). */
export const calloutPos = (m: GameMap, c: MapCallout) => ({
  x: c.location.y * m.xMultiplier + m.xScalarToAdd,
  y: c.location.x * m.yMultiplier + m.yScalarToAdd,
});

export interface IndexedCallout {
  id: number;
  name: string;
  region: RegionKey;
  pos: { x: number; y: number } | null;
}

export function indexCallouts(m: GameMap): IndexedCallout[] {
  const plot = hasMinimapTransform(m);
  return (m.callouts ?? [])
    .map((c, id) => {
      const p = plot ? calloutPos(m, c) : null;
      // drop positions that fall outside the image (bad data) instead of drawing them off-map
      const pos = p && p.x >= -0.02 && p.x <= 1.02 && p.y >= -0.02 && p.y <= 1.02 ? p : null;
      return { id, name: c.regionName, region: regionKey(c), pos };
    })
    .sort((a, b) => REGION_ORDER.indexOf(a.region) - REGION_ORDER.indexOf(b.region) || a.name.localeCompare(b.name));
}

/** Clean list: no duplicates (the API ships two "The Range"), standard maps first, then by name. */
function prepare(maps: GameMap[]): GameMap[] {
  const byName = new Map<string, GameMap>();
  for (const m of maps) byName.set(`${mapKind(m)}:${m.displayName}`, m); // later entry (newer version) wins
  return [...byName.values()].sort(
    (a, b) => MAP_KINDS.indexOf(mapKind(a)) - MAP_KINDS.indexOf(mapKind(b)) || a.displayName.localeCompare(b.displayName),
  );
}

const cache = new Map<Lang, GameMap[]>();

/** Loads maps on demand, keeping the previous language's list visible while a new one loads. */
export function useMaps(lang: Lang) {
  const [maps, setMaps] = useState<GameMap[] | null>(() => cache.get(lang) ?? null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const hit = cache.get(lang);
    if (hit) {
      setMaps(hit);
      return;
    }
    let alive = true;
    setError(null);
    loadMaps(lang)
      .then((list) => {
        const ready = prepare(list);
        cache.set(lang, ready);
        if (alive) setMaps(ready);
      })
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [lang, attempt]);

  return { maps, error, retry: () => setAttempt((n) => n + 1) };
}
