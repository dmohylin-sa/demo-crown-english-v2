import type { ReactNode } from 'react';
import { Col, Row } from 'antd';
import { useDesign } from './DesignProvider';

// Choose and confirm on one screen (references/ux-layout.md UX39): the choices on the left, and beside them a
// summary of what is chosen with the one button that confirms it. The summary updates as people choose, stays in
// view while the choices scroll, and says what is still missing while the button is off. On a phone it follows the
// choices. Use it instead of a confirm dialog when confirming is the next step of the same task.
//
//   <SummaryLayout summary={<Card title="Your booking">... <Button type="primary" block disabled={!slot}>Confirm booking</Button></Card>}>
//     <Card title="Free times">...<SlotGrid ... /></Card>
//   </SummaryLayout>

type SummaryLayoutProps = {
  /** The choices (the wide column). */
  children: ReactNode;
  /** The summary card with the confirm button (the narrow column). */
  summary: ReactNode;
};

export default function SummaryLayout({ children, summary }: SummaryLayoutProps) {
  const { gap } = useDesign();
  return (
    <Row gutter={[gap, gap]} className="summary-layout" align="top">
      <Col xs={24} lg={16} className="summary-layout-main">
        {children}
      </Col>
      <Col xs={24} lg={8} className="summary-layout-side">
        {summary}
      </Col>
    </Row>
  );
}
