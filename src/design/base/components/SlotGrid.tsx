import type { ReactNode } from 'react';
import { Button } from 'antd';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';

// Picking one time, seat or size from a set with structure (references/ux-layout.md UX39): a compact grid of the
// options that can be taken, grouped by day, instead of a long dropdown. Options that are taken are not shown. The
// same grid is used wherever that choice is made (a profile page, a "move" dialog). `layout="columns"` puts the
// days side by side with the times going down (a week at a glance on a desktop); `rows` puts each day on a line.
//
//   <PeriodNav label="21-25 December" onPrev={prev} onNext={next} prevDisabled={week === 0} />
//   <SlotGrid label="Free times" days={days} value={slot} onChange={setSlot} empty="No free times this week" />

export type Slot<T extends string | number> = { value: T; label: ReactNode; taken?: boolean };
export type SlotDay<T extends string | number> = { key: string; label: ReactNode; slots: Slot<T>[] };

type SlotGridProps<T extends string | number> = {
  /** What is being chosen, for screen readers ("Free times"). */
  label: string;
  days: SlotDay<T>[];
  value?: T | null;
  onChange: (value: T) => void;
  layout?: 'rows' | 'columns';
  /** What the grid says when no option is free. */
  empty?: ReactNode;
};

export default function SlotGrid<T extends string | number>({ label, days, value, onChange, layout = 'rows', empty = 'Nothing free in this period' }: SlotGridProps<T>) {
  const open = days.map((d) => ({ ...d, slots: d.slots.filter((s) => !s.taken) })).filter((d) => d.slots.length);
  if (!open.length) return <p className="slot-grid-empty">{empty}</p>;
  return (
    <div className={`slot-grid is-${layout}`} role="radiogroup" aria-label={label}>
      {open.map((d) => (
        <div className="slot-day" key={d.key} role="group" aria-label={typeof d.label === 'string' ? d.label : undefined}>
          <span className="slot-day-name">{d.label}</span>
          <div className="slot-day-slots">
            {d.slots.map((s) => {
              const on = s.value === value;
              return (
                <Button key={String(s.value)} className="slot" type={on ? 'primary' : 'default'} role="radio" aria-checked={on} onClick={() => onChange(s.value)}>
                  {s.label}
                </Button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

type PeriodNavProps = {
  /** The period in real dates: "21-25 December", "March 2026". Never "Week 2". */
  label: ReactNode;
  onPrev: () => void;
  onNext: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  /** Names of the arrows for screen readers (default "Previous period" / "Next period"). */
  prevLabel?: string;
  nextLabel?: string;
};

/** A period switch (B16): arrows left and right, the real date range between them. */
export function PeriodNav({ label, onPrev, onNext, prevDisabled, nextDisabled, prevLabel = 'Previous period', nextLabel = 'Next period' }: PeriodNavProps) {
  return (
    <div className="period-nav">
      <Button type="text" shape="circle" icon={<LeftOutlined />} aria-label={prevLabel} disabled={prevDisabled} onClick={onPrev} />
      <span className="period-nav-label" aria-live="polite">
        {label}
      </span>
      <Button type="text" shape="circle" icon={<RightOutlined />} aria-label={nextLabel} disabled={nextDisabled} onClick={onNext} />
    </div>
  );
}
