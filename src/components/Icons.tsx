// Minimal line icons; all inherit currentColor.
type P = { className?: string };
const S = ({ children, className }: P & { children: React.ReactNode }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="square" aria-hidden="true">{children}</svg>
);

export const IconClose = (p: P) => <S {...p}><path d="M5 5l14 14M19 5L5 19" /></S>;
export const IconBack = (p: P) => <S {...p}><path d="M15 4l-8 8 8 8" /></S>;
export const IconSearch = (p: P) => <S {...p}><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></S>;
export const IconPlus = (p: P) => <S {...p}><path d="M12 5v14M5 12h14" /></S>;
export const IconCopy = (p: P) => <S {...p}><path d="M8 8h11v11H8z" /><path d="M5 16V5h11" /></S>;
export const IconEdit = (p: P) => <S {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /></S>;
export const IconTrash = (p: P) => <S {...p}><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" /></S>;
export const IconDownload = (p: P) => <S {...p}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></S>;
export const IconUpload = (p: P) => <S {...p}><path d="M12 15V4M7 9l5-5 5 5M5 20h14" /></S>;
export const IconInfo = (p: P) => <S {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 11v6M12 7.5v.5" /></S>;
export const IconPlay = (p: P) => <S {...p}><path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none" /></S>;
export const IconStop = (p: P) => <S {...p}><path d="M7 7h10v10H7z" fill="currentColor" stroke="none" /></S>;
export const IconCheck = (p: P) => <S {...p}><path d="M5 12l5 5 9-10" /></S>;
export const IconLayers = (p: P) => <S {...p}><path d="M12 4l9 5-9 5-9-5z" /><path d="M3 14l9 5 9-5" /></S>;
export const IconReset = (p: P) => <S {...p}><path d="M4 12a8 8 0 1 0 3-6.2" /><path d="M4 4v5h5" /></S>;
export const IconShare = (p: P) => (
  <S {...p}><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6" /></S>
);

/** Credits glyph used next to prices (drawn, not a game asset). */
export const IconCredits = (p: P) => (
  <svg className={p.className} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="12" cy="12" r="3.2" fill="currentColor" />
  </svg>
);

/** Brand mark: an abstract chevron, not a game logo. */
export const BrandGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 5h4.5L12 14l4.5-9H21l-8 15h-2z" fill="#ece8e1" />
  </svg>
);

/* hit-zone silhouettes for the damage table */
export const Silhouette = ({ zone }: { zone: 'head' | 'body' | 'legs' }) => {
  const on = 'var(--paper)';
  const off = 'rgba(236,232,225,.18)';
  return (
    <svg viewBox="0 0 20 44" width="16" height="36" aria-hidden="true">
      <circle cx="10" cy="5" r="4" fill={zone === 'head' ? on : off} />
      <path d="M4 11h12l1 15h-3v-1H6v1H3z" fill={zone === 'body' ? on : off} />
      <path d="M6 27h3.5v16H6zM10.5 27H14v16h-3.5z" fill={zone === 'legs' ? on : off} />
    </svg>
  );
};
