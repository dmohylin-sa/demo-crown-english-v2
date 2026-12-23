import { useRef, type ReactNode } from 'react';
import { Card, Grid, type CardProps } from 'antd';
import { useFillHeight } from './useFillHeight';

// A work surface that fills the window (references/ux-layout.md UX40): a conversation, an editor, a map, a board, a
// call. The card always runs from where it starts to the bottom of the window with the page's paddings kept (a table
// does so only when its rows need it, TableCard, UX24); its panes scroll inside and the page itself does not scroll.
// On a phone it keeps its natural height and the page scrolls.
//
//   <FillCard>
//     <SplitView side={<ItemList items={threads} />} sideLabel="Conversations">
//       <header className="split-view-head">...</header>
//       <div className="split-view-scroll">...messages...</div>
//       <footer className="split-view-foot">...compose...</footer>
//     </SplitView>
//   </FillCard>

type FillCardProps = CardProps & {
  /** Fill the window height on a tablet or desktop (default true). */
  fill?: boolean;
  /** Smallest height in px while filling (default 420): a shorter window scrolls the page instead. */
  minHeight?: number;
};

export default function FillCard({ fill = true, minHeight = 420, className, style, children, ...rest }: FillCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const screens = Grid.useBreakpoint();
  const on = fill && screens.md === true;
  const height = useFillHeight(ref, on, minHeight);
  const filled = on && height !== undefined;
  return (
    <Card ref={ref} {...rest} className={['fill-card', filled ? 'is-fill' : '', className].filter(Boolean).join(' ')} style={filled ? { ...style, height } : style}>
      {children}
    </Card>
  );
}

type SplitViewProps = {
  /** The list on the left (conversations, folders, layers): it sits on a tinted plate and scrolls by itself. */
  side: ReactNode;
  /** The list's name for screen readers. */
  sideLabel: string;
  /** Width of the list in px on a desktop (default 300). */
  sideWidth?: number;
  /** The open item: a head (`split-view-head`), a scrolling body (`split-view-scroll`), a foot (`split-view-foot`). */
  children: ReactNode;
};

/** A list and the item that is open beside it (UX40): two panes that read as two, each with its own scroll. */
export function SplitView({ side, sideLabel, sideWidth = 300, children }: SplitViewProps) {
  return (
    <div className="split-view" style={{ ['--split-side' as string]: `${sideWidth}px` }}>
      <aside className="split-view-side" aria-label={sideLabel}>
        {side}
      </aside>
      <section className="split-view-main">{children}</section>
    </div>
  );
}
