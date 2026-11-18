import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconCheck, IconCopy, IconEdit, IconReset, IconTrash } from '../../components/Icons';
import { useToast } from '../../components/Toast';
import {
  CUSTOM_COLOR, LIMITS, PALETTE, defaultCrosshair, encodeCrosshair, parseCrosshair,
  type Crosshair, type LineGroup,
} from '../../lib/crosshair';
import { copyText, useSavedCrosshairs, type SavedCrosshair } from '../../store/crosshairs';
import { tourAttr } from '../../tour/steps';
import { CrosshairPreview, type PreviewBg } from './CrosshairPreview';
import { PRESETS, type Preset } from './presets';

type Tab = 'arsenal' | 'builder' | 'saved';
type Draft = { x: Crosshair; name: string; editingId: string | null };

const newDraft = (): Draft => ({ x: defaultCrosshair(), name: '', editingId: null });

export function SettingsPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const saved = useSavedCrosshairs();
  const [tab, setTab] = useState<Tab>('arsenal');
  const [draft, setDraft] = useState<Draft>(newDraft);
  const [bg, setBg] = useState<PreviewBg>('scene');

  useEffect(() => {
    if (saved.saveFailed) toast(t('errors.storage'), true);
  }, [saved.saveFailed, toast, t]);

  const copy = async (code: string) => {
    const ok = await copyText(code);
    toast(ok ? t('crosshair.copied') : t('crosshair.copyFailed'), !ok);
  };

  const edit = (code: string, name: string, editingId: string | null) => {
    const x = parseCrosshair(code);
    if (!x) return toast(t('crosshair.invalid'), true);
    setDraft({ x, name, editingId });
    setTab('builder');
  };

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'arsenal', label: t('crosshair.tabArsenal') },
    { id: 'builder', label: t('crosshair.tabBuilder') },
    { id: 'saved', label: t('crosshair.tabSaved'), count: saved.items.length },
  ];

  return (
    <main className="page settings">
      <div className="set-head">
        <div>
          <div className="eyebrow">{t('settings.eyebrow')}</div>
          <h1 className="display set-title">{t('crosshair.title')}</h1>
        </div>
        <div className="set-tabs" role="tablist" aria-label={t('crosshair.title')}>
          {tabs.map((tb) => (
            <button
              key={tb.id}
              role="tab"
              aria-selected={tab === tb.id}
              className={tab === tb.id ? 'on' : ''}
              onClick={() => setTab(tb.id)}
              {...tourAttr(`crosshair-tab-${tb.id}`)}
            >
              {tb.label}
              {tb.count !== undefined && <span>{tb.count}</span>}
            </button>
          ))}
        </div>
      </div>

      {tab === 'arsenal' && <Arsenal onCopy={copy} onEdit={(p) => edit(p.code, t(`crosshair.presets.${p.id}`), null)} />}
      {tab === 'builder' && (
        <Builder
          draft={draft}
          setDraft={setDraft}
          bg={bg}
          setBg={setBg}
          onCopy={copy}
          onSave={() => {
            const code = encodeCrosshair(draft.x);
            const name = draft.name.trim() || t('crosshair.untitled');
            if (draft.editingId && saved.items.some((s) => s.id === draft.editingId)) {
              saved.update(draft.editingId, name, code);
              toast(t('crosshair.updated'));
              return;
            }
            const id = saved.add(name, code);
            if (!id) return toast(t('crosshair.full'), true);
            setDraft((d) => ({ ...d, name, editingId: id }));
            toast(t('crosshair.saved'));
          }}
          onImport={(code) => edit(code, '', null)}
        />
      )}
      {tab === 'saved' && (
        <Saved
          items={saved.items}
          onCopy={copy}
          onEdit={(s) => edit(s.code, s.name, s.id)}
          onRemove={(id) => {
            saved.remove(id);
            toast(t('crosshair.deleted'));
          }}
          onCreate={() => {
            setDraft(newDraft());
            setTab('builder');
          }}
        />
      )}
    </main>
  );
}

/* ---------------- arsenal ---------------- */

const TAGS = ['all', 'dot', 'cross', 'dynamic', 'minimal'] as const;

function Arsenal({ onCopy, onEdit }: { onCopy: (code: string) => void; onEdit: (p: Preset) => void }) {
  const { t } = useTranslation();
  const [tag, setTag] = useState<(typeof TAGS)[number]>('all');
  const list = tag === 'all' ? PRESETS : PRESETS.filter((p) => p.tags.includes(tag));
  return (
    <section className="set-body">
      <div className="xh-toolbar">
        <div className="card-cats">
          {TAGS.map((tg) => (
            <button key={tg} className={`chip ${tag === tg ? 'on' : ''}`} onClick={() => setTag(tg)}>
              {t(`crosshair.tags.${tg}`)}
            </button>
          ))}
        </div>
        <p className="xh-hint">{t('crosshair.arsenalHint')}</p>
      </div>
      <div className="xh-grid" {...tourAttr('crosshair-arsenal')}>
        {list.map((p) => (
          <XhCard
            key={p.id}
            name={t(`crosshair.presets.${p.id}`)}
            code={p.code}
            onCopy={() => onCopy(p.code)}
            actions={
              <button className="icon-btn" onClick={() => onEdit(p)} title={t('crosshair.editCopy')} aria-label={t('crosshair.editCopy')}>
                <IconEdit />
              </button>
            }
          />
        ))}
      </div>
    </section>
  );
}

function XhCard({ name, code, onCopy, actions }: { name: string; code: string; onCopy: () => void; actions?: React.ReactNode }) {
  const { t } = useTranslation();
  const x = useMemo(() => parseCrosshair(code), [code]);
  if (!x) return null;
  return (
    <div className="xh-card">
      <button className="xh-card-main" onClick={onCopy} title={t('crosshair.clickToCopy')}>
        <CrosshairPreview x={x} size={132} zoom={4} />
        <span className="xh-card-name">{name}</span>
        <code className="xh-card-code">{code}</code>
        <span className="xh-card-copy"><IconCopy /> {t('crosshair.copy')}</span>
      </button>
      {actions && <div className="xh-card-actions">{actions}</div>}
    </div>
  );
}

/* ---------------- builder ---------------- */

function Builder({
  draft, setDraft, bg, setBg, onCopy, onSave, onImport,
}: {
  draft: Draft;
  setDraft: React.Dispatch<React.SetStateAction<Draft>>;
  bg: PreviewBg;
  setBg: (b: PreviewBg) => void;
  onCopy: (code: string) => void;
  onSave: () => void;
  onImport: (code: string) => void;
}) {
  const { t } = useTranslation();
  const [importText, setImportText] = useState('');
  const x = draft.x;
  const code = useMemo(() => encodeCrosshair(x), [x]);

  const set = (patch: Partial<Crosshair>) => setDraft((d) => ({ ...d, x: { ...d.x, ...patch } }));
  const setLine = (which: 'inner' | 'outer', patch: Partial<LineGroup>) =>
    setDraft((d) => {
      const g = { ...d.x[which], ...patch };
      if (!g.separateV) g.vLength = g.length;
      return { ...d, x: { ...d.x, [which]: g } };
    });

  const randomize = () => {
    const r = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
    const base = defaultCrosshair();
    const dotOnly = Math.random() < 0.25;
    setDraft((d) => ({
      ...d,
      x: {
        ...base,
        color: r(0, 7),
        outlines: Math.random() < 0.6,
        dot: dotOnly || Math.random() < 0.3,
        dotThickness: r(1, 4),
        inner: { ...base.inner, show: !dotOnly, opacity: 1, length: r(1, 8), vLength: r(1, 8), thickness: r(1, 3), offset: r(0, 6), firingError: false },
        outer: { ...base.outer, show: !dotOnly && Math.random() < 0.3 },
      },
    }));
  };

  return (
    <section className="set-body xh-builder">
      <div className="xh-controls" {...tourAttr('crosshair-editor')}>
        <Group title={t('crosshair.color')}>
          <div className="xh-swatches">
            {PALETTE.map((c, i) => (
              <button
                key={c}
                className={`xh-swatch ${x.color === i ? 'on' : ''}`}
                style={{ background: c }}
                onClick={() => set({ color: i })}
                aria-label={t(`crosshair.colors.${i}`)}
                title={t(`crosshair.colors.${i}`)}
              />
            ))}
            <label className={`xh-swatch xh-custom ${x.color === CUSTOM_COLOR ? 'on' : ''}`} title={t('crosshair.customColor')}>
              <input
                type="color"
                value={`#${x.custom}`}
                onChange={(e) => set({ color: CUSTOM_COLOR, custom: e.target.value.slice(1).toLowerCase(), customExplicit: true })}
                aria-label={t('crosshair.customColor')}
              />
              <span style={{ background: `#${x.custom}` }} />
            </label>
          </div>
        </Group>

        <Group title={t('crosshair.outlines')} toggle={x.outlines} onToggle={(v) => set({ outlines: v })}>
          <Range label={t('crosshair.opacity')} value={x.outlineOpacity} min={0} max={1} step={0.05} onChange={(v) => set({ outlineOpacity: v })} />
          <Range label={t('crosshair.thickness')} value={x.outlineThickness} min={LIMITS.outlineThickness[0]} max={LIMITS.outlineThickness[1]} onChange={(v) => set({ outlineThickness: v })} />
        </Group>

        <Group title={t('crosshair.centerDot')} toggle={x.dot} onToggle={(v) => set({ dot: v })}>
          <Range label={t('crosshair.opacity')} value={x.dotOpacity} min={0} max={1} step={0.05} onChange={(v) => set({ dotOpacity: v })} />
          <Range label={t('crosshair.thickness')} value={x.dotThickness} min={LIMITS.dotThickness[0]} max={LIMITS.dotThickness[1]} onChange={(v) => set({ dotThickness: v })} />
        </Group>

        <LineControls title={t('crosshair.innerLines')} g={x.inner} maxOffset={LIMITS.innerOffset[1]} onChange={(p) => setLine('inner', p)} />
        <LineControls title={t('crosshair.outerLines')} g={x.outer} maxOffset={LIMITS.outerOffset[1]} onChange={(p) => setLine('outer', p)} />
      </div>

      <div className="xh-stage">
        <div className="xh-stage-view">
          <CrosshairPreview x={x} size={300} zoom={6} bg={bg} className="xh-big" />
          <div className="xh-bgs" role="radiogroup" aria-label={t('crosshair.background')}>
            {(['scene', 'dark', 'light'] as const).map((b) => (
              <button key={b} className={`chip ${bg === b ? 'on' : ''}`} onClick={() => setBg(b)}>{t(`crosshair.bg.${b}`)}</button>
            ))}
          </div>
          <p className="xh-note">{t('crosshair.previewNote')}</p>
        </div>

        <div className="xh-code">
          <span className="label">{t('crosshair.code')}</span>
          <div className="xh-code-row">
            <input className="input" readOnly value={code} onFocus={(e) => e.currentTarget.select()} aria-label={t('crosshair.code')} />
            <button className="btn sm" onClick={() => onCopy(code)}><IconCopy /> {t('crosshair.copy')}</button>
          </div>
          <p className="xh-hint">{t('crosshair.howToImport')}</p>
        </div>

        <div className="xh-save" {...tourAttr('crosshair-save')}>
          <span className="label">{draft.editingId ? t('crosshair.editingSaved') : t('crosshair.saveTitle')}</span>
          <div className="xh-code-row">
            <input
              className="input"
              value={draft.name}
              maxLength={40}
              placeholder={t('crosshair.namePlaceholder')}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              aria-label={t('crosshair.namePlaceholder')}
            />
            <button className="btn sm" onClick={onSave}><IconCheck /> {draft.editingId ? t('crosshair.update') : t('crosshair.save')}</button>
          </div>
          <div className="xh-actions">
            <button className="btn ghost sm" onClick={randomize}>{t('crosshair.random')}</button>
            <button className="btn ghost sm" onClick={() => setDraft(newDraft())}><IconReset /> {t('crosshair.reset')}</button>
          </div>
        </div>

        <form
          className="xh-import"
          onSubmit={(e) => {
            e.preventDefault();
            if (importText.trim()) onImport(importText);
            setImportText('');
          }}
        >
          <span className="label">{t('crosshair.importTitle')}</span>
          <div className="xh-code-row">
            <input
              className="input"
              value={importText}
              maxLength={600}
              placeholder="0;P;c;5;…"
              onChange={(e) => setImportText(e.target.value)}
              aria-label={t('crosshair.importTitle')}
            />
            <button className="btn ghost sm" type="submit">{t('crosshair.import')}</button>
          </div>
        </form>
      </div>
    </section>
  );
}

function Group({
  title, toggle, onToggle, children,
}: { title: string; toggle?: boolean; onToggle?: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <fieldset className={`xh-group ${toggle === false ? 'is-off' : ''}`}>
      <legend className="xh-group-head">
        <span>{title}</span>
        {onToggle && (
          <label className="xh-toggle">
            <input type="checkbox" checked={!!toggle} onChange={(e) => onToggle(e.target.checked)} aria-label={title} />
            <i aria-hidden="true" />
          </label>
        )}
      </legend>
      <div className="xh-group-body">{children}</div>
    </fieldset>
  );
}

function Range({
  label, value, min, max, step = 1, onChange,
}: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="xh-range">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{step < 1 ? value.toFixed(2) : value}</output>
    </label>
  );
}

function Check({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="xh-check">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function LineControls({
  title, g, maxOffset, onChange,
}: { title: string; g: LineGroup; maxOffset: number; onChange: (p: Partial<LineGroup>) => void }) {
  const { t } = useTranslation();
  return (
    <Group title={title} toggle={g.show} onToggle={(v) => onChange({ show: v })}>
      <Range label={t('crosshair.opacity')} value={g.opacity} min={0} max={1} step={0.05} onChange={(v) => onChange({ opacity: v })} />
      <Range label={t('crosshair.length')} value={g.length} min={LIMITS.length[0]} max={LIMITS.length[1]} onChange={(v) => onChange({ length: v })} />
      <Check label={t('crosshair.separateV')} value={g.separateV} onChange={(v) => onChange({ separateV: v, vLength: g.length })} />
      {g.separateV && (
        <Range label={t('crosshair.vLength')} value={g.vLength} min={LIMITS.length[0]} max={LIMITS.length[1]} onChange={(v) => onChange({ vLength: v })} />
      )}
      <Range label={t('crosshair.thickness')} value={g.thickness} min={LIMITS.thickness[0]} max={LIMITS.thickness[1]} onChange={(v) => onChange({ thickness: v })} />
      <Range label={t('crosshair.offset')} value={g.offset} min={0} max={maxOffset} onChange={(v) => onChange({ offset: v })} />
      <Check label={t('crosshair.movementError')} value={g.movementError} onChange={(v) => onChange({ movementError: v })} />
      <Check label={t('crosshair.firingError')} value={g.firingError} onChange={(v) => onChange({ firingError: v })} />
    </Group>
  );
}

/* ---------------- saved ---------------- */

function Saved({
  items, onCopy, onEdit, onRemove, onCreate,
}: {
  items: SavedCrosshair[];
  onCopy: (code: string) => void;
  onEdit: (s: SavedCrosshair) => void;
  onRemove: (id: string) => void;
  onCreate: () => void;
}) {
  const { t } = useTranslation();
  const [confirm, setConfirm] = useState<string | null>(null);

  useEffect(() => {
    if (!confirm) return;
    const timer = setTimeout(() => setConfirm(null), 3000);
    return () => clearTimeout(timer);
  }, [confirm]);

  if (!items.length) {
    return (
      <section className="set-body xh-empty">
        <p>{t('crosshair.emptySaved')}</p>
        <button className="btn" onClick={onCreate}>{t('crosshair.createFirst')}</button>
      </section>
    );
  }

  return (
    <section className="set-body">
      <p className="xh-hint">{t('crosshair.savedHint')}</p>
      <div className="xh-grid">
        {items.map((s) => (
          <XhCard
            key={s.id}
            name={s.name}
            code={s.code}
            onCopy={() => onCopy(s.code)}
            actions={
              <>
                <button className="icon-btn" onClick={() => onEdit(s)} title={t('crosshair.edit')} aria-label={t('crosshair.edit')}>
                  <IconEdit />
                </button>
                <button
                  className={`icon-btn ${confirm === s.id ? 'danger-on' : ''}`}
                  onClick={() => (confirm === s.id ? onRemove(s.id) : setConfirm(s.id))}
                  title={confirm === s.id ? t('inventory.confirmDelete') : t('inventory.delete')}
                  aria-label={confirm === s.id ? t('inventory.confirmDelete') : t('inventory.delete')}
                >
                  {confirm === s.id ? <IconCheck /> : <IconTrash />}
                </button>
              </>
            }
          />
        ))}
      </div>
    </section>
  );
}
