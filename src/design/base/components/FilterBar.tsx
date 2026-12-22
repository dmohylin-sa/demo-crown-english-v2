import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Button, DatePicker, Grid, Input, Select, type GetProps } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import FieldLabel from './FieldLabel';
import FilterDrawer from './FilterDrawer';

// The filter bar of a list (references/ux-layout.md UX10, ux-behaviour.md B14): one pattern for every list.
//   search field (a search icon inside, no button: it filters as people type and at once on Enter)
//   then the filters, one control type per kind, each the same width and named inside the control ("Status  All")
//   then "Clear filters" with the count, only when something is on; list tools (refresh, export) at the right end.
// Everything applies at once. When the filters do not fit the row (a narrow window, a phone, or more than `inline`
// filters), they all move behind one "Filter · n" button into the FilterDrawer, as labelled fields; the search stays.
// Put it in TableCard's `toolbar`.
//
//   <FilterBar
//     search={{ value: q, onSearch: setQ, placeholder: 'Search orders' }}
//     filters={[
//       { kind: 'select', key: 'status', label: 'Status', hint: 'Open or closed.', value: status, onChange: setStatus,
//         options: [{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }] },
//       { kind: 'multi', key: 'tags', label: 'Tags', hint: 'Any of these tags.', value: tags, onChange: setTags, options },
//       { kind: 'dates', key: 'placed', label: 'Placed', hint: 'When the order was placed.', value: range, onChange: setRange },
//     ]}
//     onClear={clearAll}
//     extra={<Button icon={<ReloadOutlined />}>Refresh</Button>}
//   />

type RangeProps = GetProps<typeof DatePicker.RangePicker>;
export type FilterOption = { value: string; label: ReactNode };

type Common = {
  key: string;
  /** The filter's name: inside the control in the bar, the field label in the drawer. */
  label: string;
  /** One line under the label in the drawer (UX21). */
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
        /** The empty choice (default "All"). */
        allLabel?: string;
      }
    | {
        /** Any of several values (tags, owners). */
        kind: 'multi';
        options: FilterOption[];
        value: string[];
        onChange: (value: string[]) => void;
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

const widthOf = (f: FilterDef) =>
  f.kind === 'dates' ? (f.showTime ? FILTER_WIDTH.datesTime : FILTER_WIDTH.dates) : f.kind === 'custom' ? (f.width ?? FILTER_WIDTH.custom) : FILTER_WIDTH[f.kind];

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
  /** Most filters shown in the row (default 3); with more, they all go in the drawer. */
  inline?: number;
};

export default function FilterBar({ search, filters, onClear, extra, inline = 3 }: FilterBarProps) {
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
  const needed =
    (search ? FILTER_WIDTH.searchMin + GAP : 0) +
    filters.reduce((sum, f) => sum + widthOf(f) + GAP, 0) +
    CLEAR_W +
    (extraWidth ? extraWidth + GAP : 0);
  const inRow = !phone && filters.length <= inline && rowWidth > 0 && rowWidth >= needed;

  const clear =
    active > 0 || searching ? (
      <Button type="link" className="filter-bar-clear" onClick={onClear}>
        {active > 0 ? `Clear filters (${active})` : 'Clear search'}
      </Button>
    ) : null;

  return (
    <div className={`filter-bar${inRow ? ' is-inline' : ' is-folded'}`} ref={rowRef}>
      {search ? <SearchField {...search} /> : null}
      {inRow
        ? filters.map((f) => <span key={f.key} className="filter-bar-item">{renderFilter(f, false)}</span>)
        : filters.length
          ? (
            <FilterDrawer activeCount={active} onReset={onClear}>
              {filters.map((f) => (
                <div key={f.key}>
                  <FieldLabel hint={f.hint}>{f.label}</FieldLabel>
                  {renderFilter(f, true)}
                </div>
              ))}
            </FilterDrawer>
          )
          : null}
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
  const width = inDrawer ? '100%' : widthOf(f);
  // In the bar the name sits inside the control (antd `prefix`); in the drawer the field label above it carries it.
  const prefix = inDrawer ? undefined : <span className="filter-bar-name">{f.label}</span>;
  switch (f.kind) {
    case 'select':
      return (
        <Select
          aria-label={f.label}
          prefix={prefix}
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
          aria-label={f.label}
          prefix={prefix}
          allowClear
          maxCount={f.max}
          maxTagCount="responsive"
          popupMatchSelectWidth={false}
          placeholder="Any"
          value={f.value}
          onChange={(v: string[]) => f.onChange(v)}
          options={f.options}
          style={{ width }}
        />
      );
    case 'dates':
      return (
        <DatePicker.RangePicker
          aria-label={f.label}
          prefix={prefix}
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
