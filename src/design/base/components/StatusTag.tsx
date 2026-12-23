import type { ReactNode } from 'react';
import { Tag, Tooltip, type TagProps } from 'antd';

// Generic status pill. Pass a map of status -> { label, color, variant?, icon? }.
// color: a semantic keyword ('success' | 'processing' | 'warning' | 'error' | 'default'),
// a preset ('blue', 'green', ...) or a hex. variant (antd 6): 'filled' (default look),
// 'outlined' or 'solid'. The pill shape comes from theme.ts (Tag.borderRadiusSM).
// A neutral status (Draft, Cancelled) takes 'default', a fuller grey that holds its place beside the coloured ones. No
// color at all is a label that only describes (Optional) and is paler, like a plain <Tag> (UX33).
// A tag that makes a claim (Verified, Approved, Secure) explains it: `hint` in the map, or on the tag, is the tooltip
// that says what was checked and by whom (ux-behaviour.md B7).
//
// Example:
//   const STATUS = {
//     in_progress: { label: 'In progress',   color: 'processing' },
//     awaiting:    { label: 'Awaiting info', color: 'warning' },
//     approved:    { label: 'Approved',      color: 'success' },
//     declined:    { label: 'Declined',      color: 'error', variant: 'solid' },
//   } satisfies StatusMap;

export type StatusDef = {
  label: ReactNode;
  color?: TagProps['color'];
  variant?: TagProps['variant'];
  icon?: ReactNode;
  /** What the status means, as a tooltip: "We checked the ID and the licence of this adviser." */
  hint?: ReactNode;
};

export type StatusMap = Record<string, StatusDef>;

type StatusTagProps = {
  status: string;
  map: StatusMap;
  /** A tooltip for this one tag (overrides the map's). */
  hint?: ReactNode;
};

export default function StatusTag({ status, map, hint }: StatusTagProps) {
  const s: StatusDef = map[status] ?? { label: status, color: 'default' };
  const tip = hint ?? s.hint;
  const tag = (
    <Tag color={s.color} variant={s.variant} icon={s.icon} tabIndex={tip ? 0 : undefined} className={tip ? 'has-hint' : undefined}>
      {s.label}
    </Tag>
  );
  return tip ? <Tooltip title={tip}>{tag}</Tooltip> : tag;
}
