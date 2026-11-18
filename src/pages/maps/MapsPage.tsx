import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import type { GameMap } from '../../api/types';
import {
  MAP_KINDS, REGION_ORDER, codename, hasMinimapTransform, indexCallouts, mapKind, sitesOf, useMaps,
  type IndexedCallout, type MapKind, type RegionKey,
} from '../../lib/maps';
import { useCatalog } from '../../store/CatalogContext';
import { tourAttr } from '../../tour/steps';

export function MapsPage() {
  const { t } = useTranslation();
  const { lang } = useCatalog();
  const { maps, error, retry } = useMaps(lang);

  if (!maps) {
    return (
      <main className="page maps mp-state">
        {error ? (
          <>
            <p>{t('maps.loadError')}</p>
            <button className="btn" onClick={retry}>{t('common.retry')}</button>
          </>
        ) : (
          <>
            <div className="eyebrow">{t('maps.loading')}</div>
            <div className="boot-bar"><i /></div>
          </>
        )}
      </main>
    );
  }
  return <MapsScreen maps={maps} />;
}

function MapsScreen({ maps }: { maps: GameMap[] }) {
  const { t, i18n } = useTranslation();
  const { mapId } = useParams();
  const navigate = useNavigate();
  const [kind, setKind] = useState<MapKind | 'all'>('standard');
  const [hover, setHover] = useState<number | null>(null);
  const [labels, setLabels] = useState(false);

  const map = (mapId && maps.find((m) => m.uuid === mapId)) || maps[0];
  const callouts = useMemo(() => indexCallouts(map), [map]);
  const sites = useMemo(() => sitesOf(map), [map]);
  const groups = useMemo(() => {
    const g = new Map<RegionKey, IndexedCallout[]>();
    for (const c of callouts) g.set(c.region, [...(g.get(c.region) ?? []), c]);
    return REGION_ORDER.filter((r) => g.has(r)).map((r) => [r, g.get(r)!] as const);
  }, [callouts]);
  const counts = useMemo(() => {
    const c = new Map<MapKind, number>();
    for (const m of maps) c.set(mapKind(m), (c.get(mapKind(m)) ?? 0) + 1);
    return c;
  }, [maps]);

  const visible = kind === 'all' ? maps : maps.filter((m) => mapKind(m) === kind);
  const code = codename(map);
  const mechKey = `maps.mechanics.${code}`;
  const mechanics = i18n.exists(mechKey) ? t(mechKey) : null;
  const plotted = hasMinimapTransform(map);

  useEffect(() => setHover(null), [map.uuid]);

  const select = (m: GameMap) => navigate(`/mapas/${m.uuid}`, { replace: true });
  const bg = map.stylizedBackgroundImage ?? map.splash;

  return (
    <main className="page maps">
      <div className="mp-bg" />
      {bg && <img key={`bg-${map.uuid}`} className="mp-bg-art" src={bg} alt="" />}

      <div className="mp-stage">
        {/* ---- left: identity & facts ---- */}
        <section className="mp-info" key={`i-${map.uuid}`} {...tourAttr('map-info')}>
          <div className="eyebrow">{t('maps.selectMap')}</div>
          <h1 className="display mp-name">{map.displayName}</h1>
          <div className="mp-badges">
            <span className="mp-badge">{t(`maps.kind.${mapKind(map)}`)}</span>
            {sites.length > 0 && <span className="mp-badge">{t('maps.sitesBadge', { count: sites.length })}</span>}
          </div>
          <dl className="mp-facts">
            {sites.length > 0 && (
              <div><dt>{t('maps.sites')}</dt><dd>{sites.join(' · ')}</dd></div>
            )}
            {map.coordinates && (
              <div><dt>{t('maps.coordinates')}</dt><dd>{map.coordinates}</dd></div>
            )}
            <div><dt>{t('maps.callouts')}</dt><dd>{callouts.length}</dd></div>
            {code && (
              <div><dt>{t('maps.codename')}</dt><dd>{code}</dd></div>
            )}
          </dl>
          {mechanics && (
            <div className="mp-card">
              <div className="group-label">{t('maps.mechanicsTitle')}</div>
              <p>{mechanics}</p>
            </div>
          )}
          {map.splash && plotted && <img className="mp-splash" src={map.splash} alt="" loading="lazy" />}
        </section>

        {/* ---- center: minimap with callouts ---- */}
        <section className="mp-view" {...tourAttr('map-minimap')}>
          {map.displayIcon ? (
            <div className="mp-minimap" key={`m-${map.uuid}`}>
              <img src={map.displayIcon} alt={t('maps.minimapAlt', { name: map.displayName })} />
              {callouts.map((c) =>
                c.pos ? (
                  <button
                    key={c.id}
                    className={`mp-dot r-${c.region} ${hover === c.id ? 'on' : ''} ${labels ? 'show' : ''}`}
                    style={{ left: `${c.pos.x * 100}%`, top: `${c.pos.y * 100}%` }}
                    onMouseEnter={() => setHover(c.id)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(c.id)}
                    onBlur={() => setHover(null)}
                    aria-label={`${c.name} · ${t(`maps.region.${c.region}`)}`}
                  >
                    <span className="mp-dot-label">{c.name}</span>
                  </button>
                ) : null,
              )}
            </div>
          ) : (
            map.splash && <img className="mp-hero" src={map.splash} alt={map.displayName} />
          )}
          {plotted && callouts.length > 0 && (
            <label className="xh-check mp-labels">
              <input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} />
              <span>{t('maps.showLabels')}</span>
            </label>
          )}
          {!map.displayIcon && !map.splash && <p className="xh-hint">{t('maps.noMinimap')}</p>}
        </section>

        {/* ---- right: callouts by region ---- */}
        <section className="mp-callouts" {...tourAttr('map-callouts')}>
          <div className="group-label">{t('maps.calloutsTitle')}</div>
          {groups.length ? (
            <div className="mp-regions">
              {groups.map(([region, list]) => (
                <div className="mp-region" key={region}>
                  <div className="mp-region-head">
                    <i className={`mp-swatch r-${region}`} aria-hidden="true" />
                    {t(`maps.region.${region}`)}
                    <span>{list.length}</span>
                  </div>
                  <ul>
                    {list.map((c) => (
                      <li key={c.id}>
                        <button
                          className={hover === c.id ? 'on' : ''}
                          onMouseEnter={() => setHover(c.id)}
                          onMouseLeave={() => setHover(null)}
                          onFocus={() => setHover(c.id)}
                          onBlur={() => setHover(null)}
                        >
                          {c.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <p className="xh-hint">{t('maps.noCallouts')}</p>
          )}
        </section>
      </div>

      {/* ---- bottom: mode filter + map grid ---- */}
      <section className="mp-select">
        <div className="card-cats mp-kinds" role="radiogroup" aria-label={t('maps.filterByKind')} {...tourAttr('map-filter')}>
          <button role="radio" aria-checked={kind === 'all'} className={`chip ${kind === 'all' ? 'on' : ''}`} onClick={() => setKind('all')}>
            {t('common.all')} <span className="chip-count">{maps.length}</span>
          </button>
          {MAP_KINDS.filter((k) => counts.get(k)).map((k) => (
            <button key={k} role="radio" aria-checked={kind === k} className={`chip ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}>
              {t(`maps.kindPlural.${k}`)} <span className="chip-count">{counts.get(k)}</span>
            </button>
          ))}
        </div>
        <div className="mp-grid" {...tourAttr('map-grid')}>
          {visible.map((m) => (
            <button
              key={m.uuid}
              className={`mp-tile ${m.uuid === map.uuid ? 'on' : ''}`}
              onClick={() => select(m)}
              aria-pressed={m.uuid === map.uuid}
              title={m.displayName}
            >
              {(m.listViewIcon ?? m.splash) && <img src={m.listViewIcon ?? m.splash ?? ''} alt="" loading="lazy" />}
              <span>{m.displayName}</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
