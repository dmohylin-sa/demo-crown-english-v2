import type { KeyboardEvent, ReactNode } from 'react';

// A list of items that are not table rows (references/ux-layout.md UX37): notices, past events, files, checklist
// lines, conversations. Every row is built the same: an icon chip at the left, the title with one muted line
// under it, then a status and the row's controls at the right, all on one middle line. Where nothing stands at the
// right, the chip stays on the first line when the text wraps. Cards in a grid keep their buttons level.
// `variant="cards"` sets each row on its own plate with an edge, so the items never blend into each other or into
// the surface: use it for items people act on (what needs attention, alerts, files, the oldest in a queue) and in a
// side panel. `plain` separates the rows with a hairline: a passive list inside a card of its own (a history).
// A row with `onClick` is a button for the whole row.
// `columns` lays the cards out as a grid of small cards (check results three in a row, files).
// `ordered` numbers the rows 1, 2, 3 in the chip: what happens next, in order. Icons name kinds, numbers name order.
// `chip="solid"` fills the icon box with the tone's colour: the items of an attention list.
//
//   <ItemList items={visits.map((v) => ({
//     key: v.id, icon: <CalendarOutlined />, title: v.topic, meta: formatDate(v.start),
//     extra: <StatusTag status={v.status} map={STATUS} />,
//   }))} variant="cards" empty="No past visits yet" />
//   <ItemList variant="cards" columns={3} items={checks /* tone: 'success' | 'warning', extra: the status tag */} />
//   <ItemList ordered items={[{ key: 'a', title: 'We check the request', meta: 'Within one working day' }, ...]} />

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
  /** Cards per row on a desktop (cards only; default 1). They stack on a phone, two per row on a tablet. */
  columns?: 1 | 2 | 3 | 4;
  /** Number the rows in their chips (1, 2, 3): steps that follow each other. A row's own `icon` is then ignored. */
  ordered?: boolean;
  /** `solid` fills the icon box with the tone's colour (an attention list); `soft` (default) is a tint. */
  chip?: 'soft' | 'solid';
  /** What the list says when it is empty. */
  empty?: ReactNode;
  /** The list's name for screen readers. */
  label?: string;
  className?: string;
};

export default function ItemList({ items, variant = 'plain', columns, ordered, chip = 'soft', empty, label, className }: ItemListProps) {
  if (!items.length) return empty ? <p className="item-list-empty">{empty}</p> : null;
  const List = ordered ? 'ol' : 'ul';
  const grid = variant === 'cards' && columns && columns > 1;
  const cls = ['item-list', `is-${variant}`, grid ? 'is-grid' : '', chip === 'solid' ? 'chip-solid' : '', className].filter(Boolean).join(' ');
  return (
    <List className={cls} aria-label={label} style={grid ? { ['--item-cols' as string]: columns } : undefined}>
      {items.map((item, index) => {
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
            {ordered ? (
              <span className={`item-row-icon is-number tone-${item.tone ?? 'default'}`} aria-hidden="true">
                {index + 1}
              </span>
            ) : item.lead ? (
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
    </List>
  );
}
