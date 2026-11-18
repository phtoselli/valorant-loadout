import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Weapon } from '../../api/types';
import { IconCredits, Silhouette } from '../../components/Icons';
import { Modal } from '../../components/Modal';
import { categoryLabel, categoryOf } from '../../lib/catalog';
import { locale } from '../../i18n';
import { useCatalog } from '../../store/CatalogContext';

const BASE_RUN_SPEED = 6.75; // m/s, unarmed run speed in game

const nf = (v: number, d = 2) =>
  v.toLocaleString(locale(), { maximumFractionDigits: d, minimumFractionDigits: 0 });

const after = (v: string | null | undefined, prefix: string) => (v ? v.replace(prefix, '') : null);

// API enum suffix → i18n key; unknown values fall back to the raw enum name
const PEN: Record<string, string> = { Low: 'stats.penLow', Medium: 'stats.penMedium', High: 'stats.penHigh' };
const FEATURE: Record<string, string> = {
  Silenced: 'stats.featSilenced',
  DualZoom: 'stats.featDualZoom',
  ROFIncrease: 'stats.featROFIncrease',
};
const ALT: Record<string, string> = {
  ADS: 'stats.altADS',
  Shotgun: 'stats.altShotgun',
  AirBurst: 'stats.altAirBurst',
};

export function WeaponStatsModal({ weapon, onClose }: { weapon: Weapon; onClose: () => void }) {
  const { t } = useTranslation();
  const { weapons } = useCatalog();
  const s = weapon.weaponStats;

  // normalise bars against the whole arsenal
  const max = useMemo(() => {
    const st = weapons.map((w) => w.weaponStats).filter(Boolean) as NonNullable<Weapon['weaponStats']>[];
    return {
      fireRate: Math.max(...st.map((x) => x.fireRate)),
      mag: Math.max(...st.map((x) => x.magazineSize)),
      run: Math.max(...st.map((x) => x.runSpeedMultiplier)),
      equipMin: Math.min(...st.map((x) => x.equipTimeSeconds).filter((x) => x > 0)),
      reloadMin: Math.min(...st.map((x) => x.reloadTimeSeconds).filter((x) => x > 0)),
    };
  }, [weapons]);

  if (!s) return null;

  const pen = after(s.wallPenetration, 'EWallPenetrationDisplayType::');
  const feature = after(s.feature, 'EWeaponStatsFeature::');
  const alt = after(s.altFireType, 'EWeaponAltFireDisplayType::');
  const auto = !s.fireMode;
  const pellets = s.shotgunPelletCount > 1 ? s.shotgunPelletCount : 1;
  const cost = weapon.shopData?.cost ?? 0;

  const bars = [
    { k: t('stats.fireRate'), v: t('stats.fireRateValue', { v: nf(s.fireRate) }), p: s.fireRate / max.fireRate },
    { k: t('stats.runSpeed'), v: `${nf(BASE_RUN_SPEED * s.runSpeedMultiplier)} m/s`, p: s.runSpeedMultiplier / max.run },
    { k: t('stats.equipTime'), v: `${nf(s.equipTimeSeconds)} s`, p: max.equipMin / s.equipTimeSeconds },
    { k: t('stats.reloadTime'), v: `${nf(s.reloadTimeSeconds)} s`, p: max.reloadMin / s.reloadTimeSeconds },
    { k: t('stats.magazine'), v: t('stats.magazineValue', { v: s.magazineSize }), p: s.magazineSize / max.mag },
  ];

  const shotsToKill = (dmg: number, hp: number) => (dmg > 0 ? Math.ceil(hp / (dmg * pellets)) : '—');

  return (
    <Modal
      title={weapon.displayName}
      eyebrow={weapon.shopData?.categoryText ?? categoryLabel(categoryOf(weapon))}
      onClose={onClose}
      width={1040}
      className="stats-modal"
      tour="stats-modal"
    >
      <div className="stats-layout">
        <div className="stats-hero">
          <div className="stats-img">
            <img src={weapon.shopData?.newImage ?? weapon.displayIcon} alt={weapon.displayName} />
          </div>
          <div className="stats-price">
            <IconCredits />
            <span>{cost.toLocaleString(locale())}</span>
            <small>{t('stats.credits')}</small>
          </div>
          <div className="facts">
            <Fact k={t('stats.fireMode')} v={auto ? t('stats.auto') : t('stats.semiAuto')} />
            <Fact k={t('stats.penetration')} v={pen ? (PEN[pen] ? t(PEN[pen]) : pen) : '—'} />
            <Fact k={t('stats.altFire')} v={alt ? (ALT[alt] ? t(ALT[alt]) : alt) : '—'} />
            {feature && <Fact k={t('stats.feature')} v={FEATURE[feature] ? t(FEATURE[feature]) : feature} />}
            <Fact k={t('stats.firstShot')} v={`${nf(s.firstBulletAccuracy)}°`} />
            {pellets > 1 && <Fact k={t('stats.pellets')} v={String(pellets)} />}
          </div>
        </div>

        <div className="stats-main">
          <div className="group-label">{t('stats.damageByRange')}</div>
          <table className="dmg-table">
            <thead>
              <tr>
                <th>{t('stats.range')}</th>
                <th><Silhouette zone="head" /><span>{t('stats.head')}</span></th>
                <th><Silhouette zone="body" /><span>{t('stats.body')}</span></th>
                <th><Silhouette zone="legs" /><span>{t('stats.legs')}</span></th>
              </tr>
            </thead>
            <tbody>
              {s.damageRanges.map((d) => (
                <tr key={d.rangeStartMeters}>
                  <td className="range">{d.rangeStartMeters}–{d.rangeEndMeters} m</td>
                  <td className="head">{nf(d.headDamage, 1)}{pellets > 1 && <small>×{pellets}</small>}</td>
                  <td>{nf(d.bodyDamage, 1)}{pellets > 1 && <small>×{pellets}</small>}</td>
                  <td>{nf(d.legDamage, 1)}{pellets > 1 && <small>×{pellets}</small>}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {s.damageRanges[0] && (
            <>
              <div className="group-label" style={{ marginTop: 18 }}>
                {t('stats.shotsToKill')} {pellets > 1 ? t('stats.allPellets') : ''} · {t('stats.firstRange')}
              </div>
              <div className="ttk">
                {[
                  { hp: 100, label: t('stats.noArmor') },
                  { hp: 150, label: t('stats.heavyArmor') },
                ].map(({ hp, label }) => (
                  <div className="ttk-col" key={hp}>
                    <span className="label">{label}</span>
                    <div className="ttk-row">
                      <span><Silhouette zone="head" />{shotsToKill(s.damageRanges[0].headDamage, hp)}</span>
                      <span><Silhouette zone="body" />{shotsToKill(s.damageRanges[0].bodyDamage, hp)}</span>
                      <span><Silhouette zone="legs" />{shotsToKill(s.damageRanges[0].legDamage, hp)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="group-label" style={{ marginTop: 18 }}>{t('stats.attributes')}</div>
          <div className="bars">
            {bars.map((b) => (
              <div className="bar-row" key={b.k}>
                <span className="bar-k">{b.k}</span>
                <span className="bar" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, i) => (
                    <i key={i} className={i < Math.max(1, Math.round(b.p * 10)) ? 'on' : ''} />
                  ))}
                </span>
                <span className="bar-v">{b.v}</span>
              </div>
            ))}
          </div>

          {(s.adsStats || s.altShotgunStats || s.airBurstStats) && (
            <>
              <div className="group-label" style={{ marginTop: 18 }}>{t('stats.altFire')}</div>
              <div className="facts grid">
                {s.adsStats && (
                  <>
                    <Fact k={t('stats.zoom')} v={`${nf(s.adsStats.zoomMultiplier)}×`} />
                    <Fact k={t('stats.fireRateAds')} v={`${nf(s.adsStats.fireRate)}/s`} />
                    <Fact k={t('stats.runAds')} v={`${nf(BASE_RUN_SPEED * s.adsStats.runSpeedMultiplier)} m/s`} />
                    {s.adsStats.firstBulletAccuracy >= 0 && (
                      <Fact k={t('stats.firstShotAds')} v={`${nf(s.adsStats.firstBulletAccuracy)}°`} />
                    )}
                    {s.adsStats.burstCount > 1 && <Fact k={t('stats.burst')} v={t('stats.burstValue', { v: s.adsStats.burstCount })} />}
                  </>
                )}
                {s.altShotgunStats && (
                  <>
                    <Fact k={t('stats.altPellets')} v={String(s.altShotgunStats.shotgunPelletCount)} />
                    <Fact k={t('stats.altRate')} v={`${nf(s.altShotgunStats.burstRate)}/s`} />
                  </>
                )}
                {s.airBurstStats && (
                  <>
                    <Fact k={t('stats.altPellets')} v={String(s.airBurstStats.shotgunPelletCount)} />
                    <Fact k={t('stats.burstDistance')} v={`${nf(s.airBurstStats.burstDistance)} m`} />
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="fact">
      <span className="label">{k}</span>
      <strong>{v}</strong>
    </div>
  );
}
