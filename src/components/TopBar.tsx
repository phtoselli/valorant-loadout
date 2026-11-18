import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router-dom';
import type { Lang } from '../api/valorant';
import { LANGS } from '../i18n';
import { useCatalog } from '../store/CatalogContext';
import { DEFAULT_CARD, useLoadouts } from '../store/loadouts';
import { Flag } from './Flags';
import { BrandGlyph, IconLayers } from './Icons';
import { InventoryDrawer } from './InventoryDrawer';
import { HelpButton } from '../tour/HelpButton';
import { tourAttr } from '../tour/steps';

export function TopBar({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const { t } = useTranslation();
  const { active, state } = useLoadouts();
  const { cardById } = useCatalog();
  const [open, setOpen] = useState(false);
  const card = cardById.get(active.profile.cardId ?? DEFAULT_CARD);

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand" aria-label={t('nav.home')}>
          <span className="brand-mark"><BrandGlyph /></span>
          <span className="brand-name">
            Loadout
            <small>builder</small>
          </span>
        </Link>

        <nav className="nav">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
            {t('nav.collection')}
          </NavLink>
          <NavLink to="/agentes" className={({ isActive }) => (isActive ? 'active' : '')} {...tourAttr('nav-agents')}>
            {t('nav.agents')}
          </NavLink>
          <NavLink to="/mapas" className={({ isActive }) => (isActive ? 'active' : '')} {...tourAttr('nav-maps')}>
            {t('nav.maps')}
          </NavLink>
          <NavLink to="/configuracoes" className={({ isActive }) => (isActive ? 'active' : '')} {...tourAttr('nav-settings')}>
            {t('nav.settings')}
          </NavLink>
        </nav>

        <div className="topbar-right">
          <HelpButton />
          <button className="inv-trigger" onClick={() => setOpen(true)} title={t('nav.savedInventories')} {...tourAttr('inventories')}>
            <IconLayers className="ico" />
            <span className="name">{active.name}</span>
            <span className="count">{state.loadouts.length}</span>
          </button>
          <label className="lang-pick" title={t(`lang.${lang}`)} {...tourAttr('language')}>
            <Flag lang={lang} className="lang-flag" />
            <select
              className="lang-select"
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              aria-label={t('lang.label')}
            >
              {LANGS.map((l) => (
                <option key={l} value={l}>{l.toUpperCase()}</option>
              ))}
            </select>
          </label>
          <div className="mini-profile">
            {card && <img src={card.displayIcon} alt="" />}
            <div className="who">
              {active.profile.name}
              <small>{t('nav.level', { level: active.profile.level })}</small>
            </div>
          </div>
        </div>
      </header>
      {open && <InventoryDrawer onClose={() => setOpen(false)} />}
    </>
  );
}
