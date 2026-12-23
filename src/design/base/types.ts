// The contract between the base layer, the style modules and the client brand.
// A style module (styles/<id>/style.ts) default-exports a StyleModule. The base never
// imports a style by name: design.config.ts hands the active one in, so a style folder
// can be added or deleted without touching the base or any other style.

import type { ThemeConfig } from 'antd';

export type ThemeMode = 'light' | 'dark';

/** Sidebar placement: 'pinned' to the screen edge, or 'floating' where the style floats it. */
export type NavMode = 'floating' | 'pinned';

/** One setting of a style, for example Depth: normal | less | more. */
export type VariantSetting = {
  key: string;
  label: string;
  options: readonly { value: string; label: string }[];
  /** The option used when design.config.ts does not name one. */
  default: string;
};

/**
 * Client brand input, from the client's references (site, logo, brand book).
 * Only colours, fonts, the name and the logo are taken. Shape, depth, spacing and
 * motion always come from the design style. The active style's BrandPolicy decides
 * which of these fields it accepts; a refused field is dropped and reported.
 */
export type ClientBrand = {
  name?: string;
  /** Main brand colour, hex. Becomes the accent (antd colorPrimary) when the style allows it. */
  primary?: string;
  /** Second brand colour, hex. */
  secondary?: string;
  /** More brand colours, hex, for charts and categorical tags. */
  palette?: string[];
  /** Body font family name, for example 'Inter'. */
  fontFamily?: string;
  /** Display / heading font family name. */
  headingFontFamily?: string;
  /** Logo URL, for example '/logo.svg' from public/. It is the favicon too. */
  logo?: string;
  /** One to three letters for the brand mark when there is no logo (default: the first letter of the name). */
  mark?: string;
};

/** What a style lets a client brand change. */
export type BrandPolicy = {
  /** The client primary may become the accent colour. */
  primary: boolean;
  /** 'allowed': a second accent; 'charts-only': only the second chart series; 'ignored': dropped. */
  secondary: 'allowed' | 'charts-only' | 'ignored';
  /** 'allowed' or 'charts-only' (both feed the categorical series), 'ignored': the style's own palette stays. */
  palette: 'allowed' | 'charts-only' | 'ignored';
  bodyFont: boolean;
  headingFont: boolean;
  /**
   * What happens when a white label on the primary stays under 4.5:1. The label and the fill are derived together
   * (references/client-brand.md "Label and fill"): a light fill with a dark label reads as a mismatch in most styles.
   * 'deep-fill': the fill becomes a deeper shade of the same hue (OKLCH lightness down) until white reads 4.5:1;
   *   the client's own light tone stays as `ResolvedBrand.tint` for soft tints. A light yellow, amber or lime
   *   (it would turn olive or brown) keeps its colour and takes the dark label. Flat, Flat 2.0, Glassmorphism,
   *   Neumorphism and new styles use it.
   * 'ink-label': a light / pastel primary keeps its colour and takes a dark label; a mid-tone primary is deepened
   *   until white reads 4.5:1. Only for styles whose labels, outlines and shadows are one ink by design
   *   (Neo-Brutalism, Brutalism): there the ink label is the match.
   * 'keep': antd's own behaviour for mid-tones (the Default look: antd blue keeps its white label at 4.1:1); a light
   *   colour still gets the deep fill, as with 'deep-fill'.
   * 'darken': the same as 'deep-fill' (older name).
   */
  pastel: 'deep-fill' | 'ink-label' | 'keep' | 'darken';
  /**
   * The accent must read at least this contrast against the page surface (non-text: 3).
   * The resolver darkens (light mode) a primary that is too light. 0 = no check.
   */
  minAccentContrast?: number;
};

export type ResolvedBrand = {
  name?: string;
  logo?: string;
  /** Letters of the brand mark, shown when there is no logo, and on the generated favicon. */
  mark: string;
  /** Final accent colour (antd default #1677FF when there is no client primary or the style refuses it). */
  primary: string;
  /** Label colour on a primary fill: white, or the ink for a light yellow (or any light colour in an ink-label style). */
  onPrimary: string;
  /**
   * The client's own colour when the fill had to change (a light brand colour that took the deep fill): kept for soft
   * tints (selected backgrounds, the hero glow), never for text, lines or the focus ring. Also `--ds-brand-tint`.
   */
  tint?: string;
  /**
   * The colour of info notices and "in progress" marks (references/ux-layout.md UX46): the primary while it is a cool
   * hue, a calm blue when the primary sits in the range of the status colours (red, orange, yellow, green), where an
   * info notice in the brand colour would read as an error, a warning or a success. A style that draws info in its
   * own CSS reads this, never `primary`.
   */
  info: string;
  secondary?: string;
  /** Categorical series for charts and tags. */
  palette: string[];
  bodyFont?: string;
  headingFont?: string;
  /** Plain-language notes on brand inputs the style refused or changed. */
  notes: string[];
};

export type StyleFonts = { body?: string; heading?: string; mono?: string };

export type StyleContext = {
  mode: ThemeMode;
  /** Every setting of the style with its chosen option (defaults filled in). */
  variants: Record<string, string>;
  brand: ResolvedBrand;
};

export type StyleModule = {
  /** Folder name; also written to <html data-design-style>. */
  id: string;
  name: string;
  variants: readonly VariantSetting[];
  brandPolicy: BrandPolicy | ((variants: Record<string, string>) => BrandPolicy);
  /** Font families of the style (may depend on the variants). A client font replaces one only when the policy allows it. */
  fonts?: StyleFonts | ((variants: Record<string, string>) => StyleFonts);
  /**
   * Space between cards in px when the style has no Gap setting (for example 0 for a ruled grid).
   * A Gap setting, when present, wins. Omit it to use 8.
   */
  gap?: number | ((variants: Record<string, string>) => number);
  /** The style's own categorical palette (used when the client gives none or the policy ignores it). */
  palette?: (ctx: Omit<StyleContext, 'brand'> & { primary: string }) => string[];
  /** antd theme fragment, deep-merged over the base theme. May set algorithm. */
  theme: (ctx: StyleContext) => ThemeConfig;
  /** Plain-language notes the style adds to brand.notes (for example a colour it lifted in dark mode). */
  brandNotes?: (ctx: StyleContext) => string[];
  /** Extra CSS variables (--ds-*) set on <html> for style.css. */
  cssVars?: (ctx: StyleContext) => Record<string, string>;
  /**
   * Whether one block may be dark on a light page: the Spotlight of a home screen and the dark sidebar
   * (references/ux-layout.md UX47). Default true. A style whose material has no dark band (one base material, glass),
   * or whose colour blocks already do that job, sets false: the Spotlight keeps its layout in the style's own
   * material, and `sidebar: 'dark'` is ignored.
   */
  darkBlocks?: boolean;
};

export type DesignConfig = {
  /** null = Default: the base look on Ant Design's palette, no style module. */
  style: StyleModule | null;
  /** Chosen option per setting, by setting key. Missing keys take the setting default. */
  variants?: Record<string, string>;
  brand?: ClientBrand;
  /** Mode until the person chooses one: 'system' (default: follow the device theme, live), 'light' or 'dark'. */
  defaultMode?: ThemeMode | 'system';
  /** 'dark': the sidebar is dark on the light page too, in the style's own dark tones. Off by default: it shows on every
   *  screen (UX47). A style without dark blocks ignores it and says so in the brand notes. */
  sidebar?: 'light' | 'dark';
  /** Sidebar (<html data-nav>): 'floating' (default, the style decides) or 'pinned' to the screen edge, for a dense nav (UX8). */
  nav?: NavMode;
};
