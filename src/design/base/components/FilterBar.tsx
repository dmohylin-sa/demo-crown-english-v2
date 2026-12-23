import { use, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Button, DatePicker, Grid, Input, Popover, Select, Tooltip, type GetProps } from 'antd';
import { CloseCircleOutlined, FilterOutlined, SearchOutlined } from '@ant-design/icons';
import FieldLabel from './FieldLabel';
import FilterDrawer from './FilterDrawer';
import { ToolbarNeedContext } from './TableCard';

// The filter bar of a list (references/ux-layout.md UX10, ux-behaviour.md B14): one pattern for every list.
//   search field (a search icon inside, no button: it filters as people type and at once on Enter)
//   then the filters, one control type per kind, each the same width. An empty select reads as one phrase
//   ("All statuses", its `allLabel`); without a phrase its name stands inside it ("Status  All"). A date range has two
//   placeholders of its own, so its name stands before it.
//   then "Clear filters" with the count, only when something is on; list tools (refresh, export) at the right end.
// Everything applies at once. The filters are dropdowns above the list, never a side panel on a desktop: the search
// gives way first (down to 160 px), then the filters that still do not fit (or come after the `inline` limit) wait
// behind one "More filters · n" button that opens a small panel under it, as labelled fields. Only a phone folds
// them all behind "Filter · n", in a full-width sheet; the search stays in the row.
// Put it in TableCard's `toolbar`.
//
//   <FilterBar
//     search={{ value: q, onSearch: setQ, placeholder: 'Search orders' }}
//     filters={[
//       { kind: 'select', key: 'status', label: 'Status', allLabel: 'All statuses', hint: 'Open or closed.', value: status,
//         onChange: setStatus, options: [{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }] },
//       { kind: 'multi', key: 'tags', label: 'Tags', allLabel: 'Any tag', hint: 'Any of these tags.', value: tags,
//         onChange: setTags, options },
//       { kind: 'dates', key: 'placed', label: 'Placed', hint: 'When the order was placed.', value: range, onChange: setRange },
//     ]}
//     onClear={clearAll}
//     extra={<Button icon={<ReloadOutlined />}>Refresh</Button>}
//   />

type RangeProps = GetProps<typeof DatePicker.RangePicker>;
export type FilterOption = { value: string; label: ReactNode };

type Common = {
  key: string;
  /** The filter's name: what a screen reader says, the field label in the panel or the sheet, and in the bar the name
   *  before a date range or inside a select without a phrase (`allLabel`). */
  label: string;
  /** One line under the label when the filter sits in the "More filters" panel or the phone sheet (UX21). */
  hint: string;
};

export type FilterDef = Common &
  (
    | {
        /** One value from a short list (status, type, a yes / no filter as "Any" / "Only runnable"). */
        kind: 'select';
        options: FilterOption[];
        value?: string;
        onChange: (value: string | undefined) => void;
        /** The empty choice as a phrase that names the filter ("All statuses", "Any storage"); a chosen value then
         *  stands alone ("Paid"). Leave it out when a value does not say what it is ("7 days", "Yes"): the name stays
         *  inside the control. One word ("Any") names nothing, so the name stays then too. */
        allLabel?: string;
      }
    | {
        /** Any of several values (tags, owners). */
        kind: 'multi';
        options: FilterOption[];
        value: string[];
        onChange: (value: string[]) => void;
        /** The empty choice as a phrase ("Any owner"), as in a select. */
        allLabel?: string;
        /** How many may be picked. */
        max?: number;
      }
    | {
        /** A date or time range, with presets ("Last 24 hours"). */
        kind: 'dates';
        value: RangeProps['value'];
        onChange: (value: RangeProps['value']) => void;
        presets?: RangeProps['presets'];
        showTime?: boolean;
      }
    | {
        /** A control the kinds above do not cover (a remote search select). Render it at the width you are given. */
        kind: 'custom';
        active: boolean;
        render: (ctx: { inDrawer: boolean; width: number | '100%' }) => ReactNode;
        width?: number;
      }
  );

/** One width per kind, so every list's bar lines up the same way. The search gives way first (down to 160 px). */
export const FILTER_WIDTH = { search: 220, searchMin: 160, select: 168, multi: 208, dates: 248, datesTime: 320, custom: 208 } as const;
const GAP = 8;
const CLEAR_W = 112;
/** "Clear filters" as an icon button: the room the row always keeps for it, so no filter moves when it appears. */
const CLEAR_ICON_W = 44;
const MORE_W = 148;

const controlWidth = (f: FilterDef) =>
  f.kind === 'dates' ? (f.showTime ? FILTER_WIDTH.datesTime : FILTER_WIDTH.dates) : f.kind === 'custom' ? (f.width ?? FILTER_WIDTH.custom) : FILTER_WIDTH[f.kind];
/** The room a filter takes in the row: a date range also counts its name (at most 9 px a letter) and the space round it. */
const widthOf = (f: FilterDef) => controlWidth(f) + (f.kind === 'dates' ? f.label.length * 9 + 16 : 0);

export const isFilterActive = (f: FilterDef) =>
  f.kind === 'select'
    ? f.value !== undefined && f.value !== ''
    : f.kind === 'multi'
      ? f.value.length > 0
      : f.kind === 'dates'
        ? !!(f.value && (f.value[0] || f.value[1]))
        : f.active;

type SearchProps = {
  value: string;
  /** Called 300 ms after the last key, and at once on Enter or clear. Build the next address from the latest one. */
  onSearch: (text: string) => void;
  placeholder: string;
  maxLength?: number;
};

type FilterBarProps = {
  search?: SearchProps;
  filters: FilterDef[];
  /** Clears every filter and the search. */
  onClear: () => void;
  /** List tools at the right end of the row (Refresh, Auto-refresh, Export): default-size buttons. */
  extra?: ReactNode;
  /** Most filters shown in the row (default 4); the rest wait behind "More filters". Order them by use. */
  inline?: number;
};

export default function FilterBar({ search, filters, onClear, extra, inline = 4 }: FilterBarProps) {
  const phone = Grid.useBreakpoint().md === false;
  const rowRef = useRef<HTMLDivElement>(null);
  const extraRef = useRef<HTMLDivElement>(null);
  const [rowWidth, setRowWidth] = useState(0);
  const [extraWidth, setExtraWidth] = useState(0);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const measure = () => {
      setRowWidth(row.clientWidth);
      setExtraWidth(extraRef.current?.offsetWidth ?? 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    if (extraRef.current) observer.observe(extraRef.current);
    return () => observer.disconnect();
  }, []);

  const active = filters.filter(isFilterActive).length;
  const searching = !!search?.value;
  // How many filters fit the row, in their order: the search at its smallest, "Clear filters" (at least as an
  // icon), the list tools and, while any filter is left over, the "More filters" button all keep their room.
  const fixed = (search ? FILTER_WIDTH.searchMin + GAP : 0) + CLEAR_ICON_W + (extraWidth ? extraWidth + GAP : 0);
  let shown = Math.min(inline, filters.length);
  let used = fixed;
  if (rowWidth > 0) {
    shown = 0;
    for (const f of filters) {
      if (shown >= inline) break;
      const rest = filters.length - shown - 1;
      const next = used + widthOf(f) + GAP;
      if (next + (rest > 0 ? MORE_W + GAP : 0) > rowWidth) break;
      used = next;
      shown += 1;
    }
  }
  // In a TableCard with tabs: tell the card how wide the row is with its filters shown, so it gives the toolbar a
  // row of its own instead of hiding the dropdowns when they do not fit beside the tabs.
  const reportNeed = use(ToolbarNeedContext);
  const wanted = filters.slice(0, inline);
  const fullNeed =
    (search ? FILTER_WIDTH.search + GAP : 0) + wanted.reduce((sum, f) => sum + widthOf(f) + GAP, 0) + (filters.length > inline ? MORE_W + GAP : 0) + CLEAR_ICON_W + (extraWidth ? extraWidth + GAP : 0);
  useEffect(() => {
    reportNeed?.(fullNeed);
  }, [reportNeed, fullNeed]);
  const inRow = phone ? [] : filters.slice(0, shown);
  const folded = phone ? filters : filters.slice(shown);
  const foldedActive = folded.filter(isFilterActive).length;

  // "Clear filters (n)" in words while the row has room for them, as an icon with the same words on hover when
  // the row is full: the filters keep their places either way.
  const clearText = active > 0 ? `Clear filters (${active})` : 'Clear search';
  const clearWide = rowWidth === 0 || phone || used + (folded.length ? MORE_W + GAP : 0) - CLEAR_ICON_W + CLEAR_W <= rowWidth;
  const clear =
    active > 0 || searching ? (
      clearWide ? (
        <Button type="link" className="filter-bar-clear" onClick={onClear}>
          {clearText}
        </Button>
      ) : (
        <Tooltip title={clearText}>
          <Button type="text" shape="circle" className="filter-bar-clear is-icon" icon={<CloseCircleOutlined />} aria-label={clearText} onClick={onClear} />
        </Tooltip>
      )
    ) : null;

  const fields = folded.map((f) => (
    <div key={f.key}>
      <FieldLabel hint={f.hint}>{f.label}</FieldLabel>
      {renderFilter(f, true)}
    </div>
  ));

  return (
    <div className={`filter-bar${folded.length ? ' is-folded' : ' is-inline'}`} ref={rowRef}>
      {search ? <SearchField {...search} /> : null}
      {inRow.map((f) => <span key={f.key} className="filter-bar-item">{renderFilter(f, false)}</span>)}
      {folded.length ? (
        phone ? (
          <FilterDrawer activeCount={active} onReset={onClear}>{fields}</FilterDrawer>
        ) : (
          <Popover trigger="click" placement="bottomRight" arrow={false} content={<div className="filter-bar-panel">{fields}</div>}>
            <Button icon={<FilterOutlined />} className="filter-bar-more" aria-haspopup="dialog">
              {foldedActive > 0 ? `More filters · ${foldedActive}` : 'More filters'}
            </Button>
          </Popover>
        )
      ) : null}
      {clear}
      {extra ? (
        <div className="filter-bar-extra" ref={extraRef}>
          {extra}
        </div>
      ) : null}
    </div>
  );
}

function renderFilter(f: FilterDef, inDrawer: boolean): ReactNode {
  const width = inDrawer ? '100%' : controlWidth(f);
  // In the panel or the sheet the field label above the control carries the name.
  const name = inDrawer ? undefined : <span className="filter-bar-name">{f.label}</span>;
  // A phrase of two words or more names the filter by itself; "All" or "Any" does not.
  const phrase = 'allLabel' in f && /\S\s+\S/.test(f.allLabel ?? '');
  // The spoken name holds the words on the screen, so voice control finds the filter by what people read.
  const spoken = phrase && 'allLabel' in f && !isFilterActive(f) ? `${f.label}: ${f.allLabel}` : f.label;
  switch (f.kind) {
    case 'select':
      return (
        <Select
          aria-label={spoken}
          prefix={phrase ? undefined : name}
          allowClear
          virtual={false}
          popupMatchSelectWidth={false}
          placeholder={f.allLabel ?? 'All'}
          value={f.value}
          onChange={(v?: string) => f.onChange(v ?? undefined)}
          options={f.options}
          style={{ width }}
        />
      );
    case 'multi':
      return (
        <Select
          mode="multiple"
          aria-label={spoken}
          prefix={phrase ? undefined : name}
          allowClear
          maxCount={f.max}
          maxTagCount="responsive"
          popupMatchSelectWidth={false}
          placeholder={f.allLabel ?? 'Any'}
          value={f.value}
          onChange={(v: string[]) => f.onChange(v)}
          options={f.options}
          style={{ width }}
        />
      );
    case 'dates': {
      const picker = (
        <DatePicker.RangePicker
          aria-label={f.label}
          allowEmpty={[true, true]}
          placeholder={['Start', 'End']}
          showTime={f.showTime ? { format: 'HH:mm' } : undefined}
          format={f.showTime ? 'YYYY-MM-DD HH:mm' : 'YYYY-MM-DD'}
          presets={f.presets}
          value={f.value}
          onChange={(v) => f.onChange(v)}
          style={{ width }}
        />
      );
      return inDrawer ? picker : <span className="filter-bar-dates">{name}{picker}</span>;
    }
    default:
      return f.render({ inDrawer, width });
  }
}

/** The list search: a search icon inside, no button; filters 300 ms after the last key, at once on Enter or clear. */
export function SearchField({ value, onSearch, placeholder, maxLength }: SearchProps) {
  const [text, setText] = useState(value);
  const [shown, setShown] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Follow the value when it changes elsewhere ("Clear filters", Back).
  if (value !== shown) {
    setShown(value);
    setText(value);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  const apply = (next: string) => {
    clearTimeout(timer.current);
    if (next.trim() !== value) onSearch(next.trim());
  };
  return (
    <Input
      className="filter-bar-search"
      aria-label={placeholder}
      placeholder={placeholder}
      prefix={<SearchOutlined aria-hidden="true" />}
      allowClear
      maxLength={maxLength}
      value={text}
      onChange={(e) => {
        const next = e.target.value;
        setText(next);
        clearTimeout(timer.current);
        if (!next) apply('');
        else timer.current = setTimeout(() => apply(next), 300);
      }}
      onPressEnter={() => apply(text)}
      style={{ flex: `0 1 ${FILTER_WIDTH.search}px`, minWidth: FILTER_WIDTH.searchMin }}
    />
  );
}
