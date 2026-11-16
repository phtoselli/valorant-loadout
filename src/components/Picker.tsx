import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { IconSearch } from './Icons';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function useSearch<T>(items: T[], key: (t: T) => string) {
  const [q, setQ] = useState('');
  // callers pass `key` inline; keep it out of the memo deps so `filtered` (and the
  // pagination in useIncremental that keys off it) stays stable across parent re-renders
  const keyRef = useRef(key);
  keyRef.current = key;
  const filtered = useMemo(() => {
    const n = norm(q.trim());
    return n ? items.filter((i) => norm(keyRef.current(i)).includes(n)) : items;
  }, [items, q]);
  return { q, setQ, filtered };
}

/** Renders items in pages of `step`, revealing more when the sentinel scrolls into view. */
export function useIncremental<T>(items: T[], step = 90) {
  const [n, setN] = useState(step);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setN(step), [items, step]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) setN((v) => v + step);
    }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
    // re-observe after each page so a sentinel that stays in view keeps loading
  }, [step, items, n]);
  return { visible: items.slice(0, n), sentinel: n < items.length ? <div ref={ref} className="more-sentinel" /> : null };
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const { t } = useTranslation();
  return (
    <label className="search">
      <IconSearch />
      <input
        className="input"
        value={value}
        placeholder={placeholder ?? t('common.search')}
        onChange={(e) => onChange(e.target.value)}
        autoFocus
      />
    </label>
  );
}

interface GridProps<T> {
  items: T[];
  selected: string | null;
  getId: (t: T) => string;
  getName: (t: T) => string;
  getImg: (t: T) => string;
  onPick: (id: string | null) => void;
  allowNone?: string;
  cell?: number;
  ratio?: string;
  fit?: 'contain' | 'cover';
  pad?: number;
  placeholder?: string;
  extraTools?: ReactNode;
}

export function PickerGrid<T>(p: GridProps<T>) {
  const { t } = useTranslation();
  const { q, setQ, filtered } = useSearch(p.items, p.getName);
  const { visible, sentinel } = useIncremental(filtered);
  const style = {
    '--cell': `${p.cell ?? 110}px`,
    '--ratio': p.ratio ?? '1',
    '--fit': p.fit ?? 'contain',
    '--pad': `${p.pad ?? 10}px`,
  } as CSSProperties;

  return (
    <>
      <div className="picker-tools">
        <SearchBox value={q} onChange={setQ} placeholder={p.placeholder} />
        {p.extraTools}
        <span className="picker-count">{t('common.items', { count: filtered.length })}</span>
      </div>
      <div className="picker-grid" style={style}>
        {p.allowNone && !q && (
          <button className={`pick ${p.selected === null ? 'on' : ''}`} onClick={() => p.onPick(null)}>
            <span className="pick-none">{p.allowNone}</span>
            <span className="pick-name">{p.allowNone}</span>
          </button>
        )}
        {visible.map((it) => {
          const id = p.getId(it);
          return (
            <button
              key={id}
              className={`pick ${p.selected === id ? 'on' : ''}`}
              onClick={() => p.onPick(id)}
              title={p.getName(it)}
            >
              <span className="pick-img">
                <img src={p.getImg(it)} alt="" loading="lazy" decoding="async" />
              </span>
              <span className="pick-name">{p.getName(it)}</span>
            </button>
          );
        })}
      </div>
      {sentinel}
      {!filtered.length && <div className="empty">{t('common.nothingFound')}</div>}
    </>
  );
}
