import type { KeyboardEvent, ReactNode } from 'react';
import { CheckOutlined } from '@ant-design/icons';

// Option cards (references/ux-layout.md UX38): one choice out of a few, each option a card with a title, a line of
// context and its facts (a plan, a package, a method). The card that is chosen shows it three ways at once: a 2 px
// accent ring, a soft accent fill and a filled check mark; the others show an empty mark, so the row reads as a
// choice before anything is picked. Hover is a quieter step than the choice. It is a radio group: arrow keys move
// the choice, Space and Enter choose.
// `multiple` makes it a set of check boxes (several of a few known things: the accessories in the box): the mark is
// a square, Space and Enter toggle. An option may carry an `icon`; `size="small"` is a compact box with the icon and
// the title on one line, for short options without facts. Never a column of bare antd check boxes for such a set.
//
//   <ChoiceGroup label="Plan" value={plan} onChange={setPlan} columns={3} options={PLANS.map((p) => ({
//     value: p.id, title: p.label, description: `${p.share} of teams choose this`,
//     badge: p.popular ? <Tag color="processing">Most popular</Tag> : undefined,
//   }))} />
//   <ChoiceGroup multiple size="small" label="Accessories in the box" value={got} onChange={setGot} columns={4}
//     options={[{ value: 'psu', title: 'Power supply', icon: <ThunderboltOutlined /> }, ...]} />

export type ChoiceOption<T extends string | number> = {
  value: T;
  title: ReactNode;
  /** An icon that names the option, in a box before the title. Give every option of a group one, or none. */
  icon?: ReactNode;
  /** One muted line under the title. */
  description?: ReactNode;
  /** A tag beside the title: "Most popular" (ux-behaviour.md B13). */
  badge?: ReactNode;
  /** The option's facts under the description: a price, what is included. */
  content?: ReactNode;
  disabled?: boolean;
};

type Common<T extends string | number> = {
  /** The question the options answer, for screen readers. */
  label: string;
  options: ChoiceOption<T>[];
  /** Options per row on a desktop (default: all in one row, 4 at most); they stack on a phone. */
  columns?: 1 | 2 | 3 | 4;
  /** `small`: a compact box, icon and title on one line (short options without facts). */
  size?: 'default' | 'small';
  className?: string;
};

type ChoiceGroupProps<T extends string | number> = Common<T> &
  (
    | { multiple?: false; value?: T; onChange: (value: T) => void }
    | { /** Several options may be on at once. */ multiple: true; value: T[]; onChange: (value: T[]) => void }
  );

export default function ChoiceGroup<T extends string | number>(props: ChoiceGroupProps<T>) {
  const { label, options, columns, size = 'default', className } = props;
  const cols = columns ?? Math.min(Math.max(options.length, 1), 4);
  const enabled = options.filter((o) => !o.disabled);
  const isOn = (v: T) => (props.multiple ? props.value.includes(v) : props.value === v);
  const choose = (v: T) => {
    if (props.multiple) props.onChange(props.value.includes(v) ? props.value.filter((x) => x !== v) : [...props.value, v]);
    else props.onChange(v);
  };
  const single = props.multiple ? undefined : props.value;
  const focusable = single !== undefined && enabled.some((o) => o.value === single) ? single : enabled[0]?.value;
  const move = (e: KeyboardEvent<HTMLDivElement>, option: ChoiceOption<T>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      choose(option.value);
      return;
    }
    // Arrow keys move the choice of a radio group; check boxes are reached with Tab.
    if (props.multiple) return;
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step || !enabled.length) return;
    e.preventDefault();
    const next = enabled[(enabled.indexOf(option) + step + enabled.length) % enabled.length];
    props.onChange(next.value);
    const group = e.currentTarget.parentElement;
    requestAnimationFrame(() => group?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
  };
  const cls = ['choice-group', props.multiple ? 'is-multiple' : '', size === 'small' ? 'is-small' : '', className].filter(Boolean).join(' ');
  return (
    <div className={cls} role={props.multiple ? 'group' : 'radiogroup'} aria-label={label} style={{ ['--choice-cols' as string]: cols }}>
      {options.map((o) => {
        const on = isOn(o.value);
        return (
          <div
            key={String(o.value)}
            className={['choice-card', on ? 'is-selected' : '', o.disabled ? 'is-disabled' : ''].filter(Boolean).join(' ')}
            role={props.multiple ? 'checkbox' : 'radio'}
            aria-checked={on}
            aria-disabled={o.disabled || undefined}
            tabIndex={o.disabled ? -1 : props.multiple || o.value === focusable ? 0 : -1}
            onClick={o.disabled ? undefined : () => choose(o.value)}
            onKeyDown={o.disabled ? undefined : (e) => move(e, o)}
          >
            <span className="choice-card-mark" aria-hidden="true">
              {on ? <CheckOutlined /> : null}
            </span>
            <span className="choice-card-head">
              {o.icon ? (
                <span className="choice-card-icon" aria-hidden="true">
                  {o.icon}
                </span>
              ) : null}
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
