import { defaultCrosshair, encodeCrosshair, type Crosshair, type LineGroup } from '../../lib/crosshair';

/**
 * Crosshair arsenal. Original designs made for this app (not copied from any database);
 * names live in `crosshair.presets.<id>` in the i18n dictionaries.
 */
export interface Preset {
  id: string;
  tags: ('dot' | 'cross' | 'dynamic' | 'minimal')[];
  code: string;
}

const off: Partial<LineGroup> = { show: false };

function make(patch: Partial<Omit<Crosshair, 'inner' | 'outer'>> & { inner?: Partial<LineGroup>; outer?: Partial<LineGroup> }) {
  const x = defaultCrosshair();
  const { inner, outer, ...rest } = patch;
  Object.assign(x, rest);
  Object.assign(x.inner, inner);
  Object.assign(x.outer, outer);
  if (!x.inner.separateV) x.inner.vLength = x.inner.length;
  if (!x.outer.separateV) x.outer.vLength = x.outer.length;
  return encodeCrosshair(x);
}

export const PRESETS: Preset[] = [
  { id: 'default', tags: ['dynamic'], code: make({}) },
  { id: 'cyanDot', tags: ['dot'], code: make({ color: 5, dot: true, dotThickness: 3, inner: off, outer: off }) },
  { id: 'tinyRedDot', tags: ['dot', 'minimal'], code: make({ color: 7, dot: true, dotThickness: 2, outlineOpacity: 1, inner: off, outer: off }) },
  { id: 'greenCompact', tags: ['cross'], code: make({ color: 1, inner: { length: 4, thickness: 2, offset: 2, opacity: 1, firingError: false }, outer: off }) },
  { id: 'cyanClassic', tags: ['cross'], code: make({ color: 5, outlines: false, inner: { length: 3, thickness: 2, offset: 2, opacity: 1, firingError: false }, outer: off }) },
  { id: 'yellowPlus', tags: ['cross', 'minimal'], code: make({ color: 4, inner: { length: 3, thickness: 2, offset: 0, opacity: 1, firingError: false }, outer: off }) },
  { id: 'dotCross', tags: ['cross', 'dot'], code: make({ color: 0, dot: true, dotThickness: 2, inner: { length: 4, thickness: 2, offset: 3, opacity: 1, firingError: false }, outer: off }) },
  { id: 'pinkWide', tags: ['cross'], code: make({ color: 6, outlines: false, inner: { length: 8, thickness: 1, offset: 4, opacity: 1, firingError: false }, outer: off }) },
  { id: 'bars', tags: ['minimal'], code: make({ color: 1, inner: { length: 5, separateV: true, vLength: 0, thickness: 2, offset: 3, opacity: 1, firingError: false }, outer: off }) },
  { id: 'dynamicCyan', tags: ['dynamic', 'cross'], code: make({ color: 5, inner: { length: 4, thickness: 2, offset: 2, opacity: 1, movementError: true }, outer: { length: 2, thickness: 2, offset: 8, opacity: 0.5 } }) },
  { id: 'whiteMinimal', tags: ['minimal', 'cross'], code: make({ color: 0, outlineOpacity: 1, inner: { length: 2, thickness: 2, offset: 2, opacity: 1, firingError: false }, outer: off }) },
  { id: 'chartreuseT', tags: ['cross'], code: make({ color: 2, inner: { length: 5, separateV: true, vLength: 3, thickness: 2, offset: 3, opacity: 1, firingError: false }, outer: off }) },
];
