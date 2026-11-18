import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Weapon } from '../../api/types';
import { IconInfo, IconShare } from '../../components/Icons';
import { useToast } from '../../components/Toast';
import { locale } from '../../i18n';
import { categoryLabel, COLLECTION_COLUMNS, categoryOf, weaponsByCategory } from '../../lib/catalog';
import { resolveSlot } from '../../lib/equipped';
import { loadoutPrice } from '../../lib/price';
import { encodeShare, shareUrl } from '../../lib/share';
import { useCatalog } from '../../store/CatalogContext';
import { copyText } from '../../store/crosshairs';
import { useLoadouts, type Loadout, type WeaponSlot } from '../../store/loadouts';
import { IdentityPanel } from './IdentityPanel';
import { TOUR_WEAPON, tourAttr } from '../../tour/steps';
import { WeaponStatsModal } from './WeaponStatsModal';

export function CollectionPage() {
  const { t } = useTranslation();
  const catalog = useCatalog();
  const toast = useToast();
  const { active } = useLoadouts();
  const [statsFor, setStatsFor] = useState<Weapon | null>(null);
  const [shareData, setShareData] = useState<string | null>(null);
  const custom = Object.keys(active.weapons).length;

  // Encode ahead of time: the click handler then only copies, so it stays inside the
  // browser's "user gesture" window that clipboard access requires (Safari is strict).
  useEffect(() => {
    let alive = true;
    setShareData(null);
    encodeShare(active, catalog)
      .then((d) => alive && setShareData(d))
      .catch(() => alive && setShareData(null));
    return () => {
      alive = false;
    };
  }, [active, catalog]);

  const share = async () => {
    if (!shareData) return;
    const ok = await copyText(shareUrl(shareData));
    toast(ok ? t('share.copied') : t('share.copyFailed'), !ok);
  };

  return (
    <main className="page collection">
      <div className="coll-head">
        <div>
          <div className="eyebrow">{t('collection.eyebrow')}</div>
          <h1 className="display coll-title">{t('collection.title')}</h1>
        </div>
        <div className="coll-actions">
          <button className="btn sm share-btn" onClick={share} disabled={!shareData} {...tourAttr('share-button')}>
            <IconShare /> {t('share.button')}
          </button>
          <div className="coll-meta">
            <span className="label">{t('collection.inventory')}</span>
            <strong>{active.name}</strong>
            <span className="label">
              {t('collection.customized', { custom, total: catalog.weapons.length })}
              <VpCost loadout={active} />
            </span>
          </div>
        </div>
      </div>

      <div className="coll-layout">
        <LoadoutGrid loadout={active} onStats={setStatsFor} />
        <IdentityPanel />
      </div>

      {statsFor && <WeaponStatsModal weapon={statsFor} onClose={() => setStatsFor(null)} />}
    </main>
  );
}

/** Discreet "≈ 12.345 VP" line with an explanation on hover. */
export function VpCost({ loadout }: { loadout: Loadout }) {
  const { t } = useTranslation();
  const catalog = useCatalog();
  const price = useMemo(() => loadoutPrice(loadout, catalog), [loadout, catalog]);
  if (!price.priced && !price.notForSale) return null;
  const note = [
    t('price.note'),
    price.notForSale ? t('price.notForSale', { count: price.notForSale }) : '',
  ].filter(Boolean).join(' ');
  return (
    <span className="vp-cost" title={note} {...tourAttr('vp-cost')}>
      <span className="vp-sep" aria-hidden="true">·</span>
      <IconVP />
      <span>
        {t('price.estimate', { vp: price.total.toLocaleString(locale()) })}
      </span>
      <span className="sr-only">{note}</span>
    </span>
  );
}

/** VP glyph (drawn, not a game asset). */
function IconVP() {
  return (
    <svg className="vp-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5 21 7.5v9L12 21.5 3 16.5v-9z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 8.5l4 7 4-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
    </svg>
  );
}

/**
 * The 4-column weapon grid. Editable mode links each tile to the weapon screen;
 * read-only mode (shared inventories) calls `onOpen` instead.
 */
export function LoadoutGrid({
  loadout, onStats, onOpen,
}: { loadout: Loadout; onStats?: (w: Weapon) => void; onOpen?: (w: Weapon) => void }) {
  const { t } = useTranslation();
  const { weapons } = useCatalog();
  const readOnly = !!onOpen;
  return (
    <section
      className={`loadout-grid ${readOnly ? 'is-view' : ''}`}
      aria-label={t('collection.weapons')}
      {...(readOnly ? {} : tourAttr('loadout-grid'))}
    >
      {COLLECTION_COLUMNS.map((cats, ci) => (
        <div className="loadout-col" key={ci}>
          {cats.map((cat) => {
            const list = weaponsByCategory(weapons, cat);
            if (!list.length) return null;
            return (
              <div className="loadout-group" key={cat}>
                <div className="group-label">{categoryLabel(cat)}</div>
                {list.map((w) => (
                  <WeaponTile
                    key={w.uuid}
                    weapon={w}
                    slot={loadout.weapons[w.uuid]}
                    onStats={onStats ? () => onStats(w) : undefined}
                    onOpen={onOpen ? () => onOpen(w) : undefined}
                  />
                ))}
              </div>
            );
          })}
        </div>
      ))}
    </section>
  );
}

function WeaponTile({
  weapon, slot, onStats, onOpen,
}: { weapon: Weapon; slot: WeaponSlot | undefined; onStats?: () => void; onOpen?: () => void }) {
  const { t } = useTranslation();
  const { buddyById } = useCatalog();
  const r = resolveSlot(weapon, slot, buddyById);
  const isDefault = !slot || slot.skinId === weapon.defaultSkinUuid;
  const tourWeapon = !onOpen && weapon.uuid === TOUR_WEAPON;
  const label = `${weapon.displayName}: ${r.skin.displayName}`;

  const body = (
    <>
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
    </>
  );

  return (
    <div className={`wtile ${isDefault ? '' : 'skinned'}`} data-cat={categoryOf(weapon)}>
      {onOpen ? (
        <button className="wtile-link" onClick={onOpen} aria-label={label}>{body}</button>
      ) : (
        <Link to={`/arma/${weapon.uuid}`} className="wtile-link" data-tour={tourWeapon ? 'weapon-tile' : undefined} aria-label={label}>
          {body}
        </Link>
      )}
      {onStats && weapon.weaponStats && (
        <button className="wtile-info" onClick={onStats} data-tour={tourWeapon ? 'weapon-info' : undefined} title={t('collection.weaponInfo')} aria-label={t('collection.weaponInfoFor', { name: weapon.displayName })}>
          <IconInfo />
        </button>
      )}
    </div>
  );
}
