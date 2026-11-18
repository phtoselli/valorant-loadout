import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TOUR_VERSION, tourAttr } from './steps';
import { useTour } from './TourProvider';

const SEEN_KEY = 'vlb:tour';
const AUTO_CLOSE_MS = 5000;

/** Last TOUR_VERSION whose popover the visitor has seen (0 = never). */
function readSeen(): number {
  try {
    return Number(JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}').seen) || 0;
  } catch {
    return 0;
  }
}
function writeSeen(v: number) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify({ seen: v }));
  } catch {
    /* storage blocked: the popover simply shows again next visit */
  }
}

/**
 * "?" button in the top bar. Hover/focus shows a popover explaining the tour.
 * On a visitor's first visit (or after TOUR_VERSION goes up) the popover opens by itself once,
 * then closes after 5s or on any click outside it. The tour itself never starts on its own.
 */
export function HelpButton() {
  const { t } = useTranslation();
  const tour = useTour();
  const popId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number>();

  // read once, purely; the write happens in an effect (StrictMode-safe)
  const [seenBefore] = useState(readSeen);
  const firstTime = seenBefore < TOUR_VERSION;
  const [open, setOpen] = useState(firstTime);
  const [auto, setAuto] = useState(firstTime);

  useEffect(() => {
    if (firstTime) writeSeen(TOUR_VERSION);
  }, [firstTime]);

  // first-visit popover: close after 5s or on a click anywhere outside it
  useEffect(() => {
    if (!auto) return;
    const close = () => {
      setOpen(false);
      setAuto(false);
    };
    const timer = window.setTimeout(close, AUTO_CLOSE_MS);
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerdown', onDown, true);
    };
  }, [auto]);

  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  const show = () => {
    if (tour.active) return;
    window.clearTimeout(hideTimer.current);
    setOpen(true);
  };
  const hideSoon = () => {
    if (auto) return; // the first-visit popover follows its own timer
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setOpen(false), 160);
  };
  const startTour = () => {
    setOpen(false);
    setAuto(false);
    tour.start();
  };

  return (
    <div className="help" ref={wrapRef} onMouseEnter={show} onMouseLeave={hideSoon}>
      <button
        className="help-btn"
        onClick={startTour}
        onFocus={show}
        onBlur={(e) => {
          if (!wrapRef.current?.contains(e.relatedTarget as Node)) hideSoon();
        }}
        aria-label={t('tour.helpLabel')}
        aria-describedby={open ? popId : undefined}
        {...tourAttr('help')}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.9v.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
          <circle cx="12" cy="17.2" r="1.1" fill="currentColor" />
        </svg>
      </button>
      {open && !tour.active && (
        <div
          className={`help-pop ${auto ? 'is-auto' : ''}`}
          id={popId}
          role="dialog"
          aria-label={t('tour.helpTitle')}
          onBlur={(e) => {
            if (!wrapRef.current?.contains(e.relatedTarget as Node)) hideSoon();
          }}
        >
          {auto && seenBefore > 0 && <span className="help-new">{t('tour.whatsNew')}</span>}
          <strong className="help-title">{t('tour.helpTitle')}</strong>
          <p className="help-text">{t('tour.helpBody')}</p>
          <button className="btn sm" onClick={startTour}>{t('tour.start')}</button>
          {auto && <span className="help-timer" aria-hidden="true" />}
        </div>
      )}
    </div>
  );
}
