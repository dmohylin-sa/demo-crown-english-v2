import type { ReactNode } from 'react';
import { ConfigProvider } from 'antd';
import { useDesign } from './DesignProvider';

// One dark block on a light page (references/ux-layout.md UX47): the antd components inside take the design's own dark
// theme. It adds no element. The block's root is an antd component (a Card, a Sider), so antd's variables resolve on
// it, and it carries the class that holds the dark --ds-* variables (`island.className`).
//
// It has two users and no third: Spotlight, and the sidebar when design.config.ts says `sidebar: 'dark'`
// (references/shell.md). Another dark block takes the effect away from the first.
// In dark mode, and in a style without dark blocks, it changes nothing.
// What opens in a layer of its own (a Select's list, a Tooltip) is drawn outside the block, so keep those out of it.
export default function DarkIsland({ when = true, children }: { /** false: the children keep the app's theme. */ when?: boolean; children: ReactNode }) {
  const { island } = useDesign();
  return when && island ? <ConfigProvider theme={island.theme}>{children}</ConfigProvider> : children;
}
