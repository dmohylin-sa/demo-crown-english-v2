import type { ReactNode } from 'react';
import { Avatar, Button, Grid, type MenuProps } from 'antd';
import { LogoutOutlined } from '@ant-design/icons';
import ResponsiveMenu from './ResponsiveMenu';
import { useThemeMenuItem } from './ThemeToggle';

// The signed-in user in the header (references/ux-layout.md UX27): one avatar button, last in the header. The name,
// the role, the theme switch and Sign out live in its menu, never in the header bar (no name, role tag or chevron
// beside the avatar). A dropdown on larger screens, a bottom sheet on a phone (UX16). On a phone it also lists the
// header tools that fold away there (`tools`, the same entries as the HeaderAction buttons).
//
//   <UserMenu name="Dana Ruiz" role="Admin" email="dana@northwind.example"
//     items={[{ key: 'account', icon: <UserOutlined />, label: 'My account', onClick: () => navigate('/account') }]}
//     tools={[{ key: 'help', icon: <QuestionCircleOutlined />, label: <a href={url} target="_blank" rel="noopener noreferrer">Help</a> }]}
//     onSignOut={signOut} />

type Item = NonNullable<MenuProps['items']>[number];

type UserMenuProps = {
  name: string;
  /** Role or plan, plain text under the name in the menu head (never a tag in the header). */
  role?: ReactNode;
  email?: string;
  /** Avatar letters; default: the first letters of the first two words of the name. */
  initials?: string;
  /** Avatar image URL. */
  avatar?: string;
  /** Rows between the head and the theme row: My account, Settings ... */
  items?: Item[];
  /** Header tools that fold away on a phone; shown in this menu on a phone only. */
  tools?: Item[];
  /** The light / dark row (default true). Leave it on unless the header shows a ThemeToggle. */
  theme?: boolean;
  onSignOut?: () => void;
  /** Busy while signing out. */
  loading?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

export default function UserMenu({ name, role, email, initials, avatar, items = [], tools = [], theme = true, onSignOut, loading, open, onOpenChange }: UserMenuProps) {
  const phone = Grid.useBreakpoint().md === false;
  const themeItem = useThemeMenuItem();
  const menuItems: Item[] = [
    {
      key: 'user-head',
      type: 'group',
      label: (
        <span className="user-menu-head">
          <span className="user-menu-name">{name}</span>
          {role ? <span className="user-menu-meta">{role}</span> : null}
          {email ? <span className="user-menu-meta">{email}</span> : null}
        </span>
      ),
    },
    { type: 'divider' },
    ...items,
    ...(phone ? tools : []),
    ...(theme ? [themeItem] : []),
    ...(onSignOut ? [{ type: 'divider' } as Item, { key: 'sign-out', icon: <LogoutOutlined />, label: 'Sign out', onClick: onSignOut }] : []),
  ];
  return (
    <ResponsiveMenu menu={{ items: menuItems }} title="Account" open={open} onOpenChange={onOpenChange}>
      <Button type="text" shape="circle" className="user-menu-trigger header-icon" aria-label={`Account menu: ${name}`} loading={loading}>
        {loading ? null : (
          <Avatar size={30} src={avatar} className="user-menu-avatar">
            {initials ?? initialsOf(name)}
          </Avatar>
        )}
      </Button>
    </ResponsiveMenu>
  );
}
