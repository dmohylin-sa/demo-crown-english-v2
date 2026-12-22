import type { MouseEvent } from 'react';
import { DownOutlined } from '@ant-design/icons';

// The control that opens a table row's details (references/ux-layout.md UX24): a chevron that points down and turns
// up when the row is open. antd's default is a plus in a box, and a plus means "add". DesignProvider sets it for
// every table through ConfigProvider, so pages write nothing; a row that cannot be opened keeps the column's width.

type ExpandToggleProps<T> = {
  expanded: boolean;
  expandable: boolean;
  record: T;
  onExpand: (record: T, event: MouseEvent<HTMLElement>) => void;
};

export default function ExpandToggle<T>({ expanded, expandable, record, onExpand }: ExpandToggleProps<T>) {
  if (!expandable) return <span className="row-expand is-empty" aria-hidden="true" />;
  return (
    <button
      type="button"
      className={`row-expand${expanded ? ' is-open' : ''}`}
      aria-expanded={expanded}
      aria-label={expanded ? 'Hide details' : 'Show details'}
      onClick={(e) => {
        e.stopPropagation();
        onExpand(record, e);
      }}
    >
      <DownOutlined />
    </button>
  );
}
