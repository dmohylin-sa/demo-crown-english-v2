import type { CSSProperties, ReactNode } from 'react';

// Facts of a record as label and value pairs (references/ux-layout.md UX43). The value starts right after its
// label: the label column is as wide as the longest label needs, 200 px at most, never half of a wide card, and a
// pair is never stretched to the two ends of a row. One list is one column; a long record is several short lists in
// zones or cards (`Zone`, UX36), not one list in two or three columns.
//   layout="beside" (default)  label left, value right after it: details of a record, prices, rates
//   layout="above"             label over its value, the pairs side by side: 2-4 short facts in a head or a summary
// `size="large"` sets the values one step larger (the facts people came for). A missing value shows "-".
//
//   <Zone title="Customer" icon={<UserOutlined />}>
//     <FactList items={[{ label: 'Name', value: c.name }, { label: 'Email', value: <a href={`mailto:${c.email}`}>{c.email}</a> }]} />
//   </Zone>
//   <FactList layout="above" columns={3} items={[{ label: 'Order', value: 'ORD-2041' }, { label: 'Placed', value: '21 December' }, ...]} />

export type Fact = {
  key?: string | number;
  label: ReactNode;
  value?: ReactNode;
  /** One muted line under the value: a unit, a source, a date. */
  note?: ReactNode;
};

type FactListProps = {
  items: Fact[];
  layout?: 'beside' | 'above';
  /** `above` only: pairs per row on a desktop (default: all in one row, 4 at most); two per row on a phone. */
  columns?: 1 | 2 | 3 | 4;
  /** `beside` only: the widest the label column may get, in px (default 200). */
  labelWidth?: number;
  size?: 'default' | 'large';
  className?: string;
};

export default function FactList({ items, layout = 'beside', columns, labelWidth = 200, size = 'default', className }: FactListProps) {
  const cols = columns ?? Math.min(Math.max(items.length, 1), 4);
  const vars: Record<string, string | number> = layout === 'beside' ? { '--fact-label-w': `${labelWidth}px` } : { '--fact-cols': cols };
  const style = vars as CSSProperties;
  return (
    <dl className={['fact-list', `is-${layout}`, size === 'large' ? 'is-large' : '', className].filter(Boolean).join(' ')} style={style}>
      {items.map((f, i) => (
        <div className="fact" key={f.key ?? i}>
          <dt className="fact-label">{f.label}</dt>
          <dd className="fact-value">
            {f.value === undefined || f.value === null || f.value === '' ? '-' : f.value}
            {f.note ? <span className="fact-note">{f.note}</span> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
