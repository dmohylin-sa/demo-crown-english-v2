import { createContext, use, useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { App as AntdApp, ConfigProvider, type ThemeConfig } from 'antd';
import { buildDesign } from '../theme';
import { faviconHref } from '../brand';
import type { DesignConfig, NavMode, ResolvedBrand, ThemeMode } from '../types';
import ExpandToggle from './ExpandToggle';

// Wraps the app in antd's ConfigProvider + <App>, owns the light / dark mode (it follows the device until the person
// chooses one, references/ux-layout.md UX27) and applies
// the design: <html data-theme data-design-style data-design-variants data-nav> and the --ds-* CSS
// variables that base/styles.css and the active style's style.css read. It also sets the favicon
// to the brand logo, or to the brand mark when there is no logo. On a phone or a touch screen it switches the
// controls to the touch scale (40 px tap targets, references/ux-layout.md UX17, UX22).
// It also prepares the dark island: the same design built for dark mode, for the one block that is dark on a light page
// (references/ux-layout.md UX47). DarkIsland.tsx uses it; its --ds-* variables sit on the class ds-dark.
// App-wide antd defaults live here too, so no page repeats them: dialogs open in the middle of the screen (UX34) and
// a table row's details open from a chevron, not a plus (UX24). While a stage of the page is full screen, dialogs, side
// panels, menus and messages open inside it (UX42): the browser shows nothing else. A side panel that is open when full
// screen ends moves back to the page and is built again, so keep what people type in it in the page's state.

const STORAGE_KEY = 'ui-theme-mode';
const VARS_ID = 'ds-design-vars';

type DesignValue = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  /** Active style id ('default' when there is no style module). */
  styleId: string;
  variants: Record<string, string>;
  brand: ResolvedBrand;
  /** Space between cards in px, for Row gutter / Flex gap. */
  gap: number;
  /** Sidebar placement from design.config.ts: 'pinned' to the screen edge, or 'floating' where the style floats it. */
  nav: NavMode;
  /**
   * The dark theme for one block on a light page (DarkIsland, UX47): the antd theme and the class that carries the
   * dark --ds-* variables. null when nothing has to change: the app is dark already, or the style has no dark blocks.
   */
  island: Island | null;
  /** The sidebar is a dark block on the light page: put the Sider in <DarkIsland when={darkSider}> with the class ds-dark. */
  darkSider: boolean;
  /** The style draws the Spotlight of a home as a dark block (UX47); false: in its own material. */
  darkBlocks: boolean;
  /** The Spotlight's primary button is white, because the brand colour would vanish on the dark block. */
  spotInverse: boolean;
};

export type Island = { theme: ThemeConfig; className: 'ds-dark' };

const DesignContext = createContext<DesignValue | null>(null);

function readSavedMode(): ThemeMode | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
}

const SCHEME_QUERY = '(prefers-color-scheme: dark)';
const systemMode = (): ThemeMode => (window.matchMedia?.(SCHEME_QUERY).matches ? 'dark' : 'light');
function subscribeScheme(onChange: () => void) {
  const list = window.matchMedia?.(SCHEME_QUERY);
  list?.addEventListener('change', onChange);
  return () => list?.removeEventListener('change', onChange);
}

let notesShown = false;

/** A phone width or a coarse pointer: controls take the touch scale. Same width as the base CSS phone rules. */
const TOUCH_QUERY = '(max-width: 640px), (pointer: coarse)';
function subscribeTouch(onChange: () => void) {
  const list = window.matchMedia?.(TOUCH_QUERY);
  list?.addEventListener('change', onChange);
  return () => list?.removeEventListener('change', onChange);
}
const readTouch = () => window.matchMedia?.(TOUCH_QUERY).matches ?? false;

/** The element that is full screen, when the page's overlays have to open inside it. A stage that sits in a dialog or a
 *  side panel is left out: that overlay would move into its own content. MediaFrame then serves its own controls. */
function subscribeStage(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange);
  return () => document.removeEventListener('fullscreenchange', onChange);
}
const readStage = (): HTMLElement | null => {
  const el = document.fullscreenElement;
  return el instanceof HTMLElement && el !== document.documentElement && !el.closest('.ant-modal-root, .ant-drawer') ? el : null;
};

export function DesignProvider({ config, children }: { config: DesignConfig; children: ReactNode }) {
  // The app follows the device theme, live, until the person picks a mode in the user menu; choosing the mode the
  // device already has hands the choice back to the device.
  const defaultMode = config.defaultMode ?? 'system';
  const followsDevice = defaultMode === 'system';
  const device = useSyncExternalStore<ThemeMode>(subscribeScheme, systemMode, () => 'light');
  const [chosen, setChosen] = useState<ThemeMode | null>(readSavedMode);
  const mode: ThemeMode = chosen ?? (followsDevice ? device : defaultMode);
  const touch = useSyncExternalStore(subscribeTouch, readTouch, () => false);
  const stage = useSyncExternalStore(subscribeStage, readStage, () => null);
  const built = useMemo(() => buildDesign(config, mode, { touch }), [config, mode, touch]);
  const nav: NavMode = config.nav === 'pinned' ? 'pinned' : 'floating';
  // The island is a whole second build, not a few overridden colours, so every pair the theme checks (labels on fills,
  // tags, field inks, chart tones) holds inside it too.
  const dark = useMemo(
    () => (mode === 'light' && config.style?.darkBlocks !== false ? buildDesign(config, 'dark', { touch }) : null),
    [config, mode, touch],
  );

  const setMode = useCallback(
    (next: ThemeMode) => {
      const back = followsDevice && next === systemMode();
      setChosen(back ? null : next);
      try {
        if (back) window.localStorage.removeItem(STORAGE_KEY);
        else window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // storage unavailable: keep the choice for this visit only
      }
    },
    [followsDevice],
  );
  const toggleMode = useCallback(() => setMode(mode === 'dark' ? 'light' : 'dark'), [mode, setMode]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = mode;
    root.dataset.designStyle = built.styleId;
    root.dataset.designVariants = built.variantWords;
    root.dataset.nav = nav;
    root.style.colorScheme = mode;
    // The --ds-* variables go into one <style> rule on :root (not inline on <html>), so a style's
    // own @supports / @media rules (:root[data-design-style=...]) can still override them, and a
    // style switch replaces the whole set instead of leaving old variables behind.
    let tag = document.getElementById(VARS_ID) as HTMLStyleElement | null;
    if (!tag) {
      tag = document.createElement('style');
      tag.id = VARS_ID;
      document.head.appendChild(tag);
    }
    const rule = (selector: string, vars: Record<string, string>) => `${selector}{${Object.entries(vars).map(([k, v]) => `${k}:${v};`).join('')}}`;
    tag.textContent = rule(':root', built.cssVars) + (dark ? rule('.ds-dark', { 'color-scheme': 'dark', ...dark.cssVars }) : '');
  }, [mode, built, dark, nav]);

  const icon = faviconHref(built.brand);
  useEffect(() => {
    let link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = icon.startsWith('data:image/svg') ? 'image/svg+xml' : '';
    link.href = icon;
  }, [icon]);

  useEffect(() => {
    if (notesShown || !built.brand.notes.length) return;
    notesShown = true;
    console.info('[design] brand notes:\n- ' + built.brand.notes.join('\n- '));
  }, [built.brand.notes]);

  const value = useMemo<DesignValue>(
    () => ({
      mode,
      setMode,
      toggleMode,
      styleId: built.styleId,
      variants: built.variants,
      brand: built.brand,
      gap: built.gap,
      nav,
      // inherit: false, or the light tokens of the app's theme would leak into the dark one
      island: dark ? { theme: { ...dark.theme, inherit: false }, className: 'ds-dark' } : null,
      darkSider: config.sidebar === 'dark' && !!dark,
      darkBlocks: config.style?.darkBlocks !== false,
      spotInverse: (dark ?? built).spotInverse,
    }),
    [mode, setMode, toggleMode, built, dark, nav, config.style, config.sidebar],
  );

  return (
    <DesignContext value={value}>
      {/* The X of a side panel or a sheet sits at the right end of its head, where a dialog has it (UX26). */}
      <ConfigProvider theme={built.theme} getPopupContainer={stage ? () => stage : undefined} modal={{ centered: true }} drawer={{ closable: { placement: 'end' } }} table={{ expandable: { expandIcon: (p) => <ExpandToggle {...p} /> } }}>
        <AntdApp>{children}</AntdApp>
      </ConfigProvider>
    </DesignContext>
  );
}

export function useDesign(): DesignValue {
  const ctx = use(DesignContext);
  if (!ctx) throw new Error('useDesign() must be used inside <DesignProvider>');
  return ctx;
}
