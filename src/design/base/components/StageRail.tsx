import { CheckOutlined, CloseOutlined } from '@ant-design/icons';

// Horizontal stage rail - an alternative to AntD <Steps> when a process has many
// stages: full labels without truncation and a coloured progress track (the .rail*
// rules in styles.css, which read the theme's primary and error colours).

export type Stage = { key: string; label: string };

type StageRailProps = {
  stages: Stage[];
  /** Index of the active stage, 0-based. */
  current?: number;
  /** Render the current stage in the error / declined state. */
  error?: boolean;
  /** Accessible name for the list, e.g. "Application progress". */
  label?: string;
};

export default function StageRail({ stages, current = 0, error = false, label = 'Progress' }: StageRailProps) {
  return (
    <ol className="rail" aria-label={label}>
      {stages.map((stage, i) => {
        const isDone = i < current;
        const isCurrent = i === current;
        const dotClass = isCurrent ? (error ? 'error' : 'current') : isDone ? 'done' : '';
        return (
          <li
            key={stage.key}
            className={`rail-step${i <= current ? ' on' : ''}`}
            aria-current={isCurrent ? 'step' : undefined}
          >
            <span className={`rail-dot ${dotClass}`}>
              {isDone ? <CheckOutlined /> : isCurrent && error ? <CloseOutlined /> : i + 1}
            </span>
            <span className={`rail-label${isCurrent ? ' active' : ''}`}>{stage.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

// A compact progress through a few stages, for a table cell or a card line (references/ux-layout.md UX24): one thin
// segment per stage, the bar as wide as its column, the stage's name under it. Use it where a row is at stage 2 of 5;
// a percent of something measured is still an antd `Progress`.
//
//   <StageBar total={5} current={2} label="With technician" />

type StageBarProps = {
  /** How many stages the process has (3-7). */
  total: number;
  /** How many stages are reached, 0 to `total`. */
  current: number;
  /** The name of the stage the item is at, shown under the bar and read by screen readers. */
  label?: string;
  /** Colour of the reached segments by meaning (default: the brand). */
  tone?: 'primary' | 'success' | 'warning' | 'error';
};

export function StageBar({ total, current, label, tone = 'primary' }: StageBarProps) {
  const done = Math.max(0, Math.min(total, current));
  return (
    <span className={`stage-bar-wrap tone-${tone}`}>
      <span className="stage-bar" role="img" aria-label={`Stage ${done} of ${total}${label ? `: ${label}` : ''}`}>
        {Array.from({ length: total }, (_, i) => (
          <i key={i} className={i < done ? 'is-on' : undefined} />
        ))}
      </span>
      {label ? <span className="stage-bar-label" aria-hidden="true">{label}</span> : null}
    </span>
  );
}
