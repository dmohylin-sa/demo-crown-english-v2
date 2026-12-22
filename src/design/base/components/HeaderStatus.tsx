import { useState, type ReactNode } from 'react';
import { Button, Grid, Tooltip } from 'antd';
import ResponsivePopover from './ResponsivePopover';

// System status in the header (references/ux-layout.md UX27): a small dot in the status colour, never a pill with
// words. Its state is in the tooltip and the accessible name ("Server connected"). With `details` the dot is a button
// that opens them (a popover; a bottom sheet on a phone): last check, the reason, "Check again", a link to the
// settings page. With `icon` the dot sits on the icon's corner (for example a plug for a connection).
//
//   <HeaderStatus status="success" label="Server connected" details={<ConnectionDetails />} />

export type HeaderStatusTone = 'success' | 'warning' | 'error' | 'processing' | 'default';

type HeaderStatusProps = {
  status: HeaderStatusTone;
  /** The state in words: the tooltip, the accessible name and the sheet title on a phone. */
  label: string;
  /** Opens on click: what the state means and what to do about it. */
  details?: ReactNode;
  /** An icon under the dot, when the header has more than one status (rare: one status at most, UX27). */
  icon?: ReactNode;
};

export default function HeaderStatus({ status, label, details, icon }: HeaderStatusProps) {
  const [open, setOpen] = useState(false);
  const phone = Grid.useBreakpoint().md === false;
  const mark = (
    <span className={`header-status-mark${icon ? ' has-icon' : ''}`} aria-hidden="true">
      {icon}
      <span className={`header-status-dot is-${status}`} />
    </span>
  );
  if (!details) {
    return (
      <Tooltip title={label}>
        <span className="header-status header-icon" role="img" aria-label={label} tabIndex={0}>
          {mark}
        </span>
      </Tooltip>
    );
  }
  return (
    // The tooltip names the state; it hides while the details are open.
    <Tooltip title={open ? null : label}>
      <span className="header-status-wrap">
        <ResponsivePopover
          // The popover names the state above the details; on a phone the bottom sheet's title does.
          content={
            phone ? details : (
              <div className="header-status-details">
                <div className="header-status-title">
                  <span className={`header-status-dot is-${status}`} aria-hidden="true" />
                  {label}
                </div>
                {details}
              </div>
            )
          }
          title={label}
          open={open}
          onOpenChange={setOpen}
        >
          <Button type="text" shape="circle" className="header-status header-icon" aria-label={label} aria-expanded={open}>
            {mark}
          </Button>
        </ResponsivePopover>
      </span>
    </Tooltip>
  );
}
