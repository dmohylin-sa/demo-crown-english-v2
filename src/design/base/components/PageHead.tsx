import type { ReactNode } from 'react';
import { Button } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';

// The head of a page (references/ux-layout.md UX1, UX35): the way back above the title, the title with its status tag
// on one centre line, one line of context under it, and the page's actions at the top right, on the title's row.
// A record with a short body keeps its actions here, beside the facts, not in a row of their own under empty space.
//
// The way back names the page the person came from and returns there (ux-behaviour.md B15): pass the label and the
// handler; the router code is the app's (see the pattern in ux-behaviour.md).
//
//   <PageHead back={{ label: 'Orders', onClick: goBack }} title="Report a problem"
//     status={<StatusTag status="draft" map={STATUS} />} sub="The support team reviews each report."
//     action={<Button type="primary">Send report</Button>} />

type PageHeadProps = {
  title: ReactNode;
  /** One line of context under the title. */
  sub?: ReactNode;
  /** The record's status tag, right after the title, centred on its line. */
  status?: ReactNode;
  /** The page's actions, top right: one primary at most, the default size (UX22). */
  action?: ReactNode;
  /** The way back: the name of the page the person came from, and the handler that returns there. */
  back?: { label: ReactNode; onClick: () => void };
};

export default function PageHead({ title, sub, status, action, back }: PageHeadProps) {
  return (
    <header className="page-head">
      {back ? (
        <Button type="link" className="page-head-back" icon={<ArrowLeftOutlined />} onClick={back.onClick}>
          {back.label}
        </Button>
      ) : null}
      <div className="page-head-row">
        <div className="page-head-main">
          <div className="page-head-line">
            <h1 className="section-title page-head-title">{title}</h1>
            {status ? <span className="page-head-status">{status}</span> : null}
          </div>
          {sub ? <p className="section-desc page-head-sub">{sub}</p> : null}
        </div>
        {action ? <div className="page-head-action action-bar">{action}</div> : null}
      </div>
    </header>
  );
}
