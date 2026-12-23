import { createContext, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useFillHeight } from './useFillHeight';
import { Card, Grid, type CardProps } from 'antd';

// The card of a list page whose main content is one table (references/ux-layout.md UX24). On a tablet or desktop it is
// as tall as its rows, and the window is its limit: a short list ends after its last row, with the note and the count
// right under it; a list that does not fit runs to the bottom of the window, its header row stays put and its rows
// scroll inside. On a phone (below md), or with fill={false}, it is a plain card at its natural height and the page
// scrolls (UX17 decides the columns there). A table under other blocks of a home takes fill={false}: a small scroll
// window low on the page hides most of its rows.
//
//   <TableCard title={<Segmented ... />} extra={<Flex gap={8}><Input.Search ... /><FilterDrawer ... /></Flex>}>
//     {(scroll) => <Table scroll={scroll} pagination={{ pageSize: 50, showTotal: (n) => `${n} cases` }} ... />}
//   </TableCard>
//
// Give the Table the `scroll` it hands you (x: 'max-content', y: the room it has), and keep the Table a direct
// child of the card body: the filters go in `toolbar` (a FilterBar, UX10), an Alert may sit before the table.
// One table per screen (UX24): where a page would show two (a dashboard's recent orders and recent failures), switch
// them with the card's own tabs, `tabList` / `activeTabKey` / `onTabChange`, and render the active one's Table:
//
//   <TableCard tabList={[{ key: 'failed', label: 'Recent failures' }, { key: 'orders', label: 'Recent orders' }]}
//     activeTabKey={tab} onTabChange={setTab} tabBarExtraContent={<Button type="link">View all</Button>}>
//     {(scroll) => (tab === 'failed' ? <Table scroll={scroll} ... /> : <Table scroll={scroll} ... />)}
//   </TableCard>
//
// With tabs, the `toolbar` sits on the tabs' row (tabs left, search and filters right) while there is room, so the
// card spends one row on its controls, not two. When the filters would not fit beside the tabs as dropdowns, the
// toolbar takes its own row under the tabs instead of hiding them (UX10); on a phone it goes under the tabs. `note` is one muted line at the
// bottom left of the card, on the pagination's line: what the list is ("Read-only log"), not a banner above it.
//
// It re-fits when the page content above it changes height (it watches `.content-wrap`).

export type TableCardScroll = { x: 'max-content'; y?: number };

/** A FilterBar in the card's toolbar reports the width its row needs, so the card can tell whether it fits beside
 *  the tabs. */
export const ToolbarNeedContext = createContext<((width: number) => void) | null>(null);

type TableCardProps = Omit<CardProps, 'children'> & {
  children: (scroll: TableCardScroll) => ReactNode;
  /** The list's controls (a FilterBar): above the table, or on the tabs' row when the card has tabs. */
  toolbar?: ReactNode;
  /** One muted line at the bottom left, on the pagination's line: what the list is or where it comes from. */
  note?: ReactNode;
  /** On a tablet or desktop a list that does not fit fills the window and scrolls inside (default true). */
  fill?: boolean;
  /** Smallest height in px of such a card (default 360): a short window scrolls the page instead. */
  minHeight?: number;
};

/** The space between the card and the bottom of the window (styles.css gives a page with such a card this padding). */
const PAGE_END = 24;
/** A list that runs over the window by one row at most is shown whole: an inner scroll for one row is not worth it. */
const ONE_ROW = 56;

/**
 * The height of the card when all its rows show, or null when they do not fit the window. The card stays in its fill
 * mode either way and only its height is held at the height of the rows, so the Table keeps its `scroll` and is never
 * rebuilt (with a lost focus and a jump) while the person types in the search. `tuck` is a small overrun that comes out
 * of the space under the card, so the page does not scroll for a few pixels.
 */
function useRowsHeight(ref: RefObject<HTMLElement | null>, on: boolean, minHeight: number) {
  const measure = useRef<() => void>(undefined);
  const [fit, setFit] = useState<{ height: number; tuck: number } | null>(null);
  useLayoutEffect(() => {
    const card = ref.current;
    if (!on || !card) return;
    const observer = new ResizeObserver(() => measure.current?.());
    let watched: Element | null = null;
    measure.current = () => {
      const body = card.querySelector<HTMLElement>('.ant-table-body');
      const table = body?.querySelector(':scope > table');
      // The rows area changes when the head above it does (a filter bar that wraps, a late font), the table when its
      // rows do. antd builds both anew when the table starts to scroll, so the new ones are watched.
      if (body && table && table !== watched) {
        watched = table;
        observer.observe(body);
        observer.observe(table);
      }
      const at = card.getBoundingClientRect();
      // The card, plus what its rows area hides (or minus what it leaves empty); a horizontal scrollbar counts as card.
      const area = body ? body.getBoundingClientRect().height - (body.offsetHeight - body.clientHeight) : 0;
      const height = Math.ceil(at.height + (table ? table.getBoundingClientRect().height - area : 0));
      const over = height - Math.floor(window.innerHeight - at.top - window.scrollY - PAGE_END);
      const fits = over <= ONE_ROW || height <= minHeight + ONE_ROW;
      const tuck = over > 0 && over <= PAGE_END ? over : 0;
      setFit((f) => (!fits ? null : f?.height === height && f.tuck === tuck ? f : { height, tuck }));
    };
    const onResize = () => measure.current?.();
    observer.observe(card);
    observer.observe(card.closest('.content-wrap') ?? document.body);
    window.addEventListener('resize', onResize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      measure.current = undefined;
    };
  }, [ref, on, minHeight]);
  // Also after every render, before the browser paints: other rows, another tab or an alert above the card.
  useLayoutEffect(() => measure.current?.());
  return on ? fit : null;
}

export default function TableCard({ children, toolbar, note, fill = true, minHeight = 360, className, style, tabProps, tabList, tabBarExtraContent, ...rest }: TableCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const screens = Grid.useBreakpoint();
  const on = fill && screens.md === true;
  const height = useFillHeight(ref, on, minHeight);

  const rows = useRowsHeight(ref, on, minHeight);

  const filled = on && height !== undefined;
  const whole = filled ? rows : null;
  const scroll: TableCardScroll = filled ? { x: 'max-content', y: height } : { x: 'max-content' };
  // The widest need the toolbar has reported (kept, so moving the toolbar between the two rows cannot flip-flop),
  // and the room beside the tabs.
  const [need, setNeed] = useState(0);
  const [room, setRoom] = useState(0);
  const report = useRef((width: number) => setNeed((n) => Math.max(n, Math.ceil(width)))).current;
  const hasTabs = !!tabList?.length;
  useLayoutEffect(() => {
    const card = ref.current;
    if (!card || !hasTabs) return;
    const measure = () => {
      const head = card.querySelector<HTMLElement>(':scope > .ant-card-head');
      const list = card.querySelector<HTMLElement>(':scope > .ant-card-head .ant-tabs-nav-list');
      if (!head || !list) return;
      const cs = getComputedStyle(head);
      setRoom(head.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - list.offsetWidth - 16);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    return () => observer.disconnect();
  }, [hasTabs]);
  // Tabs and the toolbar share one row from lg, when the tab bar has no other extra content and the toolbar's
  // filters fit there as dropdowns.
  const inTabs = !!toolbar && hasTabs && tabBarExtraContent === undefined && screens.lg === true && (need === 0 || room === 0 || room >= need);
  const bar = toolbar ? <ToolbarNeedContext value={report}>{toolbar}</ToolbarNeedContext> : null;
  return (
    <Card
      ref={ref}
      {...rest}
      tabList={tabList}
      tabBarExtraContent={inTabs ? <div className="table-card-toolbar is-in-tabs">{bar}</div> : tabBarExtraContent}
      // Card tabs at the control size of the page (UX22): antd's card tabs default to large.
      tabProps={{ size: 'middle', ...tabProps }}
      className={['table-card', filled ? 'is-fill' : '', whole ? 'is-whole' : '', inTabs ? 'has-tab-toolbar' : '', note ? 'has-note' : '', className].filter(Boolean).join(' ')}
      style={filled ? { ...style, height, ...(whole ? { minHeight: whole.height, maxHeight: whole.height, marginBottom: -whole.tuck } : {}) } : style}
    >
      {toolbar && !inTabs ? <div className="table-card-toolbar">{bar}</div> : null}
      {children(scroll)}
      {note ? <div className="table-card-note">{note}</div> : null}
    </Card>
  );
}
