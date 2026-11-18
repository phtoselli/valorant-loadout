import { useEffect, useState } from 'react';
import type {
  Agent, Buddy, ContentTier, Contract, GameMap, LevelBorder, PlayerCard, PlayerTitle, Spray, Weapon,
} from './types';

const BASE = 'https://valorant-api.com/v1';

export type Lang = 'pt-BR' | 'en-US' | 'es-ES';

export interface Catalog {
  lang: Lang;
  weapons: Weapon[];
  agents: Agent[];
  cards: PlayerCard[];
  titles: PlayerTitle[];
  borders: LevelBorder[];
  buddies: Buddy[];
  sprays: Spray[];
  tiers: ContentTier[];
}

// The "random favorite skin" entry has no real art; hide it from pickers.
export const RANDOM_FAVORITE_THEME = '0d7a5bfb-4850-098e-1821-d989bbfd58a8';

const cache = new Map<string, Promise<unknown>>();

function get<T>(path: string, lang: Lang): Promise<T> {
  const sep = path.includes('?') ? '&' : '?';
  const url = `${BASE}/${path}${sep}language=${lang}`;
  let p = cache.get(url) as Promise<T> | undefined;
  if (!p) {
    p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} · ${path}`);
        return r.json();
      })
      .then((j: { data: T }) => j.data);
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

export async function loadCatalog(lang: Lang): Promise<Catalog> {
  const [weapons, agents, cards, titles, borders, buddies, sprays, tiers] = await Promise.all([
    get<Weapon[]>('weapons', lang),
    get<Agent[]>('agents?isPlayableCharacter=true', lang),
    get<PlayerCard[]>('playercards', lang),
    get<PlayerTitle[]>('playertitles', lang),
    get<LevelBorder[]>('levelborders', lang),
    get<Buddy[]>('buddies', lang),
    get<Spray[]>('sprays', lang),
    get<ContentTier[]>('contenttiers', lang),
  ]);
  return {
    lang,
    weapons,
    agents: agents
      .filter((a) => a.isPlayableCharacter)
      .sort((a, b) => a.displayName.localeCompare(b.displayName)),
    cards,
    titles: titles
      .filter((t) => t.titleText && t.titleText.trim())
      .sort((a, b) => a.titleText!.localeCompare(b.titleText!)),
    borders: [...borders].sort((a, b) => a.startingLevel - b.startingLevel),
    buddies,
    sprays: sprays.filter((s) => !s.isNullSpray),
    tiers,
  };
}

/** Contracts (battle passes, agent gear, event passes): only the card picker needs them, so they load on demand. */
export const loadContracts = (lang: Lang) => get<Contract[]>('contracts', lang);

/** Maps (with callouts and minimaps): only the Maps tab needs them, so they load on demand. */
export const loadMaps = (lang: Lang) => get<GameMap[]>('maps', lang);

/**
 * `data` keeps the last catalog that loaded, so switching language swaps the data in place
 * instead of tearing the app down (and a failed switch leaves the previous language usable).
 */
export interface CatalogState {
  data: Catalog | null;
  loading: boolean;
  error: string | null;
}

export function useCatalogLoader(lang: Lang): [CatalogState, () => void] {
  const [state, setState] = useState<CatalogState>({ data: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    loadCatalog(lang)
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((e: Error) => alive && setState((s) => ({ ...s, loading: false, error: e.message })));
    return () => {
      alive = false;
    };
  }, [lang, attempt]);
  return [state, () => setAttempt((n) => n + 1)];
}
