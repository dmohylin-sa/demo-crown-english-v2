// Small colour helpers for the base, the brand resolver and the style modules.
// Hex in, hex out. Contrast uses the WCAG 2 relative-luminance formula.

type RGB = { r: number; g: number; b: number };

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isHex(value: unknown): value is string {
  return typeof value === 'string' && HEX.test(value.trim());
}

export function toRgb(hex: string): RGB {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function toHex({ r, g, b }: RGB): string {
  const c = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

/** Mix a toward b by t (0 = a, 1 = b). */
export function mix(a: string, b: string, t: number): string {
  const x = toRgb(a);
  const y = toRgb(b);
  return toHex({ r: x.r + (y.r - x.r) * t, g: x.g + (y.g - x.g) * t, b: x.b + (y.b - x.b) * t });
}

export const lighten = (hex: string, t: number) => mix(hex, '#FFFFFF', t);
export const darken = (hex: string, t: number) => mix(hex, '#000000', t);

/** rgba() string from a hex and an alpha. */
export function alpha(hex: string, a: number): string {
  const { r, g, b } = toRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function luminance(hex: string): number {
  const { r, g, b } = toRgb(hex);
  const ch = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** White or ink, whichever reads better on the fill (white wins when it reaches 4.5:1). */
export function readableOn(fill: string, ink = '#141414'): string {
  return contrast('#FFFFFF', fill) >= 4.5 ? '#FFFFFF' : ink;
}

/** Darken (on a light surface) or lighten (on a dark one) until the colour reaches `min` against `surface`. */
export function ensureContrast(color: string, surface: string, min: number): string {
  if (contrast(color, surface) >= min) return color;
  const towards = luminance(surface) > 0.5 ? '#000000' : '#FFFFFF';
  for (let t = 0.04; t <= 1; t += 0.04) {
    const next = mix(color, towards, t);
    if (contrast(next, surface) >= min) return next;
  }
  return towards;
}

/**
 * A soft fill that stands off the surfaces it sits on (references/ux-layout.md UX33): `color` is mixed into `card`
 * until the fill reads `min` against the card (1.3:1 by default) and `min - 0.15` against the page behind the card,
 * so a tag never blends into a white card or a grey page. The label is the colour itself, pushed to 4.5:1 on the fill.
 */
export function softTone(color: string, card: string, page = card, min = 1.3): { bg: string; ink: string } {
  let bg = mix(card, color, 0.14);
  for (let t = 0.14; t <= 0.6; t += 0.02) {
    bg = mix(card, color, t);
    if (contrast(bg, card) >= min && contrast(bg, page) >= min - 0.15) break;
  }
  return { bg, ink: ensureContrast(color, bg, 4.5) };
}

/** A neutral fill (a grey tag, a tab track) that stands off the card and the page the same way: the ink mixed in. */
export function neutralTone(ink: string, card: string, page = card, min = 1.3): string {
  let bg = mix(card, ink, 0.06);
  for (let t = 0.06; t <= 0.4; t += 0.01) {
    bg = mix(card, ink, t);
    if (contrast(bg, card) >= min && contrast(bg, page) >= min - 0.15) break;
  }
  return bg;
}

// ---- HSL, for hue shifts (gradients, glass grounds, categorical tones) ----

export function toHsl(hex: string): { h: number; s: number; l: number } {
  const { r, g, b } = toRgb(hex);
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  h *= 60;
  return { h, s, l };
}

export function fromHsl(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x];
  return toHex({ r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 });
}

/** Rotate the hue by `deg` degrees, keeping saturation and lightness. */
export function shiftHue(hex: string, deg: number): string {
  const { h, s, l } = toHsl(hex);
  return fromHsl(h + deg, s, l);
}

// ---- OKLCH, for perceptual lightness steps (the deep fill of a light brand colour) ----

const toLinear = (v: number) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const toGamma = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

/** OKLCH of a hex colour: L 0-1, C (chroma, about 0-0.37), h in degrees. */
export function toOklch(hex: string): { L: number; C: number; h: number } {
  const { r, g, b } = toRgb(hex);
  const R = toLinear(r), G = toLinear(g), B = toLinear(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, Bb), h: ((Math.atan2(Bb, A) * 180) / Math.PI + 360) % 360 };
}

/** Hex from OKLCH; a colour outside sRGB loses chroma until it fits (hue and lightness stay). */
export function fromOklch(L: number, C: number, h: number): string {
  const rad = (h * Math.PI) / 180;
  const linear = (c: number) => {
    const a = c * Math.cos(rad), b = c * Math.sin(rad);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
  };
  let c = C;
  let v = linear(c);
  while (c > 0 && !v.every((x) => x >= -0.0005 && x <= 1.0005)) {
    c = Math.max(0, c - 0.002);
    v = linear(c);
  }
  const ch = (x: number) => toGamma(Math.min(1, Math.max(0, x)));
  return toHex({ r: ch(v[0]), g: ch(v[1]), b: ch(v[2]) });
}

/**
 * Yellow, amber and lime (OKLCH hue 60-118): a deeper shade of these turns olive or brown, so a light one keeps its
 * colour and takes a dark label instead of a deep fill (references/client-brand.md).
 */
/** True when a colour sits in the hue range of the status colours (red, orange, yellow, green) with enough chroma
 *  to read as one of them. Cool hues (teal, blue, indigo, purple) and near-greys are not status-like. */
export function isStatusLike(hex: string): boolean {
  const { C, h } = toOklch(hex);
  return C >= 0.05 && (h >= 345 || h <= 165);
}

export function deepensMuddy(hex: string): boolean {
  const { C, h } = toOklch(hex);
  return C >= 0.05 && h >= 60 && h <= 118;
}

/**
 * The deep fill of a brand colour: the same hue at a lower OKLCH lightness, until `label` reads `min` on it (white at
 * 4.5:1 by default). A pale colour gains some chroma on the way (up to 1.6 times, at most 0.16), so its deep shade
 * stays a clear colour instead of a dusty one. A colour that already passes comes back unchanged.
 */
export function deepen(color: string, label = '#FFFFFF', min = 4.5): string {
  if (contrast(label, color) >= min) return color.toUpperCase();
  const { L, C, h } = toOklch(color);
  const chroma = C < 0.02 ? C : Math.max(C, Math.min(C * 1.6, 0.16));
  for (let l = L; l > 0.05; l -= 0.005) {
    const next = fromOklch(l, chroma, h);
    if (contrast(label, next) >= min) return next;
  }
  return '#000000';
}

/**
 * A brand colour made vivid for a dark ground (the wash and the chart marks of a Spotlight, UX47): the same hue at a
 * higher OKLCH lightness until it reads `min` on `surface`. Mixing in white would do that too, but it greys the colour:
 * an orange turns tan. A dull colour (a navy) gains chroma on the way, so it still reads as blue beside a neutral
 * grey. A true grey has no hue to raise and becomes a near-white.
 */
export function vividOn(color: string, surface: string, min: number): string {
  const { L, C, h } = toOklch(color);
  if (C < 0.02) return '#E8EAEE';
  const chroma = Math.max(C, Math.min(C * 2.6, 0.15));
  for (let l = Math.max(L, 0.5); l < 0.97; l += 0.01) {
    const next = fromOklch(l, chroma, h);
    if (contrast(next, surface) >= min) return next;
  }
  return '#FFFFFF';
}
