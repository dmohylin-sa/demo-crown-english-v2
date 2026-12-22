import type { ReactNode } from 'react';
import { Badge, Button, Grid, Tooltip } from 'antd';

// A header tool as an icon button with a tooltip (references/ux-layout.md UX27): an external app, help, notifications.
// Tools are icon-only: no text button, outlined button or pill among them. The one exception is the role's main
// task (HeaderTask, below). A link opens in a new tab (`href`, external by default). A disabled tool says why on hover. On a phone (below md) it folds away by default: list the same
// entry in `UserMenu`'s `tools`, which shows it in the user menu on a phone only.
//
//   <HeaderAction label="Open the CRM" icon={<ExportOutlined />} href={crmUrl} />
//   <HeaderAction label="Notifications" icon={<BellOutlined />} count={3} onClick={openInbox} phone="keep" />

type HeaderActionProps = {
  /** What it does, in the tooltip and as the accessible name ("Open the CRM", "Help"). */
  label: string;
  icon: ReactNode;
  href?: string;
  /** A link opens in a new tab unless this is false (a route of the app is a sidebar item, never a header tool). */
  external?: boolean;
  onClick?: () => void;
  /** A count badge (notifications). */
  count?: number;
  disabled?: boolean;
  /** Why it is disabled, shown on hover. */
  reason?: string;
  /** 'fold' (default): hidden on a phone, where the user menu lists it; 'keep': stays in the phone header. */
  phone?: 'fold' | 'keep';
};

export default function HeaderAction({ label, icon, href, external = true, onClick, count, disabled, reason, phone = 'fold' }: HeaderActionProps) {
  const isPhone = Grid.useBreakpoint().md === false;
  if (isPhone && phone === 'fold') return null;
  const name = count ? `${label}, ${count} new` : label;
  const button = (
    <Button
      type="text"
      shape="circle"
      className="header-icon"
      aria-label={name}
      icon={icon}
      href={disabled ? undefined : href}
      target={href && external ? '_blank' : undefined}
      rel={href && external ? 'noopener noreferrer' : undefined}
      onClick={onClick}
      disabled={disabled}
    />
  );
  return (
    <Tooltip title={disabled && reason ? reason : label}>
      {disabled ? (
        <span className="header-icon-disabled">{button}</span>
      ) : count ? (
        <Badge count={count} size="small" offset={[-4, 4]}>
          {button}
        </Badge>
      ) : (
        button
      )}
    </Tooltip>
  );
}

// The role's main task in the header (UX27): what this person starts many times a day ("New request", "Bulk
// upload"), within reach on every page. At most two, in `.header-tasks` left of the tools: the first one primary, the
// second default. With its label from lg, icon-only with a tooltip below it. On a phone only the primary one stays
// in the header, so the product name keeps its room (UX8): list the second in `UserMenu`'s `tools`. A task that
// lives here is not repeated as a page-head button or a dashboard tile.
//
//   <div className="header-tasks">
//     <HeaderTask primary label="New request" icon={<PlusOutlined />} onClick={() => navigate('/requests/new')} />
//     <HeaderTask label="Bulk upload" icon={<UploadOutlined />} onClick={() => navigate('/requests/bulk')} />
//   </div>

type HeaderTaskProps = {
  /** A verb and its object, two or three words ("New request"). */
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  /** The first task of the header is primary; a second one is not. */
  primary?: boolean;
  disabled?: boolean;
  /** Why it is disabled, shown on hover. */
  reason?: string;
};

export function HeaderTask({ label, icon, onClick, primary, disabled, reason }: HeaderTaskProps) {
  const screens = Grid.useBreakpoint();
  const compact = screens.lg !== true;
  if (screens.md === false && !primary) return null;
  const button = (
    <Button type={primary ? 'primary' : 'default'} className="header-task" icon={icon} onClick={onClick} disabled={disabled} aria-label={compact ? label : undefined}>
      {compact ? null : label}
    </Button>
  );
  if (disabled) return <Tooltip title={reason ?? label}><span className="header-icon-disabled">{button}</span></Tooltip>;
  return compact ? <Tooltip title={label}>{button}</Tooltip> : button;
}
