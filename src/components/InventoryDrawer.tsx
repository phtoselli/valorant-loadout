import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { locale } from '../i18n';
import { encodeShare, shareUrl } from '../lib/share';
import { useCatalog } from '../store/CatalogContext';
import { copyText } from '../store/crosshairs';
import {
  DEFAULT_CARD, MAX_IMPORT_BYTES, MAX_LOADOUTS, downloadJson, exportPayload, parseImport, slugify, useLoadouts,
  type Loadout,
} from '../store/loadouts';
import {
  IconCheck, IconClose, IconCopy, IconDownload, IconEdit, IconPlus, IconShare, IconTrash, IconUpload,
} from './Icons';
import { tourAttr } from '../tour/steps';
import { useToast } from './Toast';

const fmtDate = (ts: number) =>
  new Intl.DateTimeFormat(locale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(ts);

export function InventoryDrawer({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { state, dispatch } = useLoadouts();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      // check the size before reading, so a huge file is never loaded into memory
      if (file.size > MAX_IMPORT_BYTES) throw new Error(t('errors.fileTooLarge'));
      const room = MAX_LOADOUTS - state.loadouts.length;
      if (room <= 0) throw new Error(t('errors.limitReached', { max: MAX_LOADOUTS }));
      const list = parseImport(await file.text()).slice(0, room);
      dispatch({ type: 'import', loadouts: list });
      toast(t('inventory.imported', { count: list.length }));
    } catch (e) {
      toast(e instanceof SyntaxError ? t('errors.invalidJson') : (e as Error).message, true);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return createPortal(
    <div className="drawer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-label={t('inventory.title')} data-tour="drawer">
        <div className="drawer-head">
          <div>
            <div className="eyebrow">{t('inventory.savedHere')}</div>
            <div className="display drawer-title">{t('inventory.title')}</div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={t('common.close')}><IconClose /></button>
        </div>

        <div className="drawer-list">
          {state.loadouts.map((l) => (
            <LoadoutRow key={l.id} loadout={l} active={l.id === state.activeId} onPicked={onClose} />
          ))}
        </div>

        <div className="drawer-foot">
          <button className="btn sm" onClick={() => dispatch({ type: 'create' })}>
            <IconPlus /> {t('inventory.new')}
          </button>
          <button className="btn ghost sm" onClick={() => fileRef.current?.click()}>
            <IconUpload /> {t('inventory.import')}
          </button>
          <button
            className="btn ghost sm"
            onClick={() => {
              downloadJson(`${t('inventory.exportFile')}.json`, exportPayload(state.loadouts));
              toast(t('inventory.exportedAll'));
            }}
          >
            <IconDownload /> {t('inventory.exportAll')}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => onImport(e.target.files?.[0])}
          />
        </div>
      </aside>
    </div>,
    document.body,
  );
}

function LoadoutRow({ loadout, active, onPicked }: { loadout: Loadout; active: boolean; onPicked: () => void }) {
  const { t } = useTranslation();
  const { dispatch } = useLoadouts();
  const catalog = useCatalog();
  const { cardById } = catalog;
  const toast = useToast();
  const [shareData, setShareData] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(loadout.name);
  const [confirmDel, setConfirmDel] = useState(false);
  const card = cardById.get(loadout.profile.cardId ?? DEFAULT_CARD);
  const custom = Object.keys(loadout.weapons).length;

  useEffect(() => {
    if (!confirmDel) return;
    const t = setTimeout(() => setConfirmDel(false), 3000);
    return () => clearTimeout(t);
  }, [confirmDel]);

  // Encode ahead of time: the click handler then only copies, so it stays inside the
  // browser's "user gesture" window that clipboard access requires (Safari is strict).
  useEffect(() => {
    let alive = true;
    setShareData(null);
    encodeShare(loadout, catalog)
      .then((d) => alive && setShareData(d))
      .catch(() => alive && setShareData(null));
    return () => {
      alive = false;
    };
  }, [loadout, catalog]);

  const share = async () => {
    if (!shareData) return;
    const ok = await copyText(shareUrl(shareData));
    toast(ok ? t('share.copied') : t('share.copyFailed'), !ok);
  };

  const commit = () => {
    dispatch({ type: 'rename', id: loadout.id, name: name.trim() });
    setEditing(false);
  };

  const startEditing = () => {
    setName(loadout.name);
    setEditing(true);
  };

  const content = (
    <>
      {card && <img src={card.wideArt} alt="" className="inv-row-art" loading="lazy" />}
      <span className="inv-row-text">
        {editing ? (
          <input
            className="input"
            value={name}
            autoFocus
            maxLength={60}
            aria-label={t('inventory.nameLabel')}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') {
                e.stopPropagation();
                setEditing(false);
              }
            }}
          />
        ) : (
          <span className="inv-row-name">{loadout.name}</span>
        )}
        <span className="inv-row-meta">
          {loadout.profile.name}#{loadout.profile.tag} · {t('inventory.customized', { count: custom })} · {fmtDate(loadout.updatedAt)}
        </span>
      </span>
      {active && <span className="inv-row-badge">{t('inventory.active')}</span>}
    </>
  );

  return (
    <div className={`inv-row ${active ? 'active' : ''}`}>
      {/* an <input> can't live inside a <button>, so the row becomes a plain block while renaming */}
      {editing ? (
        <div className="inv-row-main">{content}</div>
      ) : (
        <button
          className="inv-row-main"
          onClick={() => {
            dispatch({ type: 'select', id: loadout.id });
            onPicked();
          }}
        >
          {content}
        </button>
      )}
      <div className="inv-row-actions">
        {editing ? (
          <button className="icon-btn" onClick={commit} title={t('inventory.saveName')}><IconCheck /></button>
        ) : (
          <button className="icon-btn" onClick={startEditing} title={t('inventory.rename')}><IconEdit /></button>
        )}
        <button
          className="icon-btn"
          onClick={share}
          disabled={!shareData}
          title={t('share.button')}
          aria-label={t('share.buttonFor', { name: loadout.name })}
          {...(active ? tourAttr('share-button') : {})}
        >
          <IconShare />
        </button>
        <button className="icon-btn" onClick={() => dispatch({ type: 'duplicate', id: loadout.id })} title={t('inventory.duplicate')}>
          <IconCopy />
        </button>
        <button
          className="icon-btn"
          title={t('inventory.export')}
          onClick={() => {
            downloadJson(`${slugify(loadout.name)}.json`, exportPayload([loadout]));
            toast(t('inventory.exported'));
          }}
        >
          <IconDownload />
        </button>
        <button
          className={`icon-btn ${confirmDel ? 'danger-on' : ''}`}
          title={confirmDel ? t('inventory.confirmDelete') : t('inventory.delete')}
          onClick={() => {
            if (!confirmDel) return setConfirmDel(true);
            dispatch({ type: 'remove', id: loadout.id });
            toast(t('inventory.deleted'));
          }}
        >
          {confirmDel ? <IconCheck /> : <IconTrash />}
        </button>
      </div>
    </div>
  );
}
