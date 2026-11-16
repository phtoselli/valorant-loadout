import { useEffect, useState } from 'react';
import type { Contract, PlayerCard } from '../api/types';
import { loadContracts, type Lang } from '../api/valorant';

/**
 * Where a player card comes from. The API has no category field, so this is derived from:
 *  1. contracts (battle pass premium/free track, agent gear, event passes) — exact;
 *  2. the asset folder (SkinCards, VCTCaps…, *EventPass) — for cards outside any contract;
 *  3. `isHiddenIfNotOwned` — cards nobody can get anymore (beta, give-back, codes…).
 */
export type CardCategory =
  | 'battlepass'
  | 'free'
  | 'agent'
  | 'event'
  | 'collection'
  | 'esports'
  | 'limited'
  | 'other';

export const CARD_CATEGORIES: CardCategory[] = ['battlepass', 'free', 'agent', 'event', 'collection', 'esports', 'limited', 'other'];

export interface CardSource {
  category: CardCategory;
  contractId?: string;
}

export interface ContractOption {
  uuid: string;
  name: string;
  category: CardCategory;
}

export interface CardSourceIndex {
  byCard: Map<string, CardSource>;
  /** contracts that award at least one card, newest first within each category */
  contracts: ContractOption[];
}

const folderOf = (c: PlayerCard) => c.assetPath?.split('/')[4] ?? '';

/** Fallback for cards no contract hands out. */
function categoryFromFolder(card: PlayerCard): CardCategory {
  const f = folderOf(card);
  if (/EventPass/i.test(f)) return 'event';
  if (/VCT|Champ|Premier|RedbullPitStop/i.test(f)) return 'esports';
  if (/^(Default|NPE)$/i.test(f)) return 'free';
  if (/SkinCards|Bundle/i.test(f)) return 'collection';
  if (card.isHiddenIfNotOwned) return 'limited';
  if (/_BP$/i.test(f)) return 'battlepass';
  return 'other';
}

export function categoryOfCard(card: PlayerCard, index: CardSourceIndex | null): CardCategory {
  return index?.byCard.get(card.uuid)?.category ?? categoryFromFolder(card);
}

function buildIndex(contracts: Contract[]): CardSourceIndex {
  const byCard = new Map<string, CardSource>();
  const options: ContractOption[] = [];

  for (const k of contracts) {
    const rel = k.content.relationType;
    if (!rel) continue;
    // closed-beta rewards were a one-off, so they read as limited rather than a battle pass
    const isBeta = rel === 'Season' && /beta/i.test(k.displayName);
    const paid: CardCategory = isBeta ? 'limited' : rel === 'Season' ? 'battlepass' : rel === 'Agent' ? 'agent' : 'event';
    const free: CardCategory = rel === 'Season' && !isBeta ? 'free' : paid;
    let hasCard = false;

    for (const ch of k.content.chapters ?? []) {
      for (const l of ch.levels ?? []) {
        if (l.reward.type !== 'PlayerCard') continue;
        byCard.set(l.reward.uuid, { category: paid, contractId: k.uuid });
        hasCard = true;
      }
      for (const r of ch.freeRewards ?? []) {
        if (r.type !== 'PlayerCard' || byCard.has(r.uuid)) continue;
        byCard.set(r.uuid, { category: free, contractId: k.uuid });
        hasCard = true;
      }
    }
    if (hasCard) options.push({ uuid: k.uuid, name: k.displayName, category: paid });
  }

  // the API lists seasons oldest → newest; show the latest pass first
  options.reverse();
  return { byCard, contracts: options };
}

const indexCache = new Map<Lang, CardSourceIndex>();

/** Loads contracts on demand. `index` stays null while loading or if the request fails (folder fallback applies). */
export function useCardSources(lang: Lang) {
  const [index, setIndex] = useState<CardSourceIndex | null>(() => indexCache.get(lang) ?? null);
  const [loading, setLoading] = useState(!indexCache.has(lang));

  useEffect(() => {
    const cached = indexCache.get(lang);
    if (cached) {
      setIndex(cached);
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    loadContracts(lang)
      .then((cs) => {
        const idx = buildIndex(cs);
        indexCache.set(lang, idx);
        if (alive) setIndex(idx);
      })
      .catch(() => {
        /* fall back to folder-based categories */
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [lang]);

  return { index, loading };
}
