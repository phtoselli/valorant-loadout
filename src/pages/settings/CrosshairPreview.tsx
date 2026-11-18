import type { Crosshair, LineGroup } from '../../lib/crosshair';
import { crosshairColor } from '../../lib/crosshair';

export type PreviewBg = 'dark' | 'light' | 'scene';

/**
 * Static drawing of the primary crosshair, 1 unit = 1 screen pixel at 1080p, scaled up.
 * Firing/movement error is not animated; the preview shows the resting crosshair.
 */
export function CrosshairPreview({
  x, size = 160, zoom = 4, bg = 'scene', className,
}: { x: Crosshair; size?: number; zoom?: number; bg?: PreviewBg; className?: string }) {
  const half = size / zoom / 2;
  const color = crosshairColor(x);
  const ol = x.outlines ? x.outlineThickness : 0;

  // every visible piece as a rectangle centered on (0,0)
  const rects: { x: number; y: number; w: number; h: number; o: number }[] = [];
  const lines = (g: LineGroup) => {
    if (!g.show || g.thickness <= 0) return;
    const t = g.thickness;
    const h = g.length;
    const v = g.separateV ? g.vLength : g.length;
    if (h > 0) {
      rects.push({ x: g.offset, y: -t / 2, w: h, h: t, o: g.opacity });
      rects.push({ x: -g.offset - h, y: -t / 2, w: h, h: t, o: g.opacity });
    }
    if (v > 0) {
      rects.push({ x: -t / 2, y: g.offset, w: t, h: v, o: g.opacity });
      rects.push({ x: -t / 2, y: -g.offset - v, w: t, h: v, o: g.opacity });
    }
  };
  lines(x.inner);
  lines(x.outer);
  if (x.dot) {
    const d = x.dotThickness;
    rects.push({ x: -d / 2, y: -d / 2, w: d, h: d, o: x.dotOpacity });
  }

  return (
    <svg
      className={`xh-preview bg-${bg} ${className ?? ''}`}
      viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {ol > 0 &&
        rects.map((r, i) => (
          <rect
            key={`o${i}`}
            x={r.x - ol}
            y={r.y - ol}
            width={r.w + ol * 2}
            height={r.h + ol * 2}
            fill="#000"
            opacity={x.outlineOpacity * r.o}
          />
        ))}
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={color} opacity={r.o} />
      ))}
    </svg>
  );
}
