import type { ReactNode } from 'react';

// A zone inside a card or a side panel (references/ux-layout.md UX36): one kind of content under one small title
// with an icon. Zones that follow each other are set apart by a divider and by space: the gap above a zone's title
// is larger than the gap under it, so a title belongs to what it names. Use it to split a record into parts (the
// facts, a comment, the status; who and what, then the amounts) instead of one long list.
//
//   <Card>
//     <Zone title="Report" icon={<FileTextOutlined />}><Descriptions ... /></Zone>
//     <Zone title="Reviewer's comment" icon={<MessageOutlined />}><p>...</p></Zone>
//   </Card>
//
// IconTitle is the same title for a Card head: <Card title={<IconTitle icon={<VideoCameraOutlined />}>Recording</IconTitle>}>

type ZoneProps = {
  title?: ReactNode;
  icon?: ReactNode;
  /** A control or a note at the right end of the title row (a link, a count). */
  extra?: ReactNode;
  children: ReactNode;
  className?: string;
};

export default function Zone({ title, icon, extra, children, className }: ZoneProps) {
  return (
    <section className={['zone', className].filter(Boolean).join(' ')}>
      {title || extra ? (
        <div className="zone-head">
          {title ? <IconTitle icon={icon} level={3}>{title}</IconTitle> : <span />}
          {extra ? <div className="zone-extra">{extra}</div> : null}
        </div>
      ) : null}
      <div className="zone-body">{children}</div>
    </section>
  );
}

/** A title with its icon on one line: a zone title, or the `title` of a Card. */
export function IconTitle({ icon, children, level }: { icon?: ReactNode; children: ReactNode; level?: 2 | 3 }) {
  const Tag = level === 2 ? 'h2' : level === 3 ? 'h3' : 'span';
  return (
    <Tag className="icon-title">
      {icon ? (
        <span className="icon-title-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="icon-title-text">{children}</span>
    </Tag>
  );
}
