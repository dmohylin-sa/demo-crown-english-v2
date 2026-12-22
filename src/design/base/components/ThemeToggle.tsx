import { Button, Switch, Tooltip, type MenuProps } from 'antd';
import { MoonOutlined, SunOutlined } from '@ant-design/icons';
import { useDesign } from './DesignProvider';

// Light / dark switch (references/ux-layout.md UX27). The app follows the device theme until the person switches.
// With a user menu, the switch is a row of that menu, "Dark mode" with a toggle (`UserMenu` adds it through
// `useThemeMenuItem`), so the header keeps its few slots. Only an app without a user menu shows this icon button
// in the header: the moon in light mode, the sun in dark mode, never a coloured Switch in the bar.
export default function ThemeToggle() {
  const { mode, toggleMode } = useDesign();
  const label = mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <Tooltip title={label}>
      <Button
        type="text"
        shape="circle"
        className="theme-toggle header-icon"
        aria-label={label}
        icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
        onClick={toggleMode}
      />
    </Tooltip>
  );
}

type Item = NonNullable<MenuProps['items']>[number];

/** The same switch as a menu row (the user menu, a "More" menu): "Dark mode" with a toggle. It is a row of its own,
 *  not a menu item, so the menu stays open and the person sees the toggle and the page change. */
export function useThemeMenuItem(): Item {
  const { mode, toggleMode } = useDesign();
  return {
    key: 'theme',
    type: 'group',
    label: (
      <label className="menu-switch-row">
        <span className="menu-switch-icon" aria-hidden="true">
          <MoonOutlined />
        </span>
        <span className="menu-switch-label">Dark mode</span>
        <Switch size="small" checked={mode === 'dark'} onChange={toggleMode} aria-label="Dark mode" />
      </label>
    ),
  };
}
