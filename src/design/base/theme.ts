// Builds the app's antd theme in three layers:
//   1. base  - Ant Design's default palette + the modern house polish (the "Default" look)
//   2. style - the active design style module (styles/<id>/style.ts), deep-merged over the base
//   3. brand - the client's colours and fonts, filtered by the style's BrandPolicy (brand.ts)
// Nothing here names a style: the active one comes in through DesignConfig.

import { theme as antdTheme, type ThemeConfig } from 'antd';
import type { DesignConfig, ResolvedBrand, StyleContext, StyleModule, ThemeMode } from './types';
import { resolveBrand } from './brand';
import { BUTTON_TEXT, CONTROL_SIZES, TOUCH_CONTROL_SIZES, gapOf, radiusOf, radiusVars } from './scales';
import { alpha, contrast, deepen, deepensMuddy, ensureContrast, isHex, luminance, mix, neutralTone, softTone, toHex, vividOn } from './color';

export const BASE_FONT =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
export const BASE_MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

/** The bundled "<Family> Variable" first, then "<Family>": a locally installed copy never replaces it. */
export function fontStack(family: string | undefined, fallback = BASE_FONT): string {
  if (!family) return fallback;
  const name = family.replace(/\s+variable$/i, '');
  return `"${name} Variable", "${name}", ${fallback}`;
}

/** Every setting of the style with a valid option; unknown or missing values take the default. */
export function withDefaults(style: StyleModule | null, chosen: Record<string, string> = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of style?.variants ?? []) {
    const v = chosen[s.key];
    out[s.key] = v && s.options.some((o) => o.value === v) ? v : s.default;
  }
  return out;
}

/** The base look: antd defaults plus the structural polish. Colours stay on the antd algorithm. */
export function baseTheme(ctx: StyleContext, bodyFont: string): ThemeConfig {
  const dark = ctx.mode === 'dark';
  return {
    algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      colorPrimary: ctx.brand.primary,
      colorInfo: ctx.brand.primary,
      borderRadius: 10,
      borderRadiusLG: 16,
      borderRadiusSM: 8,
      // One control scale in every style (UX22): 36 / 28 / 44. Phones get the touch scale in buildDesign().
      ...CONTROL_SIZES,
      fontSize: 14,
      fontFamily: bodyFont,
      fontFamilyCode: BASE_MONO,
      colorBgLayout: dark ? '#0B0C0E' : '#F4F5F7',
      ...(dark ? {} : { colorBorderSecondary: '#ECEDF0' }),
      // A light brand colour that took the deep fill keeps its own tone in the soft selection tints (light mode).
      ...(ctx.brand.tint && !dark ? { colorPrimaryBg: mix(ctx.brand.tint, '#FFFFFF', 0.82), colorPrimaryBgHover: mix(ctx.brand.tint, '#FFFFFF', 0.7) } : {}),
    },
    components: {
      Layout: {
        // The header sits right of the full-height sider, in the sider's surface (references/ux-layout.md UX8).
        headerBg: dark ? '#141414' : '#FFFFFF',
        headerColor: dark ? 'rgba(255, 255, 255, 0.88)' : 'rgba(0, 0, 0, 0.88)',
        headerHeight: 60,
        headerPadding: '0 20px',
        // No siderBg: <Sider theme="light"> follows colorBgContainer in both modes.
      },
      Menu: {
        itemBorderRadius: 10,
        itemHeight: 44,
        itemMarginInline: 10,
        itemMarginBlock: 4,
        iconSize: 16,
        activeBarBorderWidth: 0,
      },
      // Head and body share one side padding, so a card's title, tabs and content start on one line (UX24).
      Card: { headerFontSize: 16, headerHeight: 52, headerPadding: 24, bodyPadding: 24 },
      // The label on a primary fill (dark ink for a light brand colour). Only here, not in the global
      // colorTextLightSolid, which antd also uses on dark surfaces (tooltips, avatars, solid tags).
      Button: { ...BUTTON_TEXT, fontWeight: 600, primaryShadow: 'none', defaultShadow: 'none', dangerShadow: 'none', primaryColor: ctx.brand.onPrimary },
      Table: {
        cellPaddingBlock: 15,
        headerSplitColor: 'transparent',
        ...(dark ? {} : { headerBg: '#FAFAFB', headerColor: '#6B7079', borderColor: '#EFF0F2' }),
      },
      Statistic: { contentFontSize: 28 },
      // Tabs and segmented controls read at a glance (UX33): the item that is on is the lightest plate on a visibly
      // darker track (white on grey; in dark a lifted plate on a sunk track), its label in the heading ink.
      Segmented: dark
        ? { trackBg: '#0A0A0B', itemSelectedBg: '#34363B', itemSelectedColor: '#FFFFFF', itemColor: 'rgba(255, 255, 255, 0.65)', itemHoverColor: '#FFFFFF', trackPadding: 3 }
        : { trackBg: neutralTone('#101828', '#FFFFFF', '#F4F5F7', 1.2), itemSelectedBg: '#FFFFFF', itemSelectedColor: 'rgba(0, 0, 0, 0.88)', itemColor: 'rgba(0, 0, 0, 0.65)', itemHoverColor: 'rgba(0, 0, 0, 0.88)', trackPadding: 3 },
      Tabs: { itemColor: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.65)', itemHoverColor: dark ? '#FFFFFF' : 'rgba(0, 0, 0, 0.88)' },
      // readable count badges (antd's small one is 14px)
      Badge: { indicatorHeight: 22, indicatorHeightSM: 20, textFontSize: 12, textFontSizeSM: 12, textFontWeight: 600 },
      Tag: { borderRadiusSM: 999 }, // pill tags
    },
  };
}

type Plain = Record<string, unknown>;
const isPlain = (v: unknown): v is Plain => typeof v === 'object' && v !== null && !Array.isArray(v) && typeof v !== 'function';

/** Deep merge for theme fragments: objects merge, everything else (arrays, functions, algorithm) replaces. */
export function mergeTheme<T extends object>(base: T, over: object | undefined): T {
  if (!over) return base;
  const out: Plain = { ...(base as unknown as Plain) };
  for (const [k, v] of Object.entries(over)) {
    if (v === undefined) continue;
    const cur = out[k];
    out[k] = isPlain(v) && isPlain(cur) && k !== 'algorithm' ? mergeTheme(cur, v) : v;
  }
  return out as unknown as T;
}

/** Status colours for chart marks (not for tags or text): validated as a pair with the dataviz palette validator. */
export const CHART_TONES: Record<ThemeMode, Record<string, string>> = {
  light: { '--ds-chart-good': '#2B6E1A', '--ds-chart-bad': '#F25A5A', '--ds-chart-warn': '#D48806', '--ds-chart-info': '#1677FF', '--ds-chart-neutral': '#A3A9B3' },
  dark: { '--ds-chart-good': '#3FB950', '--ds-chart-bad': '#C9363B', '--ds-chart-warn': '#D89614', '--ds-chart-info': '#3C89E8', '--ds-chart-neutral': '#5B6170' },
};

export type BuiltDesign = {
  /** The brand colour is too close to a dark Spotlight to be its button (a navy, UX47): the button turns white. */
  spotInverse: boolean;
  theme: ThemeConfig;
  cssVars: Record<string, string>;
  brand: ResolvedBrand;
  variants: Record<string, string>;
  /** Space between cards in px: use it for Row gutter and Flex gap. */
  gap: number;
  styleId: string;
  /** Words for <html data-design-variants>, e.g. "depth-more grey-neutral radius-3". */
  variantWords: string;
};

/** Raises every control to the touch scale (UX17: tap targets of 40 px and more); larger style values stay. */
function withTouchSizes(theme: ThemeConfig): ThemeConfig {
  const token = { ...theme.token };
  for (const [key, min] of Object.entries(TOUCH_CONTROL_SIZES) as [keyof typeof TOUCH_CONTROL_SIZES, number][]) {
    const current = typeof token[key] === 'number' ? (token[key] as number) : 0;
    token[key] = Math.max(current, min);
  }
  return { ...theme, token };
}

export type BuildOptions = {
  /** A phone or a coarse pointer: controls take the touch scale (DesignProvider decides it from media queries). */
  touch?: boolean;
};

function compose(cfg: DesignConfig, mode: ThemeMode, opts: BuildOptions = {}) {
  const style = cfg.style;
  const variants = withDefaults(style, cfg.variants);
  const brand = resolveBrand(cfg.brand, style, variants, mode);
  const ctx: StyleContext = { mode, variants, brand };
  const extra = style?.brandNotes?.(ctx) ?? [];
  if (extra.length) brand.notes.push(...extra);
  if (cfg.sidebar === 'dark' && style?.darkBlocks === false) brand.notes.push(`${style.name} keeps its own sidebar: a dark sidebar is not part of this style, so the setting is ignored.`);
  const fonts = typeof style?.fonts === 'function' ? style.fonts(variants) : style?.fonts;
  const bodyFont = fontStack(brand.bodyFont ?? fonts?.body);
  const styled = withInfoTone(mergeTheme(baseTheme(ctx, bodyFont), style?.theme(ctx)), brand);
  const merged = withMenuTone(withTagTones(withFieldStates(opts.touch ? withTouchSizes(styled) : styled)), mode);
  // badge red: the white number at 4.5:1 or more (antd's #FF4D4F gives 3.3:1); a style's own Badge colour wins
  const red = typeof merged.token?.colorError === 'string' ? merged.token.colorError : '#FF4D4F';
  merged.components = { ...merged.components, Badge: { colorError: ensureContrast(red, '#FFFFFF', 4.8), ...merged.components?.Badge } };
  return { style, variants, brand, ctx, bodyFont, fonts, theme: merged };
}

/** Info is not a warning (references/ux-layout.md UX46). Info notices, the "processing" tag and its tiles take the
 *  brand colour, which works while the brand is a cool hue. A red, orange, yellow or green brand would make "we are
 *  checking your request" read as an error, a warning or a success, so the resolver hands info a calm blue
 *  (`brand.info`). Here the seed is set and every info token a style derived from the brand is dropped, so antd
 *  derives the whole info ramp from the blue. Links stay in the brand colour. */
function withInfoTone(theme: ThemeConfig, brand: ResolvedBrand): ThemeConfig {
  if (brand.info === brand.primary) return theme;
  const strip = (o: object | undefined) => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => !/^colorInfo/.test(k)));
  const components: Record<string, object> = { ...theme.components };
  for (const name of ['Tag', 'Alert', 'Message', 'Notification', 'Result', 'Badge', 'Timeline']) {
    if (components[name]) components[name] = strip(components[name]);
  }
  const before = antdTheme.getDesignToken(theme);
  const link = { colorLink: before.colorLink, colorLinkHover: before.colorLinkHover, colorLinkActive: before.colorLinkActive };
  return { ...theme, token: { ...link, ...strip(theme.token), colorInfo: brand.info }, components: components as ThemeConfig['components'] };
}

/** The selected menu item in dark mode reads 4.5:1 on its soft tint: antd puts the brand colour itself on a dark shade
 *  of it (2.3:1 for a violet). It shows in dark mode and in a dark sidebar. A style's own label wins. */
function withMenuTone(theme: ThemeConfig, mode: ThemeMode): ThemeConfig {
  const menu = theme.components?.Menu;
  const t = antdTheme.getDesignToken(theme);
  if (mode !== 'dark' || menu?.itemSelectedColor || !isHex(t.colorPrimary) || !isHex(t.controlItemBgActive)) return theme;
  return { ...theme, components: { ...theme.components, Menu: { ...menu, itemSelectedColor: vividOn(t.colorPrimary, t.controlItemBgActive, 4.5) } } };
}

const FIELDS = ['Input', 'InputNumber', 'Select', 'DatePicker', 'Mentions', 'Cascader', 'TreeSelect', 'Form'] as const;

/** The status inks of fields (UX32): error and warning at 4.5:1 on the card, the page and overlays. */
export function fieldInks(theme: ThemeConfig): { error: string; warning: string } {
  const t = antdTheme.getDesignToken(theme);
  const surfaces = [t.colorBgContainer, t.colorBgLayout, t.colorBgElevated].filter(isHex);
  const ink = (c: string) => (isHex(c) ? surfaces.reduce((x, bg) => ensureContrast(x, bg, 4.5), c) : c);
  return { error: ink(t.colorError), warning: ink(t.colorWarning) };
}

/** A colour as hex: an rgb(a) ink (antd's own are translucent) is laid over `bg`. */
function solid(c: unknown, bg: string): string | undefined {
  if (isHex(c)) return c;
  const m = typeof c === 'string' ? /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?/.exec(c) : null;
  return m ? mix(bg, toHex({ r: +m[1], g: +m[2], b: +m[3] }), m[4] === undefined ? 1 : +m[4]) : undefined;
}

/** Field states (UX32), for every style: the line, message and focus ring of an invalid or warning field take one
 *  status ink that reads 4.5:1 (antd's hover border and amber fail 3:1); field icons keep the secondary ink instead of
 *  turning red; the placeholder reads 4.5:1 on the field's plate (UX21; antd's is under 2:1). What a style sets
 *  itself wins. */
function withFieldStates(theme: ThemeConfig): ThemeConfig {
  const { error, warning } = fieldInks(theme);
  const t = antdTheme.getDesignToken(theme);
  const icon = t.colorTextSecondary;
  const card = t.colorBgContainer;
  const input = (theme.components?.Input ?? {}) as Record<string, unknown>;
  // the plate at rest and focused, and under the status wash of an invalid field (at most 12 %)
  const plates = (isHex(card) ? [input.colorBgContainer, input.activeBg, card].map((c) => solid(c, card)).filter(isHex) : [])
    .flatMap((p) => [p, ...[error, warning].filter(isHex).map((s) => mix(p, s, 0.12))]);
  const start = isHex(card) ? solid(t.colorTextPlaceholder, card) : undefined;
  const placeholder = start && plates.reduce((c, bg) => ensureContrast(c, bg, 4.5), start);
  const status = {
    colorError: error, colorErrorBorderHover: error, colorWarning: warning, colorWarningBorderHover: warning,
    ...(isHex(error) ? { errorActiveShadow: `0 0 0 2px ${alpha(error, 0.28)}` } : {}),
    ...(isHex(warning) ? { warningActiveShadow: `0 0 0 2px ${alpha(warning, 0.28)}` } : {}),
    ...(placeholder ? { colorTextPlaceholder: placeholder } : {}),
  };
  const components: Record<string, object> = { ...theme.components };
  for (const name of FIELDS) components[name] = { ...status, ...(components[name] ?? {}) };
  return {
    ...theme,
    token: { colorErrorAffix: icon, colorWarningAffix: icon, ...theme.token },
    components: components as ThemeConfig['components'],
  };
}

const TAG_STATUS = ['Success', 'Info', 'Warning', 'Error'] as const;

/** The soft pair of each status and the neutral fill of tags (UX33): fills that stand off the card (1.3:1) and the
 *  page behind it, labels at 4.5:1 on the fill. antd's own pale fills blend into a white card and a grey page.
 *  --ds-plate is the pale grey for something to read on a card (a message, a list pane, UX40): a step off the card,
 *  lighter than a tag; --ds-plate-link is the link on it and --ds-chip-primary-ink the number on a brand-tinted box, both
 *  at 4.5:1. A card that is not a plain colour (glass) sets none of them; CSS reads them with a fallback. */
export function tagTones(theme: ThemeConfig): Record<string, string> {
  const t = antdTheme.getDesignToken(theme);
  const card = t.colorBgContainer;
  const page = t.colorBgLayout;
  if (!isHex(card) || !isHex(page)) return {};
  const vars: Record<string, string> = {};
  for (const s of TAG_STATUS) {
    const color = t[`color${s}`];
    if (!isHex(color)) continue;
    const tone = softTone(color, card, page);
    vars[`--ds-tag-${s.toLowerCase()}-bg`] = tone.bg;
    vars[`--ds-tag-${s.toLowerCase()}-ink`] = tone.ink;
  }
  const ink = luminance(card) > 0.5 ? '#101828' : '#FFFFFF';
  vars['--ds-tag-neutral-bg'] = neutralTone(ink, card, page);
  vars['--ds-plate'] = neutralTone(ink, card, card, 1.09);
  if (isHex(t.colorLink)) vars['--ds-plate-link'] = ensureContrast(mix(t.colorLink, ink, 0.2), vars['--ds-plate'], 4.5);
  if (isHex(t.colorPrimary)) vars['--ds-chip-primary-ink'] = ensureContrast(mix(t.colorPrimary, ink, 0.5), mix(card, t.colorPrimary, 0.2), 4.5);
  return vars;
}

/** The track and the selected plate of tabs and segmented controls (UX33): the item that is on is the lightest
 *  plate on a track that stands off the card (white on grey); in dark mode a lifted plate on a sunk track. */
export function tabTones(theme: ThemeConfig): Record<string, string> {
  const t = antdTheme.getDesignToken(theme);
  const card = t.colorBgContainer;
  const page = t.colorBgLayout;
  if (!isHex(card) || !isHex(page)) return {};
  return luminance(card) > 0.5
    ? { '--ds-tab-track': neutralTone('#101828', card, page, 1.2), '--ds-tab-thumb': card }
    : { '--ds-tab-track': mix(card, '#000000', 0.45), '--ds-tab-thumb': mix(card, '#FFFFFF', 0.16) };
}

/** The hairline that parts zones, item rows and panes inside a card (UX36): a line that reads on the card in every
 *  style, also where the style's own borders are transparent. A style with its own divider rule sets it in cssVars. */
export function dividerTone(theme: ThemeConfig): Record<string, string> {
  const card = antdTheme.getDesignToken(theme).colorBgContainer;
  if (!isHex(card)) return {};
  return { '--ds-divider': luminance(card) > 0.5 ? mix(card, '#101828', 0.1) : mix(card, '#FFFFFF', 0.13) };
}

/** The brand colour as a chart mark (`tone="primary"` in TimeChart): the brand itself while it reads 3:1 on the card,
 *  otherwise the same hue one step deeper (light) or more vivid (dark). A light yellow on a light card takes the ink: its
 *  deep shade turns olive (UX28). A see-through or tinted card is a little nearer to the mark, hence the margin. */
export function chartLead(theme: ThemeConfig, mode: ThemeMode): string | undefined {
  const { colorPrimary } = antdTheme.getDesignToken(theme);
  if (!isHex(colorPrimary)) return undefined;
  if (mode === 'dark') return contrast(colorPrimary, '#3A3E48') >= 3 ? colorPrimary : vividOn(colorPrimary, '#3A3E48', 3);
  if (contrast(colorPrimary, '#FFFFFF') >= 3.4) return colorPrimary;
  return deepensMuddy(colorPrimary) ? '#2B2F36' : deepen(colorPrimary, '#FFFFFF', 3.4);
}

/** The tones of a dark Spotlight (UX47), from the brand colour. The block is a near-black ground with a wash of the
 *  brand; the wash is as strong as it can be while the secondary text (white at 65 %) still reads 5:1 on it, so a
 *  yellow or a pastel brand never greys the text out. The chart marks are the brand colour and a neutral, lifted until
 *  they read 3.6:1 and 3:1 on that same wash, the lightest spot they can lie on: a navy brand would vanish otherwise. */
export function spotTones(theme: ThemeConfig): Record<string, string> {
  const { colorPrimary } = antdTheme.getDesignToken(theme);
  if (!isHex(colorPrimary)) return {};
  const ground = '#14161B';
  const vivid = vividOn(colorPrimary, ground, 3);
  let wash = ground;
  for (let t = 0.02; t <= (deepensMuddy(vivid) ? 0.14 : 0.5); t += 0.02) {
    const next = mix(ground, vivid, t);
    if (contrast(mix(next, '#FFFFFF', 0.65), next) < 5) break;
    wash = next;
  }
  return {
    '--ds-spot-ground': ground,
    '--ds-spot-wash': wash,
    '--ds-spot-mark': vividOn(colorPrimary, wash, 3.6),
    '--ds-spot-neutral': ensureContrast('#6B7282', wash, 3),
  };
}

/** Writes those pairs into the Tag tokens, for every status the style did not colour itself. A label the style set
 *  is kept when it still reads 4.5:1 on the new fill. Styles that draw tags in CSS (an outline, a shadow, a solid
 *  block) are not touched by tokens; they read the same pairs from `--ds-tag-*` when they want them. */
function withTagTones(theme: ThemeConfig): ThemeConfig {
  const tones = tagTones(theme);
  const own = (theme.components?.Tag ?? {}) as Record<string, unknown>;
  const tag: Record<string, unknown> = {};
  for (const s of TAG_STATUS) {
    const bg = tones[`--ds-tag-${s.toLowerCase()}-bg`];
    if (!bg || own[`color${s}Bg`] !== undefined) continue;
    const label = own[`color${s}`];
    tag[`color${s}Bg`] = bg;
    tag[`color${s}`] = isHex(label) ? ensureContrast(label, bg, 4.5) : tones[`--ds-tag-${s.toLowerCase()}-ink`];
  }
  if (own.defaultBg === undefined && tones['--ds-tag-neutral-bg']) tag.defaultBg = tones['--ds-tag-neutral-bg'];
  return { ...theme, components: { ...theme.components, Tag: { ...own, ...tag } } as ThemeConfig['components'] };
}

export function buildDesign(cfg: DesignConfig, mode: ThemeMode, opts: BuildOptions = {}): BuiltDesign {
  const { style, variants, brand, ctx, bodyFont, fonts, theme } = compose(cfg, mode, opts);
  const hasRadius = style?.variants.some((v) => v.key === 'radius');
  const radius = hasRadius ? radiusOf(variants) : { card: 16, panel: 12, control: 10, small: 8 };
  const styleGap = typeof style?.gap === 'function' ? style.gap(variants) : style?.gap;
  const gap = gapOf(variants, style ? (styleGap ?? 8) : 16);
  const pageBg = antdTheme.getDesignToken(theme).colorBgLayout;
  const field = fieldInks(theme);

  const cssVars: Record<string, string> = {
    '--ds-primary': brand.primary,
    '--ds-on-primary': brand.onPrimary,
    '--ds-brand-tint': brand.tint ?? brand.primary,
    '--ds-secondary': brand.secondary ?? brand.primary,
    '--ds-font-body': bodyFont,
    '--ds-font-heading': (() => {
      const heading = brand.headingFont ?? fonts?.heading;
      const body = brand.bodyFont ?? fonts?.body;
      return heading && heading !== body ? fontStack(heading, bodyFont) : bodyFont;
    })(),
    '--ds-font-mono': fontStack(fonts?.mono, BASE_MONO),
    '--ds-page-bg': pageBg,
    '--ds-header-h': `${Number(theme.components?.Layout?.headerHeight ?? 60)}px`,
    // Chart status marks (TimeChart, UX30): a green and a red apart in lightness, so they stay distinct for
    // colour-blind readers (dataviz validator: CVD dE 9.2 light, 12.5 dark), plus warning, info and a neutral grey.
    ...CHART_TONES[mode],
    // The brand colour as a chart mark, readable on the card (TimeChart tone="primary").
    '--ds-chart-lead': chartLead(theme, mode) ?? brand.primary,
    // Field status inks (UX32): the line, ring and tint of an invalid or warning field; a style may set its own.
    '--ds-field-error': field.error,
    '--ds-field-warning': field.warning,
    // The space between a field's prefix or suffix icon and its text, at every control size (UX32).
    '--ds-field-affix-gap': '8px',
    // Tag pairs (UX33): a status fill that stands off the card and the page, and its label at 4.5:1.
    ...tagTones(theme),
    ...tabTones(theme),
    ...dividerTone(theme),
    ...(mode === 'dark' && style?.darkBlocks !== false ? spotTones(theme) : {}),
    ...radiusVars(radius, gap),
    ...Object.fromEntries(brand.palette.map((c, i) => [`--ds-cat-${i + 1}`, c])),
    ...(style?.cssVars?.(ctx) ?? {}),
  };

  const wash = cssVars['--ds-spot-wash'];
  const fill = antdTheme.getDesignToken(theme).colorPrimary;
  return {
    spotInverse: isHex(wash) && isHex(fill) && contrast(fill, wash) < 1.6,
    theme,
    cssVars,
    brand,
    variants,
    gap,
    styleId: style?.id ?? 'default',
    variantWords: Object.entries(variants).map(([k, v]) => `${k}-${v}`).join(' '),
  };
}
