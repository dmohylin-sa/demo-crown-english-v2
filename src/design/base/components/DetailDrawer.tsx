import type { ReactNode } from 'react';
import { Button, Drawer, Grid, Tooltip, type DrawerProps, type MenuProps } from 'antd';
import { MoreOutlined } from '@ant-design/icons';
import ClampText from './ClampText';
import ResponsiveMenu from './ResponsiveMenu';

// A side panel for one record (references/ux-layout.md UX26): the details of a row, opened from a list.
// - Head: the title on one line (cut with "...", full text on hover) and its status next to it, the X at the right
//   end (DesignProvider places it). Nothing else: no buttons in the head, no tag pushed under the title.
// - Actions: one row in the footer, outside the scrolling body: the primary on the right (the next step), the
//   secondaries left of it, and every other action in one "More" menu (a bottom sheet on a phone). Danger actions
//   always go in "More", last. All buttons are the default size (UX22).
// - Width: 640 px (size="large": 880 px from xl), the full width on a phone (below md).
//
//   <DetailDrawer open={!!row} onClose={close} title={row.name} status={<StatusTag status={row.status} map={STATUS} />}
//     actions={[
//       { key: 'approve', label: 'Approve', icon: <CheckOutlined />, primary: true, disabled: row.approved, reason: 'Already approved' },
//       { key: 'open', label: 'Open in the CRM', icon: <ExportOutlined />, href: row.url },
//       { key: 'archive', label: 'Archive', onClick: confirmArchive },
//     ]}>
//     {/* Segmented or Tabs, alerts, Descriptions, inset panels */}
//   </DetailDrawer>

export type DrawerAction = {
  key: string;
  label: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
  /** Opens a page in a new tab (an external editor, a file). */
  href?: string;
  /** The one primary action (at most one). */
  primary?: boolean;
  /** A destructive action: it always goes in "More", last. */
  danger?: boolean;
  disabled?: boolean;
  /** Why the action is disabled, shown on hover (never a silent dead button). */
  reason?: ReactNode;
};

type DetailDrawerProps = Omit<DrawerProps, 'title' | 'extra' | 'size' | 'width' | 'footer'> & {
  /** The record's name: one line, cut with "..." when it does not fit. */
  title: ReactNode;
  /** Status tags next to the title (StatusTag). Never a button. */
  status?: ReactNode;
  /** One muted line under the title: the id, the type, the owner. */
  subtitle?: ReactNode;
  /** The record's actions, in the footer: the primary right, up to 2 secondaries (1 on a phone), the rest in "More". */
  actions?: DrawerAction[];
  /** A custom footer instead of `actions` (a form drawer: Cancel and Save, the primary last). */
  footer?: ReactNode;
  /** 'default' 640 px, 'large' 880 px from xl (a record with a table inside); always full width on a phone. */
  size?: 'default' | 'large';
};

function ActionButton({ action }: { action: DrawerAction }) {
  const button = (
    <Button
      type={action.primary ? 'primary' : 'default'}
      danger={action.danger}
      icon={action.icon}
      disabled={action.disabled}
      onClick={action.onClick}
      href={action.disabled ? undefined : action.href}
      target={action.href ? '_blank' : undefined}
      rel={action.href ? 'noopener noreferrer' : undefined}
    >
      {action.label}
    </Button>
  );
  if (!action.disabled || !action.reason) return button;
  // A disabled button gets no pointer events: the wrapper carries the tooltip with the reason.
  return (
    <Tooltip title={action.reason}>
      <span className="drawer-action-disabled">{button}</span>
    </Tooltip>
  );
}

export default function DetailDrawer({ title, status, subtitle, actions, footer, size = 'default', rootClassName, children, ...rest }: DetailDrawerProps) {
  const screens = Grid.useBreakpoint();
  const phone = screens.md === false;
  const width = phone ? '100%' : size === 'large' && screens.xl ? 880 : 640;

  const list = actions ?? [];
  const primary = list.find((a) => a.primary);
  const others = list.filter((a) => a !== primary);
  const room = phone ? 1 : 2;
  const shown = others.filter((a) => !a.danger).slice(0, room);
  const more = [...others.filter((a) => !a.danger && !shown.includes(a)), ...others.filter((a) => a.danger)];
  const menu: MenuProps = {
    items: more.map((a) => ({
      key: a.key,
      icon: a.icon,
      danger: a.danger,
      disabled: a.disabled,
      label: a.href && !a.disabled ? (
        <a href={a.href} target="_blank" rel="noopener noreferrer">
          {a.label}
        </a>
      ) : a.disabled && a.reason ? (
        <span title={typeof a.reason === 'string' ? a.reason : undefined}>{a.label}</span>
      ) : (
        a.label
      ),
    })),
    onClick: ({ key }) => more.find((a) => a.key === key)?.onClick?.(),
  };

  const actionRow = list.length ? (
    <div className="drawer-actions">
      {more.length ? (
        <ResponsiveMenu menu={menu} title="More actions">
          <Button icon={<MoreOutlined />} aria-label="More actions" className="drawer-actions-more" />
        </ResponsiveMenu>
      ) : null}
      <span className="drawer-actions-spacer" />
      {shown.map((a) => (
        <ActionButton key={a.key} action={a} />
      ))}
      {primary ? <ActionButton action={primary} /> : null}
    </div>
  ) : (
    footer
  );

  return (
    <Drawer
      {...rest}
      size={width}
      push={false}
      rootClassName={['ds-drawer', rootClassName].filter(Boolean).join(' ')}
      title={
        <div className="drawer-head">
          <div className="drawer-head-line">
            <span className="drawer-head-title">
              <ClampText>{title}</ClampText>
            </span>
            {status ? <span className="drawer-head-status">{status}</span> : null}
          </div>
          {subtitle ? <span className="drawer-head-sub">{typeof subtitle === 'string' ? <ClampText>{subtitle}</ClampText> : subtitle}</span> : null}
        </div>
      }
      footer={actionRow ?? undefined}
    >
      {children}
    </Drawer>
  );
}
