/**
 * VALORANT crosshair profile codes ("0;P;c;5;h;0;0l;4;…").
 *
 * Riot does not document this format; it is the one the community has reverse-engineered.
 * A code is `;`-separated: a version ("0"), then `key;value` pairs, split into sections by
 * single uppercase markers — P (primary), A (aim down sights), S (sniper scope).
 * Primary keys: c color, u custom color (RRGGBBAA), h outlines, t/o outline thickness/opacity,
 * d/z/a center dot on/thickness/opacity, and per line group (prefix 0 = inner, 1 = outer):
 * b show, a opacity, l length, v vertical length, g separate vertical length, t thickness,
 * o offset, m movement error, f firing error. Keys left out mean "game default".
 *
 * Only the primary crosshair is edited here. Everything else in an imported code
 * (ADS/sniper sections, global and unknown keys) is kept verbatim so editing never loses it.
 */

export interface LineGroup {
  show: boolean;
  opacity: number;
  length: number;
  vLength: number;
  separateV: boolean;
  thickness: number;
  offset: number;
  movementError: boolean;
  firingError: boolean;
}

export interface Crosshair {
  /** 0–7 palette index, 8 = custom (`custom`) */
  color: number;
  /** RRGGBB, used when color === 8 */
  custom: string;
  /** the imported code carried a `u` value even with a palette color — keep writing it back */
  customExplicit: boolean;
  outlines: boolean;
  outlineOpacity: number;
  outlineThickness: number;
  dot: boolean;
  dotOpacity: number;
  dotThickness: number;
  inner: LineGroup;
  outer: LineGroup;
  /** primary keys this editor doesn't handle, re-emitted as-is */
  extra: [string, string][];
  /** raw tokens before the P section (global settings) */
  head: string[];
  /** raw tokens after the P section (A / S sections) */
  tail: string[];
}

/** In-game palette order. */
export const PALETTE = ['#ffffff', '#00ff00', '#7fff00', '#dfff00', '#ffff00', '#00ffff', '#ff00ff', '#ff0000'];
export const CUSTOM_COLOR = 8;

export const LIMITS = {
  outlineThickness: [1, 6],
  dotThickness: [1, 6],
  length: [0, 20],
  thickness: [0, 10],
  innerOffset: [0, 20],
  outerOffset: [0, 40],
} as const;

const innerDefault: LineGroup = {
  show: true, opacity: 0.8, length: 6, vLength: 6, separateV: false, thickness: 2, offset: 3,
  movementError: false, firingError: true,
};
const outerDefault: LineGroup = {
  show: true, opacity: 0.35, length: 2, vLength: 2, separateV: false, thickness: 2, offset: 10,
  movementError: true, firingError: true,
};

/** The game's default crosshair. */
export const defaultCrosshair = (): Crosshair => ({
  color: 0,
  custom: 'ffffff',
  customExplicit: false,
  outlines: true,
  outlineOpacity: 0.5,
  outlineThickness: 1,
  dot: false,
  dotOpacity: 1,
  dotThickness: 2,
  inner: { ...innerDefault },
  outer: { ...outerDefault },
  extra: [],
  head: [],
  tail: [],
});

export const crosshairColor = (c: Crosshair) =>
  c.color === CUSTOM_COLOR ? `#${c.custom}` : PALETTE[c.color] ?? PALETTE[0];

/** Characters a real code can contain; anything else is rejected before parsing. */
export const CODE_PATTERN = /^[0-9A-Za-z;.\-]{1,600}$/;

const clamp = (n: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, n));
const num = (v: string, fb: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fb;
};
const bool = (v: string) => v === '1';
const fmt = (n: number) => String(Number(n.toFixed(3)));
const unit = (n: number) => clamp(n, [0, 1]);

const LINE_KEYS = ['b', 'a', 'l', 'v', 'g', 't', 'o', 'm', 'f'] as const;
type LineKey = (typeof LINE_KEYS)[number];

const lineValue = (g: LineGroup, k: LineKey): number | boolean =>
  k === 'b' ? g.show : k === 'a' ? g.opacity : k === 'l' ? g.length : k === 'v' ? g.vLength
  : k === 'g' ? g.separateV : k === 't' ? g.thickness : k === 'o' ? g.offset
  : k === 'm' ? g.movementError : g.firingError;

function setLine(g: LineGroup, k: string, v: string, outer: boolean) {
  switch (k) {
    case 'b': g.show = bool(v); return true;
    case 'a': g.opacity = unit(num(v, g.opacity)); return true;
    case 'l': g.length = clamp(Math.round(num(v, g.length)), LIMITS.length); return true;
    case 'v': g.vLength = clamp(Math.round(num(v, g.vLength)), LIMITS.length); return true;
    case 'g': g.separateV = bool(v); return true;
    case 't': g.thickness = clamp(Math.round(num(v, g.thickness)), LIMITS.thickness); return true;
    case 'o': g.offset = clamp(Math.round(num(v, g.offset)), outer ? LIMITS.outerOffset : LIMITS.innerOffset); return true;
    case 'm': g.movementError = bool(v); return true;
    case 'f': g.firingError = bool(v); return true;
    default: return false;
  }
}

/** Parse a crosshair code. Returns null when the text isn't a plausible code. */
export function parseCrosshair(code: string): Crosshair | null {
  const text = code.trim();
  if (!CODE_PATTERN.test(text)) return null;
  const tokens = text.split(';');
  if (tokens[0] !== '0') return null;
  const x = defaultCrosshair();
  let section = '';
  for (let i = 1; i < tokens.length; i++) {
    const tok = tokens[i];
    if (/^[A-Z]$/.test(tok)) {
      section = tok;
      if (tok !== 'P') x.tail.push(tok);
      continue;
    }
    const val = tokens[i + 1] ?? '';
    i++;
    if (section === '') {
      x.head.push(tok, val);
      continue;
    }
    if (section !== 'P') {
      x.tail.push(tok, val);
      continue;
    }
    let handled = true;
    switch (tok) {
      case 'c': x.color = clamp(Math.round(num(val, 0)), [0, CUSTOM_COLOR]); break;
      case 'u':
        if (/^[0-9a-fA-F]{6,8}$/.test(val)) {
          x.custom = val.slice(0, 6).toLowerCase();
          x.customExplicit = true;
        }
        break;
      case 'h': x.outlines = bool(val); break;
      case 't': x.outlineThickness = clamp(Math.round(num(val, 1)), LIMITS.outlineThickness); break;
      case 'o': x.outlineOpacity = unit(num(val, 0.5)); break;
      case 'd': x.dot = bool(val); break;
      case 'z': x.dotThickness = clamp(Math.round(num(val, 2)), LIMITS.dotThickness); break;
      case 'a': x.dotOpacity = unit(num(val, 1)); break;
      default: {
        const m = /^([01])([a-z])$/.exec(tok);
        handled = !!m && setLine(m[1] === '0' ? x.inner : x.outer, m[2], val, m[1] === '1');
      }
    }
    if (!handled) x.extra.push([tok, val]);
  }
  if (!x.inner.separateV) x.inner.vLength = x.inner.length;
  if (!x.outer.separateV) x.outer.vLength = x.outer.length;
  return x;
}

/** Encode back to a code, writing only values that differ from the game defaults (like the game does). */
export function encodeCrosshair(x: Crosshair): string {
  const d = defaultCrosshair();
  const p: string[] = ['c', String(x.color)];
  if (x.color === CUSTOM_COLOR || x.customExplicit) p.push('u', `${x.custom.toUpperCase()}FF`);
  if (x.outlines !== d.outlines) p.push('h', x.outlines ? '1' : '0');
  if (x.outlineThickness !== d.outlineThickness) p.push('t', String(x.outlineThickness));
  if (x.outlineOpacity !== d.outlineOpacity) p.push('o', fmt(x.outlineOpacity));
  if (x.dot !== d.dot) p.push('d', x.dot ? '1' : '0');
  if (x.dotThickness !== d.dotThickness) p.push('z', String(x.dotThickness));
  if (x.dotOpacity !== d.dotOpacity) p.push('a', fmt(x.dotOpacity));
  for (const [prefix, g, def] of [['0', x.inner, d.inner], ['1', x.outer, d.outer]] as const) {
    for (const k of LINE_KEYS) {
      if (k === 'v' && !g.separateV) continue;
      const a = lineValue(g, k);
      if (k !== 'v' && a === lineValue(def, k)) continue;
      p.push(`${prefix}${k}`, typeof a === 'boolean' ? (a ? '1' : '0') : fmt(a));
    }
  }
  for (const [k, v] of x.extra) p.push(k, v);
  return ['0', ...x.head, 'P', ...p, ...x.tail].join(';');
}
