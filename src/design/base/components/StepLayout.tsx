import type { ReactNode } from 'react';
import { Button, Card, Grid } from 'antd';
import { CheckOutlined } from '@ant-design/icons';
import { StageBar } from './StageRail';

// A long form or check as steps (references/ux-layout.md UX44): the steps listed on the left, the fields of the open
// step on the right, Back and Continue under them. Use it when a form has more than about 8 fields or 3 sections:
// one long page of fields is not read, it is scrolled. A done step shows a check and can be reopened from the list;
// the steps ahead are listed too, so people see how much is left. On a phone and a tablet the list gives way to
// "Step 2 of 5" over a thin bar. The page keeps the state and validates the open step before it moves on.
// `aside` is a block under the step list that stays while the steps change: the record the form is about (a parcel,
// a customer), set apart from the steps.
//
//   <StepLayout current={step} onStep={setStep} onNext={async () => { await form.validateFields(FIELDS[step]); setStep(step + 1); }}
//     onFinish={submit} finishLabel="Send request" missing={ready ? undefined : 'Enter the serial number to continue.'}
//     steps={[
//       { key: 'product', title: 'Product', description: 'What is coming back.', content: <ProductFields /> },
//       { key: 'fault', title: 'Fault', description: 'What is wrong with it.', content: <FaultFields /> },
//     ]} />
//
// StepFlow is the other pattern: a few choices that open one after another on one page (UX38).

export type LayoutStep = {
  key: string;
  title: string;
  /** One line under the title of the open step: what this step asks for. */
  description?: ReactNode;
  /** The step's fields. */
  content: ReactNode;
};

type StepLayoutProps = {
  steps: LayoutStep[];
  /** Index of the open step. */
  current: number;
  /** Opens a step from the list (only the done ones are offered) and from Back. */
  onStep: (index: number) => void;
  /** Continue: validate the open step, then move on. A rejected promise keeps the step open. */
  onNext: () => void | Promise<void>;
  /** The action of the last step. */
  onFinish: () => void;
  /** The last step's button, a verb and its object ("Send request"). */
  finishLabel: string;
  /** What is still missing, in one line beside the button; the button stays off while it is given. */
  missing?: ReactNode;
  /** Busy while the last step submits. */
  loading?: boolean;
  /** A block under the step list that stays in view: the record the form is about. */
  aside?: ReactNode;
  /** Leaves the form without saving ("Cancel"); a draft is the page's own job (ux-behaviour.md B12). */
  onCancel?: () => void;
};

export default function StepLayout({ steps, current, onStep, onNext, onFinish, finishLabel, missing, loading, aside, onCancel }: StepLayoutProps) {
  const wide = Grid.useBreakpoint().lg === true;
  const step = steps[Math.min(current, steps.length - 1)];
  const last = current >= steps.length - 1;
  return (
    <div className={`step-layout${wide ? ' is-wide' : ''}`}>
      <div className="step-layout-side">
        {wide ? (
          <ol className="step-layout-list" aria-label="Steps">
            {steps.map((s, i) => {
              const state = i < current ? 'done' : i === current ? 'current' : 'ahead';
              const mark = <span className="step-layout-mark" aria-hidden="true">{state === 'done' ? <CheckOutlined /> : i + 1}</span>;
              return (
                <li key={s.key} className={`step-layout-item is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
                  {state === 'done' ? (
                    <button type="button" className="step-layout-link" onClick={() => onStep(i)}>
                      {mark}
                      <span className="step-layout-name">{s.title}</span>
                    </button>
                  ) : (
                    <span className="step-layout-link">
                      {mark}
                      <span className="step-layout-name">{s.title}</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="step-layout-compact">
            <span className="step-layout-count">Step {current + 1} of {steps.length}</span>
            <StageBar total={steps.length} current={current + 1} />
          </div>
        )}
        {aside ? <div className="step-layout-aside">{aside}</div> : null}
      </div>
      <Card className="step-layout-main">
        <header className="step-layout-head">
          <h2 className="section-title">{step.title}</h2>
          {step.description ? <p className="section-desc">{step.description}</p> : null}
        </header>
        <div className="step-layout-body">{step.content}</div>
        <footer className="step-layout-foot action-bar">
          {onCancel ? <Button type="text" onClick={onCancel}>Cancel</Button> : null}
          <span className="step-layout-missing">{missing}</span>
          {current > 0 ? <Button onClick={() => onStep(current - 1)}>Back</Button> : null}
          {last ? (
            <Button type="primary" onClick={onFinish} disabled={!!missing} loading={loading}>{finishLabel}</Button>
          ) : (
            <Button type="primary" onClick={() => void Promise.resolve(onNext()).catch(() => undefined)} disabled={!!missing}>Continue</Button>
          )}
        </footer>
      </Card>
    </div>
  );
}
