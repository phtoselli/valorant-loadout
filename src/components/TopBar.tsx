import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import type { Lang } from '../api/valorant';
import { useCatalog } from '../store/CatalogContext';
import { DEFAULT_CARD, useLoadouts } from '../store/loadouts';
import { BrandGlyph, IconLayers } from './Icons';
import { InventoryDrawer } from './InventoryDrawer';

export function TopBar({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const { active, state } = useLoadouts();
  const { cardById } = useCatalog();
  const [open, setOpen] = useState(false);
  const card = cardById.get(active.profile.cardId ?? DEFAULT_CARD);

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand" aria-label="Início">
          <span className="brand-mark"><BrandGlyph /></span>
          <span className="brand-name">
            Loadout
            <small>builder</small>
          </span>
        </Link>

        <nav className="nav">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
            Coleção
          </NavLink>
          <NavLink to="/agentes" className={({ isActive }) => (isActive ? 'active' : '')}>
            Agentes
          </NavLink>
        </nav>

        <div className="topbar-right">
          <button className="inv-trigger" onClick={() => setOpen(true)} title="Inventários salvos">
            <IconLayers className="ico" />
            <span className="name">{active.name}</span>
            <span className="count">{state.loadouts.length}</span>
          </button>
          <select
            className="lang-select"
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            aria-label="Idioma dos dados"
          >
            <option value="pt-BR">PT-BR</option>
            <option value="en-US">EN-US</option>
            <option value="es-ES">ES-ES</option>
          </select>
          <div className="mini-profile">
            {card && <img src={card.displayIcon} alt="" />}
            <div className="who">
              {active.profile.name}
              <small>Nível {active.profile.level}</small>
            </div>
          </div>
        </div>
      </header>
      {open && <InventoryDrawer onClose={() => setOpen(false)} />}
    </>
  );
}
