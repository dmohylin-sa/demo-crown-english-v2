import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { Card, Typography } from 'antd';
import {
  CheckCircleFilled,
  ClockCircleFilled,
  CloseCircleFilled,
  ExclamationCircleFilled,
  MinusCircleFilled,
  StarFilled,
} from '@ant-design/icons';

// Status count (references/ux-layout.md UX23): a stat tile of the same family as MetricCard (one skeleton in the
// whole app: the label, the number big in the heading ink, one line under it, the icon chip on the right), whose
// background is a light tint of the status colour and whose icon chip carries that colour. The line under the number
// is the share of the whole as words ("3.4% of 1,234"). No bar: a thin line under a number read as decoration.
// Keep the row on the page, not inside a card.
//
// - tone names the status: success | error | warning | processing (tinted, with the status icon), default (a
//   genuinely neutral status such as Canceled or Draft: no tint, a grey icon), primary (a brand fact that is not a
//   status, such as Assigned to me: the brand tint), or a CSS colour. Leave it out for a count that is not a status at
//   all ("All orders"): no icon, no tint.
// - A count of 0 drops the tint and mutes the number: nothing in that status, nothing to look at.
// - total adds the share line; sub replaces it with your own words; hint goes in the tooltip.
// - onClick alone opens a page; onClick with active makes it a quick filter (a toggle).

export type StatusTone = 'processing' | 'success' | 'warning' | 'error' | 'default' | 'primary';

const TONE: Record<StatusTone, string> = {
  processing: 'var(--ant-color-info)',
  success: 'var(--ant-color-success)',
  warning: 'var(--ant-color-warning)',
  error: 'var(--ant-color-error)',
  default: 'var(--ant-color-text-quaternary)',
  primary: 'var(--ant-color-primary)',
};

const ICON: Record<StatusTone, ReactNode> = {
  processing: <ClockCircleFilled />,
  success: <CheckCircleFilled />,
  warning: <ExclamationCircleFilled />,
  error: <CloseCircleFilled />,
  default: <MinusCircleFilled />,
  primary: <StarFilled />,
};

type StatusCountProps = {
  label: ReactNode;
  /** The number shown: a number, or a formatted string ("1,234", "2,500+") with `count` for the share. */
  value: ReactNode;
  /** The status (tint and icon colour). Leave it out for a count that is not a status. */
  tone?: StatusTone | (string & {});
  /** The whole the count is part of (all orders, all cases): adds the share line "3.4% of 1,234". */
  total?: number;
  /** The number behind a formatted `value`, for the share and the zero rule. Defaults to `value` when it is a number. */
  count?: number;
  /** The line under the number in your words (replaces the share line). One line, cut with "..." (UX18). */
  sub?: ReactNode;
  /** The icon in the chip on the right; default: the tone's status icon. `false` for none. */
  icon?: ReactNode | false;
  /** Makes the tile a button: it opens a page, or with active it toggles a quick filter. */
  onClick?: () => void;
  /** Quick filter: the tile is the filter that is on. Leave it out for a tile that opens a page. */
  active?: boolean;
  /** Extra context, shown in the tooltip after the label and the share. */
  hint?: string;
};

const pct = (n: number) => `${Math.round(n * 1000) / 10}%`;

export default function StatusCount({ label, value, tone, total, count, sub, icon, onClick, active, hint }: StatusCountProps) {
  const color = tone ? (tone in TONE ? TONE[tone as StatusTone] : tone) : undefined;
  const part = count ?? (typeof value === 'number' ? value : undefined);
  const zero = part === 0;
  const share = total !== undefined && part !== undefined ? (total > 0 ? Math.min(Math.max(part / total, 0), 1) : 0) : undefined;
  const shareText = share !== undefined && total !== undefined ? `${pct(share)} of ${total.toLocaleString()}` : '';
  const name = typeof label === 'string' ? label : '';
  const tip = [name, shareText, hint].filter(Boolean).join(' - ') || undefined;
  const tinted = !!color && tone !== 'default' && !zero;
  const mark = icon === false || !tone ? null : (icon ?? (tone in ICON ? ICON[tone as StatusTone] : ICON.processing));
  const line = sub ?? shareText;
  const shown = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  const onKeyDown = onClick
    ? (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }
    : undefined;
  return (
    <Card
      hoverable={!!onClick}
      className={['metric-card', 'status-count', tinted ? 'is-tinted' : '', zero ? 'is-zero' : '', active ? 'is-active' : ''].filter(Boolean).join(' ')}
      style={color ? ({ '--status-color': color } as CSSProperties) : undefined}
      onClick={onClick}
      onKeyDown={onKeyDown}
      role={onClick ? 'button' : 'group'}
      tabIndex={onClick ? 0 : undefined}
      aria-pressed={onClick && active !== undefined ? active : undefined}
      aria-label={[name, shown, shareText].filter(Boolean).join(', ') || undefined}
    >
      {tinted ? <span className="status-count-tint" aria-hidden="true" /> : null}
      <div className="metric-row">
        <div style={{ minWidth: 0, flex: 1 }}>
          <Typography.Text className="metric-label status-count-label" ellipsis={{ tooltip: tip ?? label }}>
            {label}
          </Typography.Text>
          <div className="metric-value status-count-value">{value}</div>
          {line ? (
            <Typography.Text className="metric-sub status-count-sub" ellipsis={{ tooltip: line }}>
              {line}
            </Typography.Text>
          ) : null}
        </div>
        {mark ? (
          <span className="metric-chip status-count-icon" aria-hidden="true">
            {mark}
          </span>
        ) : null}
      </div>
    </Card>
  );
}
