import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * The height that runs an element from where it starts down to the bottom of the window (references/ux-layout.md
 * UX24, UX40), less the page's bottom padding. It re-measures when the window or the page content above the element
 * changes height (a banner that comes or goes, fonts, a wrapped header). `undefined` while it is off.
 */
export function useFillHeight(ref: RefObject<HTMLElement | null>, on: boolean, minHeight = 360): number | undefined {
  const [height, setHeight] = useState<number>();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!on || !el) {
      setHeight(undefined);
      return;
    }
    const measure = () => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      const wrap = el.closest('.content-wrap');
      const bottom = wrap ? parseFloat(getComputedStyle(wrap).paddingBottom) || 0 : 24;
      const next = Math.max(minHeight, Math.floor(window.innerHeight - top - bottom));
      setHeight((h) => (h === next ? h : next));
    };
    measure();
    // Watch the page content, not the body: antd's reset.css pins html and body to the window height, so the body
    // never resizes with the page and a banner above the element would leave it too tall or too short.
    const observer = new ResizeObserver(measure);
    observer.observe(el.closest('.content-wrap') ?? el.parentElement ?? document.body);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ref, on, minHeight]);
  return height;
}
