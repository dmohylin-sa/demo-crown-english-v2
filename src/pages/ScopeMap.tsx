import { Button, Flex, Table, Tag, Typography } from 'antd';
import { useNavigate } from 'react-router';
import FilterBar from '../design/base/components/FilterBar';
import PageHead from '../design/base/components/PageHead';
import TableCard from '../design/base/components/TableCard';
import { ROLE_LABEL, type Role } from '../data';
import { useStore } from '../store';
import { EmptyList, PhoneRows, selectFilter, usePhone, useQuery } from '../ui';

type Row = { n: number; item: string; shows: string; role?: Role; to?: string };

// The 18 scope rows of the Phase 1 ballpark, and where the demo shows each one.
const ROWS: Row[] = [
  { n: 1, item: 'Platform foundation', shows: 'Technical base: database, back end, UI kit, email sending. It has no screen of its own.' },
  { n: 2, item: 'Public landing page', shows: 'Hero, How it works, Sign in and Sign up with the Parent or Teacher choice.', to: '/' },
  { n: 3, item: 'Parent sign-up and sign-in', shows: 'Registration, email verification, sign-in, forgot password, sign-out.', to: '/signup/parent' },
  { n: 4, item: 'Family profiles and consent', shows: 'Child profiles with the 4 to 18 age check, the under-13 mark, the consent step and the "Who is learning today" gate.', to: '/who' },
  { n: 5, item: 'Teacher onboarding', shows: 'Teacher sign-up, then 4 steps (details, bio and photo, documents, availability) and a final check. Hidden until approved.', to: '/signup/teacher' },
  { n: 6, item: 'Teacher directory', shows: 'Approved teachers, the profile with the Verified mark, free times for 4 weeks in your time zone.', role: 'parent', to: '/parent/teachers' },
  { n: 7, item: 'Booking and rescheduling', shows: 'Book a free time with the summary beside it. Move a lesson with the 12-hour rule and the automatic answer.', role: 'parent', to: '/parent' },
  { n: 8, item: 'Teacher schedule views', shows: 'Upcoming lessons, completed lessons and the student roster, with search and filters.', role: 'teacher', to: '/teacher' },
  { n: 9, item: 'Checkout and billing', shows: 'Single lesson and 5, 10, 20 packages, the weekly plan, checkout with 3 results, receipts, VAT invoices, credit balance.', role: 'parent', to: '/parent/packages' },
  { n: 10, item: 'Commission and teacher payouts', shows: 'Teacher earnings and payout rules, payout account set-up, the admin commission setting with its history.', role: 'teacher', to: '/teacher/earnings' },
  { n: 11, item: 'Out-of-class messaging', shows: 'Messages between parents and teachers, the translation of a message, the email copy.', role: 'parent', to: '/parent/messages' },
  { n: 12, item: 'Live classroom core', shows: 'Join class with a camera and microphone check, video tiles, mute and camera, teacher control of the student, End lesson.', role: 'student', to: '/student' },
  { n: 13, item: 'Classroom slides and tools', shows: 'Slides that the teacher turns for both sides, pen, screen share, whiteboard, next lesson and switch lesson.', role: 'teacher', to: '/teacher' },
  { n: 14, item: 'Lesson recording', shows: 'The recording mark in class, the secure link for the parent, the admin lock and the deletion log.', role: 'admin', to: '/admin/recordings' },
  { n: 15, item: 'Lesson content', shows: 'Admin PDF upload with a virus scan, levels and units. The teacher preview. Topics that open in class for the student.', role: 'admin', to: '/admin/content' },
  { n: 16, item: 'Admin teacher vetting and users', shows: 'The approval queue, the document viewer, Approve, Request changes, Reject. The user directory and data deletion.', role: 'admin', to: '/admin/vetting' },
  { n: 17, item: 'Safeguarding', shows: 'The post-lesson report, the incident queue, the chat audit and the alerts for phone numbers, emails and payment links.', role: 'admin', to: '/admin/incidents' },
  { n: 18, item: 'Classroom media checks', shows: 'Tests on Safari, iPad and weak networks. Technical work with no screen of its own.' },
];

const LATER: Row[] = [
  'Text chat inside the classroom',
  'End-of-class summary screen',
  'Lesson lists and lesson history for parents',
  'Teacher intro video',
  'Teacher search and filters',
  'Reminders before a class',
  'Attendance and learning analytics',
  'Admin reports, the admin view of bookings and payments, CSV exports',
  'Manual refunds and lesson cancellation',
  'Native iOS and Android apps',
].map((item, i) => ({ n: i + 1, item, shows: 'Not in this demo. The work breakdown places it after Phase 1.' }));

export default function ScopeMap() {
  const navigate = useNavigate();
  const { set } = useStore();
  const q = useQuery();
  const phone = usePhone();
  const go = (r: Row) => { if (r.role) set((st) => ({ ...st, role: r.role! })); navigate(r.to!); };
  const tab = q.get('tab') ?? 'now';
  const role = q.get('role');
  const all = tab === 'later' ? LATER : ROWS;
  const rows = all.filter((r) => `${r.item} ${r.shows}`.toLowerCase().includes(q.text('q'))).filter((r) => !role || r.role === role);
  return (
    <Flex vertical gap={24}>
      <PageHead title="Phase 1 scope map" sub="The scope items of the Phase 1 estimate, and where this demo shows each one. All data in the demo is sample data." />
      <TableCard
        tabList={[{ key: 'now', label: `In Phase 1 (${ROWS.length})` }, { key: 'later', label: `Later phases (${LATER.length})` }]}
        activeTabKey={tab}
        onTabChange={(k) => q.set({ tab: k === 'now' ? undefined : k, role: undefined })}
        toolbar={
          <FilterBar
            search={{ value: q.get('q') ?? '', onSearch: (v) => q.set({ q: v }), placeholder: 'Search scope items' }}
            filters={[selectFilter(q, 'role', 'Seen as', 'The role that sees the screen.', (Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] })))]}
            onClear={() => q.set({ q: undefined, role: undefined })}
          />
        }
      >
        {(scroll) => (phone ? (
          <PhoneRows total={`${rows.length} scope ${rows.length === 1 ? 'item' : 'items'}`} empty={<EmptyList what="scope items" filtered={rows.length !== all.length} />}
            items={rows.map((r) => ({
              key: r.n, title: `${r.n}. ${r.item}`, meta: r.shows, extra: r.role ? <Tag>{ROLE_LABEL[r.role]}</Tag> : undefined,
              action: r.to ? <Button onClick={() => go(r)}>Open</Button> : undefined,
            }))} />
        ) : (
          <Table<Row>
            rowKey="n"
            scroll={scroll}
            pagination={{ pageSize: 20, showSizeChanger: false, showTotal: (n) => `${n} scope ${n === 1 ? 'item' : 'items'}` }}
            dataSource={rows}
            locale={{ emptyText: <EmptyList what="scope items" filtered={rows.length !== all.length} /> }}
            columns={[
              { title: '#', dataIndex: 'n', width: 56 },
              { title: 'Scope item', dataIndex: 'item', width: 260, render: (v: string) => <Typography.Text strong>{v}</Typography.Text> },
              { title: 'What the demo shows', dataIndex: 'shows', width: 520, responsive: ['md'], render: (v: string) => <div className="cell-text">{v}</div> },
              { title: 'Seen as', dataIndex: 'role', width: 120, responsive: ['md'], render: (v?: Role) => (v ? <Tag>{ROLE_LABEL[v]}</Tag> : '-') },
              {
                title: 'Screen', key: 'go', width: 120,
                render: (_, r) => (r.to ? <Button onClick={() => go(r)}>Open</Button> : <Typography.Text type="secondary">No screen</Typography.Text>),
              },
            ]}
          />
        ))}
      </TableCard>
    </Flex>
  );
}
