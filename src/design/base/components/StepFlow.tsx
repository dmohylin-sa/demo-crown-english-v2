import type { ReactNode } from 'react';
import { Button } from 'antd';
import { CheckOutlined } from '@ant-design/icons';

// Steps of one task on one page (references/ux-layout.md UX2, UX38): each step has a number in a circle, a line
// joins the numbers, and the steps come one at a time. A step that is done shows a check and what was chosen in one
// line, with "Change"; the step that is open shows its content; the steps after it stay closed, with one line that
// says what unlocks them. The task's own action (Continue, Pay) follows the last step.
//
//   <StepFlow current={step} onStep={setStep} steps={[
//     { key: 'plan', title: 'Plan', description: 'You can change it later.', summary: plan?.label, content: <ChoiceGroup ... /> },
//     { key: 'seats', title: 'Seats', description: 'More seats cost less each.', summary: seats?.label, content: <ChoiceGroup ... /> },
//   ]} />

export type FlowStep = {
  key: string;
  title: ReactNode;
  /** One line of context under the title. */
  description?: ReactNode;
  /** What was chosen, shown when the step is done ("Team plan"). */
  summary?: ReactNode;
  /** The step's controls, shown while it is the open step. */
  content: ReactNode;
};

type StepFlowProps = {
  steps: FlowStep[];
  /** Index of the open step; `steps.length` when every step is done. */
  current: number;
  /** Reopens a done step ("Change"). Leave it out for a flow that cannot go back. */
  onStep?: (index: number) => void;
  /** The line a closed step shows (default: "Finish the step above first"). */
  lockedText?: ReactNode;
};

export default function StepFlow({ steps, current, onStep, lockedText = 'Finish the step above first' }: StepFlowProps) {
  return (
    <ol className="step-flow">
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'locked';
        return (
          <li key={s.key} className={`step-flow-item is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="step-flow-rail" aria-hidden="true">
              <span className="step-flow-mark">{state === 'done' ? <CheckOutlined /> : i + 1}</span>
              <span className="step-flow-line" />
            </span>
            <div className="step-flow-main">
              <div className="step-flow-head">
                <div className="step-flow-titles">
                  <h2 className="section-title step-flow-title">{s.title}</h2>
                  {state === 'done' && s.summary ? (
                    <p className="section-desc step-flow-summary">{s.summary}</p>
                  ) : s.description ? (
                    <p className="section-desc">{s.description}</p>
                  ) : null}
                </div>
                {state === 'done' && onStep ? (
                  <Button type="link" className="step-flow-change" onClick={() => onStep(i)}>
                    Change
                  </Button>
                ) : null}
              </div>
              {state === 'current' ? <div className="step-flow-content">{s.content}</div> : null}
              {state === 'locked' ? <p className="step-flow-locked">{lockedText}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
