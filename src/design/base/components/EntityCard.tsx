import type { ReactNode } from 'react';
import { Card, type CardProps } from 'antd';
import ClampText from './ClampText';

// A card for one standalone object in a grid of its kind (references/ux-layout.md UX14, UX20). Every card in the
// row has one skeleton: identity in the head, status in `extra`, the same fields in the body, every control in the
// footer. The footer is pinned to the bottom of the card, and cards in a row are as tall as the tallest one, so
// the footers line up across the row however long each body is. Crop the body with ClampText and ClampList rather
// than let one card grow. Clicks and keys on the footer controls do not reach a clickable card's own onClick.
// A card of a person or a product carries its picture (UX41): pass `cover` (a `Picture`), and the card reads top to
// bottom as picture, name and status, description, tags, footer.

type EntityCardProps = Omit<CardProps, 'actions'> & {
  /** The card's controls: the main action last, as a default button (UX6, UX20). Same controls in the same order on
   *  every card. One button stands at the right of the note; two buttons share the width, half each, under it. */
  footer?: ReactNode;
  /** A short note on the left of the footer: a date, a count, or why a control is missing ("No files yet"). */
  note?: ReactNode;
};

export default function EntityCard({ footer, note, children, className, title, extra, cover, ...rest }: EntityCardProps) {
  // With a picture, the name and the status come under it, not in a head above it.
  const below = !!cover && (title || extra);
  return (
    <Card {...rest} cover={cover} title={below ? undefined : title} extra={below ? undefined : extra} className={['entity-card', cover ? 'has-cover' : '', className].filter(Boolean).join(' ')}>
      {below ? (
        <div className="entity-card-head">
          <div className="entity-card-title">{title}</div>
          {extra ? <div className="entity-card-extra">{extra}</div> : null}
        </div>
      ) : null}
      <div className="entity-card-body">{children}</div>
      {footer || note ? (
        <div className="entity-card-footer">
          {note ? (
            <div className="entity-card-note">{typeof note === 'string' ? <ClampText>{note}</ClampText> : note}</div>
          ) : null}
          {footer ? (
            <div className="entity-card-actions" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
              {footer}
            </div>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
