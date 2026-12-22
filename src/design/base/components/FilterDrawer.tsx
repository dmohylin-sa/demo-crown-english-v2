import { useState, type ReactNode } from 'react';
import { Button, Drawer, Flex, Grid } from 'antd';
import { FilterOutlined } from '@ant-design/icons';

// One "Filter" button that opens the filters in a full-width sheet on a phone (references/ux-layout.md UX10).
// `FilterBar` uses it below md only: on a desktop filters are dropdowns above the list, and the ones that do not fit
// open in a small panel under "More filters", never in a side panel. Do not use it on its own on a desktop.
// The button shows how many filters are on.

type FilterDrawerProps = {
  children: ReactNode;
  /** Number of filters that are on; the button then reads "Filter · 2". */
  activeCount?: number;
  /** Applies the drawer's values; the drawer closes after it. Omit when the filters apply at once ("Done" closes). */
  onApply?: () => void;
  /** Clears every filter in the drawer ("Clear filters", the same words as in the filter bar). */
  onReset?: () => void;
  title?: ReactNode;
  /** Drawer width in px on larger screens; on a phone it takes the full width (UX16). */
  size?: number;
};

export default function FilterDrawer({ children, activeCount = 0, onApply, onReset, title = 'Filters', size = 380 }: FilterDrawerProps) {
  const [open, setOpen] = useState(false);
  const phone = Grid.useBreakpoint().sm === false;
  const close = () => setOpen(false);
  const footer = (
    <Flex justify="space-between" gap={8}>
      {onReset ? (
        <Button onClick={onReset} disabled={!onApply && activeCount === 0}>
          Clear filters
        </Button>
      ) : (
        <span />
      )}
      <Button
        type="primary"
        onClick={() => {
          onApply?.();
          close();
        }}
      >
        {onApply ? 'Apply' : 'Done'}
      </Button>
    </Flex>
  );
  return (
    <>
      <Button icon={<FilterOutlined />} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} className="filter-drawer-button">
        {activeCount > 0 ? `Filter · ${activeCount}` : 'Filter'}
      </Button>
      <Drawer open={open} onClose={close} title={title} size={phone ? '100%' : size} footer={footer}>
        <Flex vertical gap={16}>
          {children}
        </Flex>
      </Drawer>
    </>
  );
}
