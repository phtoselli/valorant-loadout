import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../components/Modal';
import { PickerGrid, SearchBox, useIncremental, useSearch } from '../../components/Picker';
import { CARD_CATEGORIES, categoryOfCard, useCardSources, type CardCategory } from '../../lib/cardSources';
import { borderForLevel } from '../../lib/catalog';
import { useCatalog } from '../../store/CatalogContext';
import { DEFAULT_CARD, SPRAY_SLOTS, useLoadouts, type Loadout } from '../../store/loadouts';
import { tourAttr } from '../../tour/steps';

type Open = null | 'card' | 'title' | 'profile' | { spray: number };

const SPRAY_SLOT_KEYS = ['identity.sprayPre', 'identity.sprayMid', 'identity.sprayPost', 'identity.sprayExtra'];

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
  const { t } = useTranslation();
  const { cardById, titleById, sprayById } = useCatalog();
  const { active } = useLoadouts();
  const [open, setOpen] = useState<Open>(null);
  const p = active.profile;
  const card = cardById.get(p.cardId ?? DEFAULT_CARD) ?? cardById.get(DEFAULT_CARD);
  const title = p.titleId ? titleById.get(p.titleId) : null;

  return (
    <aside className="identity" {...tourAttr('identity')}>
      <div className="group-label">{t('identity.title')}</div>

      <button className="id-card" {...tourAttr('id-card')} onClick={() => setOpen('card')} title={t('identity.changeCard')}>
        {card && <img src={card.largeArt} alt={card.displayName} />}
        <span className="id-card-shade" />
        <span className="id-card-level"><LevelBadge level={p.level} /></span>
        <span className="id-edit-hint">{t('identity.changeCard')}</span>
      </button>

      <button className="id-line id-name" {...tourAttr('id-name')} onClick={() => setOpen('profile')} title={t('identity.editProfile')}>
        <span className="label">{t('identity.nameLevel')}</span>
        <span className="id-value">
          {p.name}
          <em>#{p.tag}</em>
        </span>
      </button>

      <button className="id-line" onClick={() => setOpen('title')} title={t('identity.changeTitle')}>
        <span className="label">{t('identity.titleLabel')}</span>
        <span className="id-value id-title">{title?.titleText ?? t('identity.noTitle')}</span>
      </button>

      <div className="group-label" style={{ marginTop: 18 }}>{t('identity.sprays')}</div>
      <div className="spray-slots">
        {Array.from({ length: SPRAY_SLOTS }, (_, i) => {
          const s = active.sprays[i] ? sprayById.get(active.sprays[i]!) : null;
          return (
            <button key={i} className="spray-slot" onClick={() => setOpen({ spray: i })} title={t(SPRAY_SLOT_KEYS[i])}>
              {s ? <img src={s.fullTransparentIcon ?? s.displayIcon} alt={s.displayName} loading="lazy" /> : <span className="spray-empty">+</span>}
              <span className="spray-slot-label">{t(SPRAY_SLOT_KEYS[i])}</span>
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

/** Read-only identity column, used for inventories opened from a share link. */
export function IdentityView({ loadout }: { loadout: Loadout }) {
  const { t } = useTranslation();
  const { cardById, titleById, sprayById } = useCatalog();
  const p = loadout.profile;
  const card = cardById.get(p.cardId ?? DEFAULT_CARD) ?? cardById.get(DEFAULT_CARD);
  const title = p.titleId ? titleById.get(p.titleId) : null;
  return (
    <aside className="identity is-view">
      <div className="group-label">{t('identity.title')}</div>
      <div className="id-card">
        {card && <img src={card.largeArt} alt={card.displayName} />}
        <span className="id-card-shade" />
        <span className="id-card-level"><LevelBadge level={p.level} /></span>
      </div>
      <div className="id-line id-name">
        <span className="label">{t('identity.nameLevel')}</span>
        <span className="id-value">{p.name}<em>#{p.tag}</em></span>
      </div>
      <div className="id-line">
        <span className="label">{t('identity.titleLabel')}</span>
        <span className="id-value id-title">{title?.titleText ?? t('identity.noTitle')}</span>
      </div>
      <div className="group-label" style={{ marginTop: 18 }}>{t('identity.sprays')}</div>
      <div className="spray-slots">
        {Array.from({ length: SPRAY_SLOTS }, (_, i) => {
          const s = loadout.sprays[i] ? sprayById.get(loadout.sprays[i]!) : null;
          return (
            <div key={i} className="spray-slot" title={t(SPRAY_SLOT_KEYS[i])}>
              {s ? <img src={s.fullTransparentIcon ?? s.displayIcon} alt={s.displayName} loading="lazy" /> : <span className="spray-empty">–</span>}
            </div>
          );
        })}
      </div>
    </aside>
  );
}

function CardModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { cards, lang } = useCatalog();
  const { active, dispatch } = useLoadouts();
  const { index, loading } = useCardSources(lang);
  const [cat, setCat] = useState<CardCategory | 'all'>('all');
  const [contract, setContract] = useState('all');

  const catOf = useMemo(() => new Map(cards.map((c) => [c.uuid, categoryOfCard(c, index)])), [cards, index]);
  const counts = useMemo(() => {
    const m = new Map<CardCategory, number>();
    for (const c of catOf.values()) m.set(c, (m.get(c) ?? 0) + 1);
    return m;
  }, [catOf]);

  const inCategory = useMemo(
    () => (cat === 'all' ? cards : cards.filter((c) => catOf.get(c.uuid) === cat)),
    [cards, cat, catOf],
  );
  // second-level filter: which pass / agent / event inside the chosen category
  const contractOptions = useMemo(() => {
    if (cat === 'all' || !index) return [];
    const ids = new Set(inCategory.map((c) => index.byCard.get(c.uuid)?.contractId));
    return index.contracts.filter((o) => ids.has(o.uuid));
  }, [cat, index, inCategory]);
  const items = useMemo(
    () => (contract === 'all' ? inCategory : inCategory.filter((c) => index?.byCard.get(c.uuid)?.contractId === contract)),
    [inCategory, contract, index],
  );

  const pickCategory = (c: CardCategory | 'all') => {
    setCat(c);
    setContract('all');
  };

  return (
    <Modal title={t('identity.cardsTitle')} eyebrow={t('identity.title')} onClose={onClose} width={1100}>
      <div className="card-cats" {...tourAttr('card-filters')} role="radiogroup" aria-label={t('identity.filterBySource')}>
        <button role="radio" aria-checked={cat === 'all'} className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => pickCategory('all')}>
          {t('common.all')} <span className="chip-count">{cards.length}</span>
        </button>
        {CARD_CATEGORIES.filter((c) => counts.get(c)).map((c) => (
          <button
            key={c}
            role="radio"
            aria-checked={cat === c}
            className={`chip ${cat === c ? 'on' : ''}`}
            onClick={() => pickCategory(c)}
          >
            {t(`cardCategory.${c}`)} <span className="chip-count">{counts.get(c)}</span>
          </button>
        ))}
        {loading && <span className="label card-cats-loading">{t('identity.loadingPasses')}</span>}
      </div>
      <PickerGrid
        items={items}
        extraTools={
          contractOptions.length > 1 && (
            <select
              className="picker-select"
              value={contract}
              onChange={(e) => setContract(e.target.value)}
              aria-label={t('identity.filterByContract')}
            >
              <option value="all">{t(cat === 'agent' ? 'identity.allAgents' : cat === 'event' ? 'identity.allEvents' : 'identity.allPasses')}</option>
              {contractOptions.map((o) => (
                <option key={o.uuid} value={o.uuid}>{o.name}</option>
              ))}
            </select>
          )
        }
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
        placeholder={t('identity.searchCard')}
      />
    </Modal>
  );
}

function TitleModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { titles } = useCatalog();
  const { active, dispatch } = useLoadouts();
  const { q, setQ, filtered } = useSearch(titles, (t) => t.titleText ?? '');
  const { visible, sentinel } = useIncremental(filtered, 150);
  const pick = (id: string | null) => {
    dispatch({ type: 'profile', patch: { titleId: id } });
    onClose();
  };
  return (
    <Modal title={t('identity.titles')} eyebrow={t('identity.title')} onClose={onClose} width={1000}>
      <div className="picker-tools">
        <SearchBox value={q} onChange={setQ} placeholder={t('identity.searchTitle')} />
        <span className="picker-count">{t('identity.titlesCount', { count: filtered.length })}</span>
      </div>
      <div className="title-list">
        {!q && (
          <button className={`title-item ${active.profile.titleId === null ? 'on' : ''}`} onClick={() => pick(null)}>
            {t('identity.noTitle')}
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
  const { t } = useTranslation();
  const { sprays } = useCatalog();
  const { active, dispatch } = useLoadouts();
  return (
    <Modal title={t('identity.sprays')} eyebrow={t('identity.slot', { name: t(SPRAY_SLOT_KEYS[index]) })} onClose={onClose} width={1000}>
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
        allowNone={t('common.empty')}
        placeholder={t('identity.searchSpray')}
      />
    </Modal>
  );
}

function ProfileModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { cardById, titleById, borders } = useCatalog();
  const { active, dispatch } = useLoadouts();
  const [name, setName] = useState(active.profile.name);
  const [tag, setTag] = useState(active.profile.tag);
  // raw input value: 0 means the field is empty while the user is typing a new number
  const [level, setLevel] = useState(active.profile.level);
  const shownLevel = Math.min(9999, Math.max(1, Math.round(level) || 1));
  const card = cardById.get(active.profile.cardId ?? DEFAULT_CARD);
  const title = active.profile.titleId ? titleById.get(active.profile.titleId) : null;
  const border = borderForLevel(borders, shownLevel);

  const save = () => {
    dispatch({
      type: 'profile',
      patch: {
        name: name.trim().slice(0, 16) || t('profile.defaultName'),
        tag: tag.trim().replace(/^#/, '').slice(0, 5) || 'BR1',
        level: shownLevel,
      },
    });
    onClose();
  };

  return (
    <Modal
      title={t('identity.profileTitle')}
      eyebrow={t('identity.title')}
      onClose={onClose}
      width={760}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>{t('common.cancel')}</button>
          <button className="btn" onClick={save}>{t('common.save')}</button>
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
          <div className="banner-name">{name || t('profile.defaultName')}<em>#{tag || 'BR1'}</em></div>
          <div className="banner-title">{title?.titleText ?? ''}</div>
        </div>
        <div className="banner-level"><LevelBadge level={shownLevel} size="lg" /></div>
      </div>

      <div className="profile-form">
        <label className="field">
          <span className="label">{t('identity.playerName')}</span>
          <input className="input" value={name} maxLength={16} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span className="label">{t('identity.tag')}</span>
          <input className="input" value={tag} maxLength={5} onChange={(e) => setTag(e.target.value)} />
        </label>
        <label className="field field-level">
          <span className="label">{t('identity.accountLevel', { border: border?.displayName ?? '' })}</span>
          <div className="level-row">
            <input
              type="range"
              min={1}
              max={500}
              value={Math.min(shownLevel, 500)}
              onChange={(e) => setLevel(Number(e.target.value))}
            />
            <input
              className="input"
              type="number"
              min={1}
              max={9999}
              value={level > 0 ? level : ''}
              onChange={(e) => setLevel(e.target.value === '' ? 0 : Number(e.target.value))}
              onBlur={() => setLevel(shownLevel)}
            />
          </div>
        </label>
      </div>
    </Modal>
  );
}
