import type { ReactNode } from 'react';
import { Badge, Button, Grid, Tooltip } from 'antd';

// A header tool as an icon button with a tooltip (references/ux-layout.md UX27): an external app, help, notifications.
// The header never carries a text button, an outlined button or a pill. A link opens in a new tab (`href`, external
// by default). A disabled tool says why on hover. On a phone (below md) it folds away by default: list the same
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
