import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useParams } from 'react-router-dom';
import type { Skin, Weapon } from '../../api/types';
import {
  IconBack, IconCheck, IconInfo, IconPlay, IconReset, IconStop,
} from '../../components/Icons';
import { SearchBox, useIncremental, useSearch } from '../../components/Picker';
import { useToast } from '../../components/Toast';
import {
  categoryLabel, categoryOf, chromaLabel, isPickableSkin, levelItemLabel, skinThumb, tierColor,
} from '../../lib/catalog';
import { resolveSlot } from '../../lib/equipped';
import { useCatalog } from '../../store/CatalogContext';
import { useLoadouts, type WeaponSlot } from '../../store/loadouts';
import { WeaponStatsModal } from './WeaponStatsModal';
import { tourAttr } from '../../tour/steps';

export function WeaponPage() {
  const { weaponId } = useParams();
  const { weaponById } = useCatalog();
  const { active } = useLoadouts();
  const weapon = weaponId ? weaponById.get(weaponId) : undefined;
  if (!weapon) return <Navigate to="/" replace />;
  // the preview is seeded from the equipped slot, so start over when the weapon or the inventory changes
  return <WeaponScreen key={`${weapon.uuid}:${active.id}`} weapon={weapon} />;
}

const slotEq = (a: WeaponSlot, b: WeaponSlot) =>
  a.skinId === b.skinId && a.chromaId === b.chromaId && a.levelId === b.levelId && a.buddyId === b.buddyId;

function WeaponScreen({ weapon }: { weapon: Weapon }) {
  const { t } = useTranslation();
  const { buddyById, tierById } = useCatalog();
  const { active, dispatch } = useLoadouts();
  const toast = useToast();

  const equippedSlot = useMemo<WeaponSlot>(() => {
    const r = resolveSlot(weapon, active.weapons[weapon.uuid], buddyById);
    return { skinId: r.skin.uuid, chromaId: r.chroma.uuid, levelId: r.level.uuid, buddyId: r.buddy?.uuid ?? null };
  }, [weapon, active.weapons, buddyById]);

  const [preview, setPreview] = useState<WeaponSlot>(equippedSlot);
  const [tab, setTab] = useState<'skins' | 'buddies'>('skins');
  const [video, setVideo] = useState<string | null>(null);
  const [stats, setStats] = useState(false);

  const r = resolveSlot(weapon, preview, buddyById);
  const tier = r.skin.contentTierUuid ? tierById.get(r.skin.contentTierUuid) : undefined;
  const isEquipped = slotEq(preview, equippedSlot);
  const isMelee = categoryOf(weapon) === 'Melee';

  useEffect(() => setVideo(null), [preview.skinId]);

  const pickSkin = (s: Skin) =>
    setPreview((p) => ({
      ...p,
      skinId: s.uuid,
      chromaId: s.chromas[0]?.uuid ?? '',
      // default to the fully upgraded level, like an owned skin
      levelId: s.levels[s.levels.length - 1]?.uuid ?? '',
    }));

  const equip = () => {
    const isDefault = preview.skinId === weapon.defaultSkinUuid && !preview.buddyId;
    dispatch({ type: 'equip', weaponId: weapon.uuid, slot: isDefault ? null : preview });
    toast(t('weapon.equippedToast', { name: weapon.displayName }));
  };

  const reset = () => {
    const def = weapon.skins.find((s) => s.uuid === weapon.defaultSkinUuid) ?? weapon.skins[0];
    setPreview({ skinId: def.uuid, chromaId: def.chromas[0].uuid, levelId: def.levels[0].uuid, buddyId: null });
  };

  const levelIndex = r.skin.levels.findIndex((l) => l.uuid === r.level.uuid);

  return (
    <main className="page wscreen" style={{ '--tier': tierColor(tier) } as React.CSSProperties}>
      {r.skin.wallpaper && <img className="wscreen-wall" src={r.skin.wallpaper} alt="" />}

      <div className="wscreen-head">
        <Link to="/" className="icon-btn" aria-label={t('weapon.back')}><IconBack /></Link>
        <div className="crumbs">
          <Link to="/">{t('nav.collection')}</Link>
          <span>/</span>
          <span className="label">{categoryLabel(categoryOf(weapon))}</span>
          <span>/</span>
          <strong>{weapon.displayName}</strong>
        </div>
        {weapon.weaponStats && (
          <button className="btn ghost sm" onClick={() => setStats(true)}>
            <IconInfo /> {t('weapon.info')}
          </button>
        )}
      </div>

      <div className="wscreen-body">
        {/* ---------- left: skins / buddies ---------- */}
        <section className="wpanel wlist" {...tourAttr('skin-list')}>
          <div className="wtabs" role="tablist">
            <button role="tab" aria-selected={tab === 'skins'} className={tab === 'skins' ? 'on' : ''} onClick={() => setTab('skins')}>
              {t('weapon.skins')} <span>{weapon.skins.filter(isPickableSkin).length}</span>
            </button>
            {!isMelee && (
              <button role="tab" aria-selected={tab === 'buddies'} className={tab === 'buddies' ? 'on' : ''} onClick={() => setTab('buddies')} {...tourAttr('buddies-tab')}>
                {t('weapon.buddies')}
              </button>
            )}
          </div>
          {tab === 'skins' ? (
            <SkinList weapon={weapon} selected={preview.skinId} equipped={equippedSlot.skinId} onPick={pickSkin} />
          ) : (
            <BuddyList selected={preview.buddyId} onPick={(id) => setPreview((p) => ({ ...p, buddyId: id }))} />
          )}
        </section>

        {/* ---------- center: stage ---------- */}
        <section className="wstage">
          <div className="wstage-title">
            {tier && (
              <span className="tier-tag">
                <img src={tier.displayIcon} alt="" />
                {tier.displayName}
              </span>
            )}
            <h1 className="display">{r.skin.displayName}</h1>
            {r.skin.chromas.length > 1 && (
              <div className="label">{t('weapon.variant', { name: chromaLabel(r.chroma, r.skin.chromas.indexOf(r.chroma)) })}</div>
            )}
          </div>

          <div className="wstage-view">
            {video ? (
              <video key={video} className="wstage-video" src={video} autoPlay controls playsInline onEnded={() => setVideo(null)} />
            ) : (
              <img key={r.render} className="wstage-img" src={r.render} alt={r.skin.displayName} />
            )}
            {r.buddy && !video && (
              <div className="wstage-buddy" title={r.buddy.displayName}>
                <img src={r.buddy.displayIcon} alt="" />
              </div>
            )}
          </div>

          {r.buddy && (
            <div className="wstage-buddy-name label">{t('weapon.buddyLabel', { name: r.buddy.displayName })}</div>
          )}
        </section>

        {/* ---------- right: variants / levels / equip ---------- */}
        <section className="wpanel wside" {...tourAttr('weapon-side')}>
          {r.skin.chromas.length > 1 && (
            <div className="wside-block">
              <div className="group-label">{t('weapon.variants')}</div>
              <div className="swatches">
                {r.skin.chromas.map((c, i) => (
                  <button
                    key={c.uuid}
                    className={`swatch ${c.uuid === r.chroma.uuid ? 'on' : ''}`}
                    onClick={() => setPreview((p) => ({ ...p, chromaId: c.uuid }))}
                    title={chromaLabel(c, i)}
                  >
                    <img src={c.swatch ?? c.fullRender ?? ''} alt={chromaLabel(c, i)} />
                  </button>
                ))}
              </div>
              {r.chroma.streamedVideo && (
                <button className="chip" onClick={() => setVideo(video === r.chroma.streamedVideo ? null : r.chroma.streamedVideo)}>
                  {video === r.chroma.streamedVideo ? <IconStop /> : <IconPlay />} {t('weapon.variantPreview')}
                </button>
              )}
            </div>
          )}

          {r.skin.levels.length > 1 && (
            <div className="wside-block">
              <div className="group-label">{t('weapon.levels')}</div>
              <div className="levels">
                {r.skin.levels.map((l, i) => (
                  <div key={l.uuid} className={`level-row-item ${i <= levelIndex ? 'unlocked' : ''} ${l.uuid === r.level.uuid ? 'on' : ''}`}>
                    <button className="level-main" onClick={() => setPreview((p) => ({ ...p, levelId: l.uuid }))}>
                      <span className="level-num">{i + 1}</span>
                      <span className="level-text">
                        <strong>{t('weapon.level', { n: i + 1 })}</strong>
                        <small>{levelItemLabel(l.levelItem)}</small>
                      </span>
                    </button>
                    {l.streamedVideo && (
                      <button
                        className={`level-play ${video === l.streamedVideo ? 'on' : ''}`}
                        onClick={() => setVideo(video === l.streamedVideo ? null : l.streamedVideo)}
                        aria-label={t('weapon.levelVideo', { n: i + 1 })}
                      >
                        {video === l.streamedVideo ? <IconStop /> : <IconPlay />}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {r.skin.levels.length <= 1 && r.skin.chromas.length <= 1 && (
            <div className="wside-block wside-note">
              <div className="group-label">{t('weapon.details')}</div>
              <p>{t('weapon.noUpgrades')}</p>
            </div>
          )}

          <div className="wside-actions">
            <button className="btn equip" onClick={equip} disabled={isEquipped} {...tourAttr('equip')}>
              {isEquipped ? (<><IconCheck /> {t('weapon.equipped')}</>) : t('weapon.equip')}
            </button>
            <button className="btn ghost sm" onClick={reset} title={t('weapon.resetHint')}>
              <IconReset /> {t('weapon.reset')}
            </button>
          </div>
        </section>
      </div>

      {stats && <WeaponStatsModal weapon={weapon} onClose={() => setStats(false)} />}
    </main>
  );
}

/* ---------------- skin list ---------------- */

function SkinList({ weapon, selected, equipped, onPick }: {
  weapon: Weapon; selected: string; equipped: string; onPick: (s: Skin) => void;
}) {
  const { t } = useTranslation();
  const { tiers, tierById } = useCatalog();
  const [tierFilter, setTierFilter] = useState<string | 'all'>('all');
  const skins = useMemo(() => {
    const list = weapon.skins.filter(isPickableSkin);
    const def = list.filter((s) => s.uuid === weapon.defaultSkinUuid);
    const rest = list
      .filter((s) => s.uuid !== weapon.defaultSkinUuid)
      .sort((a, b) => a.displayName.localeCompare(b.displayName));
    return [...def, ...rest];
  }, [weapon]);
  const byTier = useMemo(
    () => (tierFilter === 'all' ? skins : skins.filter((s) => (s.contentTierUuid ?? 'none') === tierFilter)),
    [skins, tierFilter],
  );
  const { q, setQ, filtered } = useSearch(byTier, (s) => s.displayName);
  const { visible, sentinel } = useIncremental(filtered, 60);
  const sortedTiers = [...tiers].sort((a, b) => a.rank - b.rank);
  const present = new Set(skins.map((s) => s.contentTierUuid ?? 'none'));

  return (
    <>
      <div className="wlist-tools">
        <SearchBox value={q} onChange={setQ} placeholder={t('weapon.searchSkin', { name: weapon.displayName })} />
        <div className="tier-chips">
          <button className={`chip ${tierFilter === 'all' ? 'on' : ''}`} onClick={() => setTierFilter('all')}>{t('weapon.allTiers')}</button>
          {sortedTiers.filter((t) => present.has(t.uuid)).map((t) => (
            <button
              key={t.uuid}
              className={`chip ${tierFilter === t.uuid ? 'on' : ''}`}
              onClick={() => setTierFilter(t.uuid)}
              title={t.displayName}
            >
              <img src={t.displayIcon} alt="" /> {t.devName}
            </button>
          ))}
          {present.has('none') && (
            <button className={`chip ${tierFilter === 'none' ? 'on' : ''}`} onClick={() => setTierFilter('none')}>{t('weapon.otherTiers')}</button>
          )}
        </div>
      </div>
      <div className="skin-grid">
        {visible.map((s) => {
          const tier = s.contentTierUuid ? tierById.get(s.contentTierUuid) : undefined;
          return (
            <button
              key={s.uuid}
              className={`skin-cell ${s.uuid === selected ? 'on' : ''}`}
              style={{ '--tc': tierColor(tier) } as React.CSSProperties}
              onClick={() => onPick(s)}
              title={s.displayName}
            >
              <span className="skin-cell-img"><img src={skinThumb(s, weapon)} alt="" loading="lazy" decoding="async" /></span>
              <span className="skin-cell-name">{s.displayName}</span>
              {tier && <img className="skin-cell-tier" src={tier.displayIcon} alt="" />}
              {s.uuid === equipped && <span className="skin-cell-eq" title={t('weapon.equippedMark')} />}
            </button>
          );
        })}
      </div>
      {sentinel}
      {!filtered.length && <div className="empty">{t('weapon.noSkins')}</div>}
    </>
  );
}

/* ---------------- buddy list ---------------- */

function BuddyList({ selected, onPick }: { selected: string | null; onPick: (id: string | null) => void }) {
  const { t } = useTranslation();
  const { buddies } = useCatalog();
  const { q, setQ, filtered } = useSearch(buddies, (b) => b.displayName);
  const { visible, sentinel } = useIncremental(filtered, 90);
  return (
    <>
      <div className="wlist-tools">
        <SearchBox value={q} onChange={setQ} placeholder={t('weapon.searchBuddy')} />
      </div>
      <div className="skin-grid buddies">
        {!q && (
          <button className={`skin-cell ${selected === null ? 'on' : ''}`} onClick={() => onPick(null)}>
            <span className="skin-cell-img"><span className="pick-none">{t('weapon.none')}</span></span>
            <span className="skin-cell-name">{t('weapon.noBuddy')}</span>
          </button>
        )}
        {visible.map((b) => (
          <button key={b.uuid} className={`skin-cell ${selected === b.uuid ? 'on' : ''}`} onClick={() => onPick(b.uuid)} title={b.displayName}>
            <span className="skin-cell-img"><img src={b.displayIcon} alt="" loading="lazy" decoding="async" /></span>
            <span className="skin-cell-name">{b.displayName}</span>
          </button>
        ))}
      </div>
      {sentinel}
    </>
  );
}
