import { useState } from 'react';
import { Modal } from '../../components/Modal';
import { PickerGrid, SearchBox, useIncremental, useSearch } from '../../components/Picker';
import { borderForLevel } from '../../lib/catalog';
import { useCatalog } from '../../store/CatalogContext';
import { DEFAULT_CARD, SPRAY_SLOTS, useLoadouts } from '../../store/loadouts';

type Open = null | 'card' | 'title' | 'profile' | { spray: number };

const SPRAY_SLOT_LABEL = ['Pré-rodada', 'Meio da rodada', 'Pós-rodada', 'Extra'];

export function LevelBadge({ level, size = 'md' }: { level: number; size?: 'sm' | 'md' | 'lg' }) {
  const { borders } = useCatalog();
  const b = borderForLevel(borders, level);
  return (
    <span className={`lvl-badge ${size}`}>
      {b && <img src={b.levelNumberAppearance} alt="" />}
      <span>{level}</span>
    </span>
  );
}

export function IdentityPanel() {
  const { cardById, titleById, sprayById } = useCatalog();
  const { active } = useLoadouts();
  const [open, setOpen] = useState<Open>(null);
  const p = active.profile;
  const card = cardById.get(p.cardId ?? DEFAULT_CARD) ?? cardById.get(DEFAULT_CARD);
  const title = p.titleId ? titleById.get(p.titleId) : null;

  return (
    <aside className="identity">
      <div className="group-label">Identidade</div>

      <button className="id-card" onClick={() => setOpen('card')} title="Trocar card">
        {card && <img src={card.largeArt} alt={card.displayName} />}
        <span className="id-card-shade" />
        <span className="id-card-level"><LevelBadge level={p.level} /></span>
        <span className="id-edit-hint">Trocar card</span>
      </button>

      <button className="id-line id-name" onClick={() => setOpen('profile')} title="Editar nome e nível">
        <span className="label">Nome · nível</span>
        <span className="id-value">
          {p.name}
          <em>#{p.tag}</em>
        </span>
      </button>

      <button className="id-line" onClick={() => setOpen('title')} title="Trocar título">
        <span className="label">Título</span>
        <span className="id-value id-title">{title?.titleText ?? 'Sem título'}</span>
      </button>

      <div className="group-label" style={{ marginTop: 18 }}>Sprays</div>
      <div className="spray-slots">
        {Array.from({ length: SPRAY_SLOTS }, (_, i) => {
          const s = active.sprays[i] ? sprayById.get(active.sprays[i]!) : null;
          return (
            <button key={i} className="spray-slot" onClick={() => setOpen({ spray: i })} title={SPRAY_SLOT_LABEL[i]}>
              {s ? <img src={s.fullTransparentIcon ?? s.displayIcon} alt={s.displayName} loading="lazy" /> : <span className="spray-empty">+</span>}
              <span className="spray-slot-label">{SPRAY_SLOT_LABEL[i]}</span>
            </button>
          );
        })}
      </div>

      {open === 'card' && <CardModal onClose={() => setOpen(null)} />}
      {open === 'title' && <TitleModal onClose={() => setOpen(null)} />}
      {open === 'profile' && <ProfileModal onClose={() => setOpen(null)} />}
      {open && typeof open === 'object' && <SprayModal index={open.spray} onClose={() => setOpen(null)} />}
    </aside>
  );
}

function CardModal({ onClose }: { onClose: () => void }) {
  const { cards } = useCatalog();
  const { active, dispatch } = useLoadouts();
  return (
    <Modal title="Cards de jogador" eyebrow="Identidade" onClose={onClose} width={1100}>
      <PickerGrid
        items={cards}
        selected={active.profile.cardId}
        getId={(c) => c.uuid}
        getName={(c) => c.displayName}
        getImg={(c) => c.largeArt}
        onPick={(id) => {
          dispatch({ type: 'profile', patch: { cardId: id } });
          onClose();
        }}
        cell={118}
        ratio="268 / 640"
        fit="cover"
        pad={0}
        placeholder="Buscar card"
      />
    </Modal>
  );
}

function TitleModal({ onClose }: { onClose: () => void }) {
  const { titles } = useCatalog();
  const { active, dispatch } = useLoadouts();
  const { q, setQ, filtered } = useSearch(titles, (t) => t.titleText ?? '');
  const { visible, sentinel } = useIncremental(filtered, 150);
  const pick = (id: string | null) => {
    dispatch({ type: 'profile', patch: { titleId: id } });
    onClose();
  };
  return (
    <Modal title="Títulos" eyebrow="Identidade" onClose={onClose} width={1000}>
      <div className="picker-tools">
        <SearchBox value={q} onChange={setQ} placeholder="Buscar título" />
        <span className="picker-count">{filtered.length} títulos</span>
      </div>
      <div className="title-list">
        {!q && (
          <button className={`title-item ${active.profile.titleId === null ? 'on' : ''}`} onClick={() => pick(null)}>
            Sem título
          </button>
        )}
        {visible.map((t) => (
          <button
            key={t.uuid}
            className={`title-item ${active.profile.titleId === t.uuid ? 'on' : ''}`}
            onClick={() => pick(t.uuid)}
            title={t.titleText ?? ''}
          >
            {t.titleText}
          </button>
        ))}
      </div>
      {sentinel}
    </Modal>
  );
}

function SprayModal({ index, onClose }: { index: number; onClose: () => void }) {
  const { sprays } = useCatalog();
  const { active, dispatch } = useLoadouts();
  return (
    <Modal title="Sprays" eyebrow={`Slot · ${SPRAY_SLOT_LABEL[index]}`} onClose={onClose} width={1000}>
      <PickerGrid
        items={sprays}
        selected={active.sprays[index] ?? null}
        getId={(s) => s.uuid}
        getName={(s) => s.displayName}
        getImg={(s) => s.fullTransparentIcon ?? s.displayIcon}
        onPick={(id) => {
          dispatch({ type: 'spray', index, sprayId: id });
          onClose();
        }}
        allowNone="Vazio"
        placeholder="Buscar spray"
      />
    </Modal>
  );
}

function ProfileModal({ onClose }: { onClose: () => void }) {
  const { cardById, titleById, borders } = useCatalog();
  const { active, dispatch } = useLoadouts();
  const [name, setName] = useState(active.profile.name);
  const [tag, setTag] = useState(active.profile.tag);
  const [level, setLevel] = useState(active.profile.level);
  const card = cardById.get(active.profile.cardId ?? DEFAULT_CARD);
  const title = active.profile.titleId ? titleById.get(active.profile.titleId) : null;
  const border = borderForLevel(borders, level);

  const save = () => {
    dispatch({
      type: 'profile',
      patch: {
        name: name.trim().slice(0, 16) || 'Agente',
        tag: tag.trim().replace(/^#/, '').slice(0, 5) || 'BR1',
        level: Math.min(9999, Math.max(1, Math.round(level) || 1)),
      },
    });
    onClose();
  };

  return (
    <Modal
      title="Perfil do jogador"
      eyebrow="Identidade"
      onClose={onClose}
      width={760}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={save}>Salvar</button>
        </>
      }
    >
      {/* lobby-style banner preview */}
      <div className="banner-preview">
        {card && <img className="banner-art" src={card.wideArt} alt="" />}
        <div className="banner-small">
          {card && <img src={card.smallArt} alt="" />}
          {border && <img className="banner-frame" src={border.smallPlayerCardAppearance} alt="" />}
        </div>
        <div className="banner-info">
          <div className="banner-name">{name || 'Agente'}<em>#{tag || 'BR1'}</em></div>
          <div className="banner-title">{title?.titleText ?? ''}</div>
        </div>
        <div className="banner-level"><LevelBadge level={level} size="lg" /></div>
      </div>

      <div className="profile-form">
        <label className="field">
          <span className="label">Nome do jogador</span>
          <input className="input" value={name} maxLength={16} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span className="label">Tag</span>
          <input className="input" value={tag} maxLength={5} onChange={(e) => setTag(e.target.value)} />
        </label>
        <label className="field field-level">
          <span className="label">Nível da conta · moldura “{border?.displayName}”</span>
          <div className="level-row">
            <input
              type="range"
              min={1}
              max={500}
              value={Math.min(level, 500)}
              onChange={(e) => setLevel(Number(e.target.value))}
            />
            <input
              className="input"
              type="number"
              min={1}
              max={9999}
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
            />
          </div>
        </label>
      </div>
    </Modal>
  );
}
