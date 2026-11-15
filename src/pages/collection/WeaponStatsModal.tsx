import { useMemo } from 'react';
import type { Weapon } from '../../api/types';
import { IconCredits, Silhouette } from '../../components/Icons';
import { Modal } from '../../components/Modal';
import { CATEGORY_LABEL, categoryOf } from '../../lib/catalog';
import { useCatalog } from '../../store/CatalogContext';

const BASE_RUN_SPEED = 6.75; // m/s, unarmed run speed in game

const nf = (v: number, d = 2) =>
  v.toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: 0 });

const after = (v: string | null | undefined, prefix: string) => (v ? v.replace(prefix, '') : null);

const PEN: Record<string, string> = { Low: 'Baixa', Medium: 'Média', High: 'Alta' };
const FEATURE: Record<string, string> = {
  Silenced: 'Silenciada',
  DualZoom: 'Zoom duplo',
  ROFIncrease: 'Cadência crescente',
};
const ALT: Record<string, string> = {
  ADS: 'Mira (ADS)',
  Shotgun: 'Rajada de chumbo',
  AirBurst: 'Explosão aérea',
};

export function WeaponStatsModal({ weapon, onClose }: { weapon: Weapon; onClose: () => void }) {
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
    { k: 'Cadência de tiro', v: `${nf(s.fireRate)} disparos/s`, p: s.fireRate / max.fireRate },
    { k: 'Velocidade de corrida', v: `${nf(BASE_RUN_SPEED * s.runSpeedMultiplier)} m/s`, p: s.runSpeedMultiplier / max.run },
    { k: 'Tempo para equipar', v: `${nf(s.equipTimeSeconds)} s`, p: max.equipMin / s.equipTimeSeconds },
    { k: 'Tempo de recarga', v: `${nf(s.reloadTimeSeconds)} s`, p: max.reloadMin / s.reloadTimeSeconds },
    { k: 'Capacidade do pente', v: `${s.magazineSize} balas`, p: s.magazineSize / max.mag },
  ];

  const shotsToKill = (dmg: number, hp: number) => (dmg > 0 ? Math.ceil(hp / (dmg * pellets)) : '—');

  return (
    <Modal
      title={weapon.displayName}
      eyebrow={weapon.shopData?.categoryText ?? CATEGORY_LABEL[categoryOf(weapon)]}
      onClose={onClose}
      width={1040}
      className="stats-modal"
    >
      <div className="stats-layout">
        <div className="stats-hero">
          <div className="stats-img">
            <img src={weapon.shopData?.newImage ?? weapon.displayIcon} alt={weapon.displayName} />
          </div>
          <div className="stats-price">
            <IconCredits />
            <span>{cost.toLocaleString('pt-BR')}</span>
            <small>créditos</small>
          </div>
          <div className="facts">
            <Fact k="Modo de disparo" v={auto ? 'Automático' : 'Semiautomático'} />
            <Fact k="Penetração" v={pen ? PEN[pen] ?? pen : '—'} />
            <Fact k="Disparo alternativo" v={alt ? ALT[alt] ?? alt : '—'} />
            {feature && <Fact k="Característica" v={FEATURE[feature] ?? feature} />}
            <Fact k="Precisão do 1º tiro" v={`${nf(s.firstBulletAccuracy)}°`} />
            {pellets > 1 && <Fact k="Projéteis por tiro" v={String(pellets)} />}
          </div>
        </div>

        <div className="stats-main">
          <div className="group-label">Dano por distância</div>
          <table className="dmg-table">
            <thead>
              <tr>
                <th>Distância</th>
                <th><Silhouette zone="head" /><span>Cabeça</span></th>
                <th><Silhouette zone="body" /><span>Corpo</span></th>
                <th><Silhouette zone="legs" /><span>Pernas</span></th>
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
                Disparos para abater {pellets > 1 ? '(todos os projéteis acertando)' : ''} · primeira faixa
              </div>
              <div className="ttk">
                {[
                  { hp: 100, label: 'Sem escudo · 100' },
                  { hp: 150, label: 'Escudo pesado · 150' },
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

          <div className="group-label" style={{ marginTop: 18 }}>Atributos</div>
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
              <div className="group-label" style={{ marginTop: 18 }}>Disparo alternativo</div>
              <div className="facts grid">
                {s.adsStats && (
                  <>
                    <Fact k="Zoom" v={`${nf(s.adsStats.zoomMultiplier)}×`} />
                    <Fact k="Cadência (ADS)" v={`${nf(s.adsStats.fireRate)}/s`} />
                    <Fact k="Corrida (ADS)" v={`${nf(BASE_RUN_SPEED * s.adsStats.runSpeedMultiplier)} m/s`} />
                    {s.adsStats.firstBulletAccuracy >= 0 && (
                      <Fact k="1º tiro (ADS)" v={`${nf(s.adsStats.firstBulletAccuracy)}°`} />
                    )}
                    {s.adsStats.burstCount > 1 && <Fact k="Rajada" v={`${s.adsStats.burstCount} tiros`} />}
                  </>
                )}
                {s.altShotgunStats && (
                  <>
                    <Fact k="Projéteis" v={String(s.altShotgunStats.shotgunPelletCount)} />
                    <Fact k="Cadência" v={`${nf(s.altShotgunStats.burstRate)}/s`} />
                  </>
                )}
                {s.airBurstStats && (
                  <>
                    <Fact k="Projéteis" v={String(s.airBurstStats.shotgunPelletCount)} />
                    <Fact k="Distância da explosão" v={`${nf(s.airBurstStats.burstDistance)} m`} />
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
