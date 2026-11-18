import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Weapon } from '../../api/types';
import { IconInfo } from '../../components/Icons';
import { categoryLabel, COLLECTION_COLUMNS, categoryOf, weaponsByCategory } from '../../lib/catalog';
import { resolveSlot } from '../../lib/equipped';
import { useCatalog } from '../../store/CatalogContext';
import { useLoadouts } from '../../store/loadouts';
import { IdentityPanel } from './IdentityPanel';
import { TOUR_WEAPON, tourAttr } from '../../tour/steps';
import { WeaponStatsModal } from './WeaponStatsModal';

export function CollectionPage() {
  const { t } = useTranslation();
  const { weapons } = useCatalog();
  const { active } = useLoadouts();
  const [statsFor, setStatsFor] = useState<Weapon | null>(null);
  const custom = Object.keys(active.weapons).length;

  return (
    <main className="page collection">
      <div className="coll-head">
        <div>
          <div className="eyebrow">{t('collection.eyebrow')}</div>
          <h1 className="display coll-title">{t('collection.title')}</h1>
        </div>
        <div className="coll-meta">
          <span className="label">{t('collection.inventory')}</span>
          <strong>{active.name}</strong>
          <span className="label">{t('collection.customized', { custom, total: weapons.length })}</span>
        </div>
      </div>

      <div className="coll-layout">
        <section className="loadout-grid" aria-label={t('collection.weapons')} {...tourAttr('loadout-grid')}>
          {COLLECTION_COLUMNS.map((cats, ci) => (
            <div className="loadout-col" key={ci}>
              {cats.map((cat) => {
                const list = weaponsByCategory(weapons, cat);
                if (!list.length) return null;
                return (
                  <div className="loadout-group" key={cat}>
                    <div className="group-label">{categoryLabel(cat)}</div>
                    {list.map((w) => (
                      <WeaponTile key={w.uuid} weapon={w} onStats={() => setStatsFor(w)} />
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </section>

        <IdentityPanel />
      </div>

      {statsFor && <WeaponStatsModal weapon={statsFor} onClose={() => setStatsFor(null)} />}
    </main>
  );
}

function WeaponTile({ weapon, onStats }: { weapon: Weapon; onStats: () => void }) {
  const { t } = useTranslation();
  const { buddyById } = useCatalog();
  const { active } = useLoadouts();
  const slot = active.weapons[weapon.uuid];
  const r = resolveSlot(weapon, slot, buddyById);
  const isDefault = !slot || slot.skinId === weapon.defaultSkinUuid;
  const tourWeapon = weapon.uuid === TOUR_WEAPON;

  return (
    <div className={`wtile ${isDefault ? '' : 'skinned'}`} data-cat={categoryOf(weapon)}>
      <Link to={`/arma/${weapon.uuid}`} className="wtile-link" data-tour={tourWeapon ? 'weapon-tile' : undefined} aria-label={`${weapon.displayName}: ${r.skin.displayName}`}>
        <span className="wtile-img">
          <img src={r.render} alt="" loading="lazy" decoding="async" />
        </span>
        <span className="wtile-name">{weapon.displayName}</span>
        {!isDefault && <span className="wtile-skin">{r.skin.displayName}</span>}
        {r.buddy && (
          <span className="wtile-buddy">
            <img src={r.buddy.displayIcon} alt="" loading="lazy" />
          </span>
        )}
      </Link>
      {weapon.weaponStats && (
        <button className="wtile-info" onClick={onStats} data-tour={tourWeapon ? 'weapon-info' : undefined} title={t('collection.weaponInfo')} aria-label={t('collection.weaponInfoFor', { name: weapon.displayName })}>
          <IconInfo />
        </button>
      )}
    </div>
  );
}
