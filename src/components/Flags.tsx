import type { Lang } from '../api/valorant';

/**
 * Small inline SVG flags (emoji flags render as letters on Windows). Simplified shapes,
 * drawn on a 3:2 canvas.
 */
export function Flag({ lang, className }: { lang: Lang; className?: string }) {
  const common = { className, viewBox: '0 0 30 20', 'aria-hidden': true, focusable: false } as const;
  switch (lang) {
    case 'pt-BR':
      return (
        <svg {...common}>
          <rect width="30" height="20" fill="#009c3b" />
          <path d="M15 2.4 27.2 10 15 17.6 2.8 10Z" fill="#ffdf00" />
          <circle cx="15" cy="10" r="4.6" fill="#002776" />
          <path d="M10.6 9.1c3-.9 6.3-.6 8.9.9" stroke="#fff" strokeWidth=".9" fill="none" />
        </svg>
      );
    case 'en-US':
      return (
        <svg {...common}>
          <rect width="30" height="20" fill="#fff" />
          {[0, 2, 4, 6, 8, 10, 12].map((i) => (
            <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill="#b22234" />
          ))}
          <rect width="13" height={(20 / 13) * 7} fill="#3c3b6e" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <circle key={`${r}-${c}`} cx={2 + c * 3} cy={2 + r * 3.4} r=".6" fill="#fff" />
            )),
          )}
        </svg>
      );
    case 'es-ES':
      return (
        <svg {...common}>
          <rect width="30" height="20" fill="#aa151b" />
          <rect y="5" width="30" height="10" fill="#f1bf00" />
          <rect x="7" y="8" width="3" height="4" rx=".5" fill="#aa151b" opacity=".75" />
        </svg>
      );
  }
}
