import type { KeyboardEvent, ReactNode } from 'react';

// A list of items that are not table rows (references/ux-layout.md UX37): notices, past events, files, checklist
// lines, conversations. Every row is built the same: an icon chip at the top left (it stays on the first line when
// the text wraps), the title with one muted line under it, then a status and the row's controls at the right.
// `variant="cards"` sets each row on its own inset plate (past events in a side panel); `plain` separates the rows
// with a hairline. A row with `onClick` is a button for the whole row.
//
//   <ItemList items={visits.map((v) => ({
//     key: v.id, icon: <CalendarOutlined />, title: v.topic, meta: formatDate(v.start),
//     extra: <StatusTag status={v.status} map={STATUS} />,
//   }))} variant="cards" empty="No past visits yet" />

export type ItemTone = 'default' | 'primary' | 'success' | 'warning' | 'error';

export type ListItem = {
  key: string | number;
  /** The icon in the chip (16 px). Without one the row has no chip: give every row of a list one, or none. */
  icon?: ReactNode;
  /** A ready node in place of the icon chip: an avatar, a thumbnail. */
  lead?: ReactNode;
  /** The chip's colour by meaning: a done line is `success`, a missing one `warning`. */
  tone?: ItemTone;
  title: ReactNode;
  /** One muted line under the title: a date, a sender, a count. */
  meta?: ReactNode;
  /** The status at the right: a `StatusTag`, a time, a count badge. */
  extra?: ReactNode;
  /** The row's controls, after the status: default-size buttons (a link button navigates, a default button acts). */
  action?: ReactNode;
  onClick?: () => void;
  /** The row that is open beside the list (a conversation). */
  selected?: boolean;
};

type ItemListProps = {
  items: ListItem[];
  variant?: 'plain' | 'cards';
  /** What the list says when it is empty. */
  empty?: ReactNode;
  /** The list's name for screen readers. */
  label?: string;
  className?: string;
};

export default function ItemList({ items, variant = 'plain', empty, label, className }: ItemListProps) {
  if (!items.length) return empty ? <p className="item-list-empty">{empty}</p> : null;
  return (
    <ul className={['item-list', `is-${variant}`, className].filter(Boolean).join(' ')} aria-label={label}>
      {items.map((item) => {
        const { onClick } = item;
        const onKeyDown = onClick
          ? (e: KeyboardEvent<HTMLLIElement>) => {
              if (e.target !== e.currentTarget) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined;
        return (
          <li
            key={item.key}
            className={['item-row', onClick ? 'is-clickable' : '', item.selected ? 'is-selected' : ''].filter(Boolean).join(' ')}
            onClick={onClick}
            onKeyDown={onKeyDown}
            role={onClick ? 'button' : undefined}
            tabIndex={onClick ? 0 : undefined}
            aria-current={item.selected ? 'true' : undefined}
          >
            {item.lead ? (
              <span className="item-row-lead">{item.lead}</span>
            ) : item.icon ? (
              <span className={`item-row-icon tone-${item.tone ?? 'default'}`} aria-hidden="true">
                {item.icon}
              </span>
            ) : null}
            <span className="item-row-body">
              <span className="item-row-title">{item.title}</span>
              {item.meta ? <span className="item-row-meta">{item.meta}</span> : null}
            </span>
            {item.extra ? <span className="item-row-extra">{item.extra}</span> : null}
            {item.action ? (
              <span className="item-row-action" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                {item.action}
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
