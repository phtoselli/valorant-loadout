import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Catalog } from '../api/valorant';
import type { Agent, ContentTier, Weapon } from '../api/types';

interface Indexed extends Catalog {
  weaponById: Map<string, Weapon>;
  agentById: Map<string, Agent>;
  tierById: Map<string, ContentTier>;
  cardById: Map<string, Catalog['cards'][number]>;
  titleById: Map<string, Catalog['titles'][number]>;
  buddyById: Map<string, Catalog['buddies'][number]>;
  sprayById: Map<string, Catalog['sprays'][number]>;
}

const Ctx = createContext<Indexed | null>(null);

const byId = <T extends { uuid: string }>(xs: T[]) => new Map(xs.map((x) => [x.uuid, x]));

export function CatalogProvider({ data, children }: { data: Catalog; children: ReactNode }) {
  const value = useMemo<Indexed>(
    () => ({
      ...data,
      weaponById: byId(data.weapons),
      agentById: byId(data.agents),
      tierById: byId(data.tiers),
      cardById: byId(data.cards),
      titleById: byId(data.titles),
      buddyById: byId(data.buddies),
      sprayById: byId(data.sprays),
    }),
    [data],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCatalog() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCatalog fora do CatalogProvider');
  return v;
}
