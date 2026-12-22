import { createContext, use, useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { App as AntdApp, ConfigProvider } from 'antd';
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
// App-wide antd defaults live here too, so no page repeats them: dialogs open in the middle of the screen (UX34) and
// a table row's details open from a chevron, not a plus (UX24).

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
};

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

export function DesignProvider({ config, children }: { config: DesignConfig; children: ReactNode }) {
  // The app follows the device theme, live, until the person picks a mode in the user menu; choosing the mode the
  // device already has hands the choice back to the device.
  const defaultMode = config.defaultMode ?? 'system';
  const followsDevice = defaultMode === 'system';
  const device = useSyncExternalStore<ThemeMode>(subscribeScheme, systemMode, () => 'light');
  const [chosen, setChosen] = useState<ThemeMode | null>(readSavedMode);
  const mode: ThemeMode = chosen ?? (followsDevice ? device : defaultMode);
  const touch = useSyncExternalStore(subscribeTouch, readTouch, () => false);
  const built = useMemo(() => buildDesign(config, mode, { touch }), [config, mode, touch]);
  const nav: NavMode = config.nav === 'pinned' ? 'pinned' : 'floating';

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
    tag.textContent = `:root{${Object.entries(built.cssVars).map(([k, v]) => `${k}:${v};`).join('')}}`;
  }, [mode, built, nav]);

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
    }),
    [mode, setMode, toggleMode, built, nav],
  );

  return (
    <DesignContext value={value}>
      <ConfigProvider theme={built.theme} modal={{ centered: true }} table={{ expandable: { expandIcon: (p) => <ExpandToggle {...p} /> } }}>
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
