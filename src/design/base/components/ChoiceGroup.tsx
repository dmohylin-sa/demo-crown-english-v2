import type { KeyboardEvent, ReactNode } from 'react';
import { CheckOutlined } from '@ant-design/icons';

// Option cards (references/ux-layout.md UX38): one choice out of a few, each option a card with a title, a line of
// context and its facts (a plan, a package, a method). The card that is chosen shows it three ways at once: a 2 px
// accent ring, a soft accent fill and a filled check mark; the others show an empty mark, so the row reads as a
// choice before anything is picked. Hover is a quieter step than the choice. It is a radio group: arrow keys move
// the choice, Space and Enter choose.
//
//   <ChoiceGroup label="Plan" value={plan} onChange={setPlan} columns={3} options={PLANS.map((p) => ({
//     value: p.id, title: p.label, description: `${p.share} of teams choose this`,
//     badge: p.popular ? <Tag color="processing">Most popular</Tag> : undefined,
//   }))} />

export type ChoiceOption<T extends string | number> = {
  value: T;
  title: ReactNode;
  /** One muted line under the title. */
  description?: ReactNode;
  /** A tag beside the title: "Most popular" (ux-behaviour.md B13). */
  badge?: ReactNode;
  /** The option's facts under the description: a price, what is included. */
  content?: ReactNode;
  disabled?: boolean;
};

type ChoiceGroupProps<T extends string | number> = {
  /** The question the options answer, for screen readers. */
  label: string;
  options: ChoiceOption<T>[];
  value?: T;
  onChange: (value: T) => void;
  /** Options per row on a desktop (default: all in one row, 4 at most); they stack on a phone. */
  columns?: 1 | 2 | 3 | 4;
  className?: string;
};

export default function ChoiceGroup<T extends string | number>({ label, options, value, onChange, columns, className }: ChoiceGroupProps<T>) {
  const cols = columns ?? Math.min(Math.max(options.length, 1), 4);
  const enabled = options.filter((o) => !o.disabled);
  const focusable = value !== undefined && enabled.some((o) => o.value === value) ? value : enabled[0]?.value;
  const move = (e: KeyboardEvent<HTMLDivElement>, option: ChoiceOption<T>) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      onChange(option.value);
      return;
    }
    if (!step || !enabled.length) return;
    e.preventDefault();
    const next = enabled[(enabled.indexOf(option) + step + enabled.length) % enabled.length];
    onChange(next.value);
    const group = e.currentTarget.parentElement;
    requestAnimationFrame(() => group?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
  };
  return (
    <div className={['choice-group', className].filter(Boolean).join(' ')} role="radiogroup" aria-label={label} style={{ ['--choice-cols' as string]: cols }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <div
            key={String(o.value)}
            className={['choice-card', on ? 'is-selected' : '', o.disabled ? 'is-disabled' : ''].filter(Boolean).join(' ')}
            role="radio"
            aria-checked={on}
            aria-disabled={o.disabled || undefined}
            tabIndex={o.disabled ? -1 : o.value === focusable ? 0 : -1}
            onClick={o.disabled ? undefined : () => onChange(o.value)}
            onKeyDown={o.disabled ? undefined : (e) => move(e, o)}
          >
            <span className="choice-card-mark" aria-hidden="true">
              {on ? <CheckOutlined /> : null}
            </span>
            <span className="choice-card-head">
              <span className="choice-card-title">{o.title}</span>
              {o.badge ? <span className="choice-card-badge">{o.badge}</span> : null}
            </span>
            {o.description ? <span className="choice-card-desc">{o.description}</span> : null}
            {o.content ? <div className="choice-card-content">{o.content}</div> : null}
          </div>
        );
      })}
    </div>
  );
}
