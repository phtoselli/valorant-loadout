import {
  createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { TOUR_STEPS, tourSelector, type Placement } from './steps';

/*
 * How the tour keeps the app safe while it runs:
 *  - a full-screen layer of four "blocker" panels surrounds the highlighted element, so clicks,
 *    taps and wheel events anywhere else never reach the app;
 *  - the highlighted hole is covered too, unless the step asks the user to click it (`interact`);
 *  - a capture-phase key handler swallows keyboard input aimed at the app (Esc ends the tour,
 *    ←/→ step through it, Tab is trapped in the tour card);
 *  - modals/drawers are opened by the tour itself (programmatic clicks, which never count as the
 *    user's interaction) and closed with a synthetic Esc, so stepping back and forth never
 *    leaves stray UI behind.
 */

interface TourApi {
  active: boolean;
  start: () => void;
  stop: () => void;
}

const Ctx = createContext<TourApi>({ active: false, start: () => {}, stop: () => {} });
export const useTour = () => useContext(Ctx);

const PAD = 6; // space between the element and the highlight outline
const GAP = 14; // space between the highlight and the card
const MARGIN = 12; // minimum distance from the viewport edge

type Box = { top: number; left: number; width: number; height: number };

const find = (name?: string) => (name ? document.querySelector<HTMLElement>(tourSelector(name)) : null);
const overlayOpen = () => !!document.querySelector('.modal-backdrop, .drawer-backdrop');
// Modal and InventoryDrawer close on Escape; a synthetic event is not trusted, so our own key
// handler lets it through to them.
const closeOverlays = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
const currentPath = () => window.location.hash.replace(/^#/, '').split('?')[0] || '/';
const onRoute = (route: string) => {
  const p = currentPath();
  return p === route || (route !== '/' && p.startsWith(`${route}/`));
};
// A short timer rather than requestAnimationFrame: rAF is paused while the tab is hidden,
// which would leave a step waiting forever if the user switches tabs mid-tour.
const nextFrame = () => new Promise<void>((r) => setTimeout(r, 32));

async function waitFor(name: string, alive: () => boolean, timeout = 4000) {
  const t0 = performance.now();
  while (alive() && performance.now() - t0 < timeout) {
    const el = find(name);
    if (el && el.getClientRects().length) return el;
    await nextFrame();
  }
  return null;
}

const sameBox = (a: Box | null, b: DOMRect) =>
  !!a && Math.abs(a.top - b.top) < 0.5 && Math.abs(a.left - b.left) < 0.5 &&
  Math.abs(a.width - b.width) < 0.5 && Math.abs(a.height - b.height) < 0.5;

export function TourProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [index, setIndex] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const step = index === null ? null : TOUR_STEPS[index];
  const total = TOUR_STEPS.length;
  const last = index === total - 1;

  const stop = useCallback(() => {
    setIndex(null);
    if (overlayOpen()) closeOverlays();
  }, []);
  const start = useCallback(() => setIndex(0), []);
  const go = useCallback((delta: number) => {
    setIndex((i) => {
      if (i === null) return i;
      const n = i + delta;
      if (n >= TOUR_STEPS.length) return null; // finished
      return Math.max(0, n);
    });
  }, []);

  // ---- prepare each step: route, overlays, wait for the target ----
  useEffect(() => {
    if (!step) return;
    let alive = true;
    setReady(false);
    setBox(null);
    setPos(null);
    (async () => {
      if (!step.openedBy && overlayOpen()) {
        closeOverlays();
        await nextFrame();
      }
      if (step.route && !onRoute(step.route)) {
        navigate(step.route);
        await nextFrame();
      }
      if (step.target && step.openedBy && !find(step.target)) {
        const opener = await waitFor(step.openedBy, () => alive);
        if (!alive) return;
        opener?.click(); // untrusted click: opens the overlay without counting as user interaction
      }
      if (step.target) {
        const el = await waitFor(step.target, () => alive);
        if (!alive) return;
        el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [step, navigate]);

  // ---- follow the target's position (layout shifts, animations, resizes) ----
  useEffect(() => {
    if (!step?.target || !ready) return;
    let raf = 0;
    const tick = () => {
      const el = find(step.target);
      if (el) {
        const r = el.getBoundingClientRect();
        setBox((prev) => (sameBox(prev, r) ? prev : { top: r.top, left: r.left, width: r.width, height: r.height }));
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [step, ready]);

  // ---- doing what the step asks (clicking the highlight) advances the tour ----
  useEffect(() => {
    if (!step?.interact || !ready || index === null) return;
    const onClick = (e: MouseEvent) => {
      if (!e.isTrusted) return;
      const el = find(step.target);
      if (el && e.target instanceof Node && el.contains(e.target)) {
        // let the element's own handler run (open the modal, navigate…) before moving on
        setTimeout(() => setIndex((i) => (i === index ? i + 1 : i)), 0);
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [step, ready, index]);

  // ---- keyboard: nothing reaches the app except what the step allows ----
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (!e.isTrusted) return;
      const swallow = () => {
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      const node = e.target instanceof Node ? e.target : null;
      const card = cardRef.current;
      const target = step?.interact ? find(step.target) : null;
      if (e.key === 'Escape') {
        swallow();
        stop();
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        swallow();
        go(e.key === 'ArrowRight' ? 1 : -1);
        return;
      }
      if (e.key === 'Tab' && card) {
        swallow();
        const items = [...card.querySelectorAll<HTMLElement>('button:not(:disabled)')];
        if (!items.length) return;
        const at = items.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey ? (at <= 0 ? items.length - 1 : at - 1) : (at + 1) % items.length;
        items[next].focus();
        return;
      }
      if (node && (card?.contains(node) || target?.contains(node))) return;
      swallow();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [index, step, stop, go]);

  // ---- page-level state for CSS (reveal hover-only controls, lock scroll) ----
  useEffect(() => {
    const b = document.body;
    b.classList.toggle('tour-on', index !== null);
    if (step) b.dataset.tourStep = step.id;
    else delete b.dataset.tourStep;
  }, [index, step]);
  useEffect(() => () => {
    document.body.classList.remove('tour-on');
    delete document.body.dataset.tourStep;
  }, []);

  // ---- place the card next to the highlight, inside the viewport ----
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card || !ready) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cw = card.offsetWidth;
    const ch = card.offsetHeight;
    const clampX = (x: number) => Math.min(Math.max(x, MARGIN), vw - cw - MARGIN);
    const clampY = (y: number) => Math.min(Math.max(y, MARGIN), vh - ch - MARGIN);
    let next: { top: number; left: number };
    if (!box) {
      next = { top: (vh - ch) / 2, left: (vw - cw) / 2 };
    } else if (vw < 640) {
      // phones: a sheet at the bottom, or at the top when the highlight sits low
      const low = box.top + box.height / 2 > vh / 2;
      next = { top: low ? MARGIN : vh - ch - MARGIN, left: (vw - cw) / 2 };
    } else {
      const out = { top: box.top - PAD, left: box.left - PAD, right: box.left + box.width + PAD, bottom: box.top + box.height + PAD };
      const at = (p: Placement) =>
        p === 'bottom' ? { top: out.bottom + GAP, left: clampX(box.left + box.width / 2 - cw / 2) }
        : p === 'top' ? { top: out.top - GAP - ch, left: clampX(box.left + box.width / 2 - cw / 2) }
        : p === 'right' ? { top: clampY(box.top + box.height / 2 - ch / 2), left: out.right + GAP }
        : { top: clampY(box.top + box.height / 2 - ch / 2), left: out.left - GAP - cw };
      const fits = (c: { top: number; left: number }) =>
        c.top >= MARGIN && c.top + ch <= vh - MARGIN && c.left >= MARGIN && c.left + cw <= vw - MARGIN;
      const order: Placement[] = [step?.placement ?? 'bottom', 'bottom', 'top', 'right', 'left'];
      const found = order.map(at).find(fits);
      // nothing fits (huge highlight): overlap it, kept on screen
      next = found ?? { top: clampY(at(order[0]).top), left: clampX(at(order[0]).left) };
    }
    setPos((p) => (p && Math.abs(p.top - next.top) < 0.5 && Math.abs(p.left - next.left) < 0.5 ? p : next));
  }, [box, ready, step, t]);

  // move keyboard focus into the card on every step
  useEffect(() => {
    if (ready) cardRef.current?.focus({ preventScroll: true });
  }, [ready, index]);

  const hole = box && {
    top: box.top - PAD,
    left: box.left - PAD,
    width: box.width + PAD * 2,
    height: box.height + PAD * 2,
  };

  const layer = step && (
    <div className="tour" aria-live="polite">
      {hole ? (
        <>
          <div className="tour-block" style={{ top: 0, left: 0, right: 0, height: Math.max(0, hole.top) }} />
          <div className="tour-block" style={{ top: hole.top + hole.height, left: 0, right: 0, bottom: 0 }} />
          <div className="tour-block" style={{ top: hole.top, height: hole.height, left: 0, width: Math.max(0, hole.left) }} />
          <div className="tour-block" style={{ top: hole.top, height: hole.height, left: hole.left + hole.width, right: 0 }} />
          {!step.interact && <div className="tour-block" style={hole} />}
          <div className={`tour-spot ${step.interact ? 'is-action' : ''}`} style={hole} />
        </>
      ) : (
        <div className="tour-block tour-dim" style={{ inset: 0 }} />
      )}

      {ready && (
        <div
          ref={cardRef}
          className="tour-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-title"
          aria-describedby="tour-body"
          tabIndex={-1}
          style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, visibility: pos ? 'visible' : 'hidden' } as CSSProperties}
        >
          <div className="tour-progress">
            <span className="eyebrow">{t('tour.progress', { n: index! + 1, total })}</span>
            <span className="tour-bar" aria-hidden="true"><i style={{ width: `${((index! + 1) / total) * 100}%` }} /></span>
          </div>
          <h2 id="tour-title" className="tour-title">{t(`tour.steps.${step.id}.title`)}</h2>
          <p id="tour-body" className="tour-body">{t(`tour.steps.${step.id}.body`)}</p>
          {step.interact && (
            <p className="tour-hint"><span className="tour-pulse" aria-hidden="true" />{t('tour.interactHint')}</p>
          )}
          <div className="tour-actions">
            <button className="btn ghost sm" onClick={() => go(-1)} disabled={index === 0}>{t('tour.back')}</button>
            <button className="btn ghost sm tour-end" onClick={stop}>{t('tour.end')}</button>
            <button className="btn sm" onClick={() => go(1)}>{last ? t('tour.finish') : t('tour.next')}</button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <Ctx.Provider value={{ active: index !== null, start, stop }}>
      {children}
      {layer && createPortal(layer, document.body)}
    </Ctx.Provider>
  );
}
