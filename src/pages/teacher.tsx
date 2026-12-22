import { useState } from 'react';
import { Alert, App as AntApp, Button, Card, Col, Descriptions, Flex, Input, Modal, Result, Row, Select, Table, Tag, Tooltip, Typography } from 'antd';
import {
  BankOutlined, BookOutlined, CalendarOutlined, ClockCircleOutlined, DollarOutlined, EyeOutlined, FileTextOutlined,
  HistoryOutlined, HourglassOutlined, LeftOutlined, MailOutlined, PercentageOutlined, RightOutlined, SafetyOutlined,
  UserOutlined, VideoCameraOutlined, WalletOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router';
import { useDesign } from '../design/base/components/DesignProvider';
import ClampText from '../design/base/components/ClampText';
import DetailDrawer from '../design/base/components/DetailDrawer';
import EntityCard from '../design/base/components/EntityCard';
import FilterBar from '../design/base/components/FilterBar';
import ItemList from '../design/base/components/ItemList';
import MediaFrame from '../design/base/components/MediaFrame';
import MetricCard from '../design/base/components/MetricCard';
import PageHead from '../design/base/components/PageHead';
import PersonAvatar from '../design/base/components/PersonAvatar';
import StatusTag from '../design/base/components/StatusTag';
import SuccessArt from '../design/base/components/SuccessArt';
import TableCard from '../design/base/components/TableCard';
import Zone, { IconTitle } from '../design/base/components/Zone';
import {
  CATEGORIES, LEVELS, LEVEL_LABEL, ME_TEACHER, PACKAGES, ROSTER, at, firstName, fmtDate, fmtDateTime, fmtTime, gbp,
  until, type Deck, type Lesson, type Level, type Payout,
} from '../data';
import { uid, useStore } from '../store';
import { EmptyList, Field, LESSON_STATUS, PAYOUT_STATUS, Person, PhoneRows, selectFilter, useDateFilter, useFrom, useNow, useOpen, usePhone, useQuery } from '../ui';

const MIN = 60_000;
const DAY = 86_400_000;

export function TeacherDashboard() {
  const { s, me, startClass } = useStore();
  const { gap } = useDesign();
  const { message } = AntApp.useApp();
  const navigate = useNavigate();
  const now = useNow();
  const phone = usePhone();
  const upcoming = s.lessons.filter((l) => l.teacherId === ME_TEACHER && l.status === 'booked').sort((a, b) => a.start - b.start);
  const next = upcoming[0];
  const week = upcoming.filter((l) => l.start < now + 7 * DAY).length;
  const today = upcoming.filter((l) => new Date(l.start).toDateString() === new Date(now).toDateString()).length;
  const deckOf = (l: Lesson) => s.decks.find((d) => d.id === l.deckId);

  const open = (l: Lesson) => {
    startClass(l.id);
    message.success(`Classroom opened for ${l.student}`);
    navigate('/classroom');
  };

  return (
    <Flex vertical gap={24}>
      <PageHead title={`Welcome, ${firstName(me.name)}`} sub="Your next lessons. The classroom opens 5 minutes before each one." />
      {s.stripeConnected ? null : (
        <Alert type="warning" showIcon title="Connect your payout account to receive your weekly payouts."
          action={<Button onClick={() => navigate('/teacher/earnings')}>Set up payouts</Button>} />
      )}
      <Row gutter={[gap, gap]}>
        <Col xs={24} sm={12} lg={8}><MetricCard label="Next lesson" value={next ? fmtTime(next.start) : '-'} sub={next ? `${next.student} - ${until(next.start, now)}` : 'No lesson booked'} tone="primary" icon={<ClockCircleOutlined />} /></Col>
        <Col xs={24} sm={12} lg={8}><MetricCard label="Lessons left today" value={today} sub={fmtDate(now)} icon={<HourglassOutlined />} /></Col>
        <Col xs={24} sm={12} lg={8}><MetricCard label="Lessons in the next 7 days" value={week} sub={`Until ${fmtDate(now + 7 * DAY)}`} icon={<CalendarOutlined />} /></Col>
      </Row>
      <TableCard title={<IconTitle icon={<CalendarOutlined />}>Upcoming lessons</IconTitle>} note="Times are in your own time zone.">
        {(scroll) => (phone ? (
          <PhoneRows
            total={`${upcoming.length} ${upcoming.length === 1 ? 'lesson' : 'lessons'}`}
            empty="No lessons booked yet. Parents book your free times from your profile."
            items={upcoming.map((l) => {
              const live = s.classroom?.lessonId === l.id;
              const ready = live || l.start - now <= 5 * MIN;
              return {
                key: l.id, lead: <PersonAvatar name={l.student} size={32} />, title: l.student, meta: `${fmtDateTime(l.start)} - ${deckOf(l)?.title ?? 'Lesson'}`,
                extra: ready ? undefined : <span className="key-fact">Opens {fmtTime(l.start - 5 * MIN)}</span>,
                action: ready ? <Button type={l.id === next?.id ? 'primary' : 'default'} icon={<VideoCameraOutlined />} onClick={() => open(l)}>{live ? 'Return to class' : 'Start class'}</Button> : undefined,
              };
            })}
          />
        ) : (
          <Table<Lesson>
            rowKey="id"
            scroll={scroll}
            pagination={{ pageSize: 20, showSizeChanger: false, showTotal: (n) => `${n} ${n === 1 ? 'lesson' : 'lessons'}` }}
            dataSource={upcoming}
            locale={{ emptyText: 'No lessons booked yet. Parents book your free times from your profile.' }}
            columns={[
              { title: 'Student', dataIndex: 'student', width: 240, render: (v: string) => <Person name={v} /> },
              { title: 'When', dataIndex: 'start', width: 190, sorter: (a, b) => a.start - b.start, render: (v: number) => fmtDateTime(v) },
              { title: 'Topic', key: 'topic', width: 300, responsive: ['md'], render: (_, l) => { const d = deckOf(l); return d ? `${d.title} (${LEVEL_LABEL[d.level]}, unit ${d.unit})` : '-'; } },
              {
                title: 'Classroom', key: 'act', width: 190,
                render: (_, l) => {
                  const live = s.classroom?.lessonId === l.id;
                  const ready = live || l.start - now <= 5 * MIN;
                  return ready
                    ? <Button type={l.id === next?.id ? 'primary' : 'default'} icon={<VideoCameraOutlined />} onClick={() => open(l)}>{live ? 'Return to class' : 'Start class'}</Button>
                    : <Typography.Text type="secondary">Opens {fmtDateTime(l.start - 5 * MIN)}</Typography.Text>;
                },
              },
            ]}
          />
        ))}
      </TableCard>
    </Flex>
  );
}

export function Completed() {
  const { s } = useStore();
  const q = useQuery();
  const phone = usePhone();
  const [row, setRow] = useState<Lesson | null>(null);
  const open = useOpen('Completed lessons', '/teacher/completed');
  const dates = useDateFilter(q, 'Date', 'When the lesson took place.');
  const status = q.get('status');
  const all = s.lessons.filter((l) => l.teacherId === ME_TEACHER && l.status !== 'booked');
  const rows = all
    .filter((l) => l.student.toLowerCase().includes(q.text('q')))
    .filter((l) => (!status || l.status === status) && dates.test(l.start));

  return (
    <Flex vertical gap={24}>
      <PageHead title="Completed lessons" sub="Your lesson history. A lesson counts for payout when it is Completed or No-show." />
      <TableCard
        title={<IconTitle icon={<HistoryOutlined />}>History</IconTitle>}
        toolbar={
          <FilterBar
            search={{ value: q.get('q') ?? '', onSearch: (v) => q.set({ q: v }), placeholder: 'Search by student' }}
            filters={[
              selectFilter(q, 'status', 'Status', 'Completed or no-show.', [{ value: 'completed', label: 'Completed' }, { value: 'no_show', label: 'No-show' }]),
              dates.filter,
            ]}
            onClear={() => q.set({ q: undefined, status: undefined, from: undefined, to: undefined })}
          />
        }
      >
        {(scroll) => (phone ? (
          <PhoneRows
            total={`${rows.length} ${rows.length === 1 ? 'lesson' : 'lessons'}`}
            empty={<EmptyList what="lessons" filtered={rows.length !== all.length} />}
            items={[...rows].sort((a, b) => b.start - a.start).map((l) => ({
              key: l.id, lead: <PersonAvatar name={l.student} size={32} />, title: l.student, meta: `${fmtDateTime(l.start)}${l.minutes ? ` - ${l.minutes} min` : ''}`,
              extra: <StatusTag status={l.status} map={LESSON_STATUS} />, onClick: () => setRow(l),
            }))}
          />
        ) : (
          <Table<Lesson>
            rowKey="id"
            scroll={scroll}
            pagination={{ pageSize: 20, showSizeChanger: false, showTotal: (n) => `${n} ${n === 1 ? 'lesson' : 'lessons'}` }}
            dataSource={rows}
            rowClassName={() => 'is-clickable'}
            onRow={(l) => ({ onClick: () => setRow(l), tabIndex: 0, onKeyDown: (e) => { if (e.key === 'Enter') setRow(l); } })}
            locale={{ emptyText: <EmptyList what="lessons" filtered={rows.length !== all.length} /> }}
            columns={[
              { title: 'Date', dataIndex: 'start', width: 190, defaultSortOrder: 'descend', sorter: (a, b) => a.start - b.start, render: (v: number) => fmtDateTime(v) },
              { title: 'Student', dataIndex: 'student', width: 240, render: (v: string) => <Person name={v} /> },
              { title: 'Duration', dataIndex: 'minutes', width: 120, responsive: ['md'], sorter: (a, b) => (a.minutes ?? 0) - (b.minutes ?? 0), render: (v?: number) => (v ? `${v} min` : '-') },
              { title: 'Status', dataIndex: 'status', width: 130, render: (v: string) => <StatusTag status={v} map={LESSON_STATUS} /> },
              { title: 'Report', key: 'act', width: 150, responsive: ['md'], render: (_, l) => <Button type="link" style={{ paddingInline: 0 }} onClick={(e) => { e.stopPropagation(); open(`/teacher/report/${l.id}`); }}>Report lesson</Button> },
            ]}
          />
        ))}
      </TableCard>
      <DetailDrawer open={!!row} onClose={() => setRow(null)} title={row ? `Lesson with ${row.student}` : ''} subtitle={row ? fmtDateTime(row.start) : undefined}
        status={row ? <StatusTag status={row.status} map={LESSON_STATUS} /> : undefined}
        actions={row ? [{ key: 'report', label: 'Report lesson', icon: <FileTextOutlined />, onClick: () => open(`/teacher/report/${row.id}`) }] : undefined}>
        {row ? (
          <Descriptions column={1} size="small" bordered items={[
            { key: 'student', label: 'Student', children: row.student },
            { key: 'when', label: 'Date and time', children: fmtDateTime(row.start) },
            { key: 'topic', label: 'Topic', children: s.decks.find((d) => d.id === row.deckId)?.title ?? '-' },
            { key: 'len', label: 'Duration', children: row.minutes ? `${row.minutes} minutes` : 'The student did not attend' },
            { key: 'pay', label: 'Payout', children: 'Counts for your next payout' },
          ]} />
        ) : null}
      </DetailDrawer>
    </Flex>
  );
}

export function Roster() {
  const { s } = useStore();
  const q = useQuery();
  const phone = usePhone();
  const [open, setOpen] = useState<(typeof ROSTER)[number] | null>(null);
  const level = q.get('level');
  const rows = ROSTER.filter((r) => `${r.name} ${r.parent}`.toLowerCase().includes(q.text('q'))).filter((r) => !level || r.level === level);
  const past = s.lessons.filter((l) => l.teacherId === ME_TEACHER && l.student === open?.name && l.status !== 'booked').sort((a, b) => b.start - a.start);

  return (
    <Flex vertical gap={24}>
      <PageHead title="Students" sub="Every child who has a lesson with you. Open a row to see the profile." />
      <TableCard
        title={<IconTitle icon={<UserOutlined />}>Student roster</IconTitle>}
        toolbar={
          <FilterBar
            search={{ value: q.get('q') ?? '', onSearch: (v) => q.set({ q: v }), placeholder: 'Search by name' }}
            filters={[selectFilter(q, 'level', 'English level', 'Students of one level.', LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l] })))]}
            onClear={() => q.set({ q: undefined, level: undefined })}
          />
        }
      >
        {(scroll) => (phone ? (
          <PhoneRows
            total={`${rows.length} ${rows.length === 1 ? 'student' : 'students'}`}
            empty={<EmptyList what="students" filtered={rows.length !== ROSTER.length} />}
            items={rows.map((r) => ({
              key: r.name, lead: <PersonAvatar name={r.name} size={32} />, title: r.name, meta: `${r.age} years - ${LEVEL_LABEL[r.level]}`,
              extra: <span className="key-fact"><strong>{r.lessons}</strong> lessons</span>, onClick: () => setOpen(r),
            }))}
          />
        ) : (
          <Table
            rowKey="name"
            scroll={scroll}
            pagination={{ pageSize: 20, showSizeChanger: false, showTotal: (n) => `${n} ${n === 1 ? 'student' : 'students'}` }}
            dataSource={rows}
            locale={{ emptyText: <EmptyList what="students" filtered={rows.length !== ROSTER.length} /> }}
            rowClassName={() => 'is-clickable'}
            onRow={(r) => ({ onClick: () => setOpen(r), tabIndex: 0, onKeyDown: (e) => { if (e.key === 'Enter') setOpen(r); } })}
            columns={[
              { title: 'Child', dataIndex: 'name', width: 260, render: (v: string) => <Person name={v} /> },
              { title: 'Age', dataIndex: 'age', width: 90, sorter: (a, b) => a.age - b.age },
              { title: 'English level', dataIndex: 'level', width: 180, render: (v: Level) => LEVEL_LABEL[v] },
              { title: 'Parent', dataIndex: 'parent', width: 200, responsive: ['md'] },
              { title: 'Lessons with you', dataIndex: 'lessons', width: 170, align: 'right', responsive: ['md'], sorter: (a, b) => a.lessons - b.lessons },
            ]}
          />
        ))}
      </TableCard>
      <DetailDrawer open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ''} subtitle={open ? `${open.age} years - ${LEVEL_LABEL[open.level]}` : undefined}>
        {open ? (
          <>
            <Zone title="Profile" icon={<UserOutlined />}>
              <Descriptions column={1} size="small" bordered items={[
                { key: 'age', label: 'Age', children: `${open.age} years` },
                { key: 'level', label: 'English level', children: LEVEL_LABEL[open.level] },
                { key: 'parent', label: 'Parent', children: open.parent },
                { key: 'n', label: 'Lessons with you', children: open.lessons },
              ]} />
            </Zone>
            <Zone title="Past lessons with you" icon={<HistoryOutlined />}>
              <ItemList variant="cards" empty="No past lessons with this student yet."
                items={past.map((l) => ({
                  key: l.id, icon: <BookOutlined />, title: s.decks.find((d) => d.id === l.deckId)?.title ?? 'Lesson', meta: fmtDateTime(l.start),
                  extra: <StatusTag status={l.status} map={LESSON_STATUS} />,
                }))} />
            </Zone>
          </>
        ) : null}
      </DetailDrawer>
    </Flex>
  );
}

export function Library() {
  const { s } = useStore();
  const { gap } = useDesign();
  const q = useQuery();
  const [deck, setDeck] = useState<Deck | null>(null);
  const [n, setN] = useState(0);
  const level = q.get('level');
  const list = s.decks
    .filter((d) => (!level || d.level === level) && d.title.toLowerCase().includes(q.text('q')))
    .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.unit - b.unit);
  const preview = (d: Deck) => { setDeck(d); setN(0); };
  const clear = () => q.set({ q: undefined, level: undefined });

  return (
    <Flex vertical gap={24}>
      <PageHead title="Lesson library" sub="The lesson slides that Crown English prepared. You can preview each lesson before your classes." />
      <Flex vertical gap={gap}>
        <FilterBar
          search={{ value: q.get('q') ?? '', onSearch: (v) => q.set({ q: v }), placeholder: 'Search lessons' }}
          filters={[selectFilter(q, 'level', 'English level', 'Lessons of one level.', LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l] })))]}
          onClear={clear}
          extra={<span className="section-desc">{list.length} of {s.decks.length} lessons</span>}
        />
        {list.length === 0 ? (
          <Card><Result status="info" title="No lesson matches the search and the filter" extra={<Button onClick={clear}>Clear filters</Button>} /></Card>
        ) : (
          <Row gutter={[gap, gap]}>
            {list.map((d) => (
              <Col xs={24} sm={12} xl={6} key={d.id}>
                <EntityCard
                  hoverable
                  onClick={() => preview(d)}
                  cover={<MediaFrame tone="light" ratio="16 / 9" title={`First slide of ${d.title}`}><span className="slide-thumb">{d.title}</span></MediaFrame>}
                  title={<ClampText>{d.title}</ClampText>}
                  extra={<Tag>Unit {d.unit}</Tag>}
                  note={`${d.slides.length} slides`}
                  footer={<Button icon={<EyeOutlined />} onClick={() => preview(d)}>Preview</Button>}
                >
                  <Typography.Text type="secondary">{LEVEL_LABEL[d.level]}</Typography.Text>
                </EntityCard>
              </Col>
            ))}
          </Row>
        )}
      </Flex>
      <Modal title={deck ? `${deck.title} - ${LEVEL_LABEL[deck.level]}, unit ${deck.unit}` : ''} open={!!deck} onCancel={() => setDeck(null)} width={860}
        footer={<Flex justify="space-between" align="center" gap={12} wrap><Typography.Text type="secondary">Read-only preview. Slides cannot be edited or downloaded.</Typography.Text><Button onClick={() => setDeck(null)}>Close preview</Button></Flex>}>
        {deck ? (
          <MediaFrame tone="light" ratio="16 / 9" fullscreen controlsShow="always" label={`Slide ${n + 1} of ${deck.slides.length}`}
            controls={
              <>
                <Tooltip title="Previous slide"><span className="stage-btn"><Button shape="circle" icon={<LeftOutlined />} aria-label="Previous slide" disabled={n === 0} onClick={() => setN(n - 1)} /></span></Tooltip>
                <Tooltip title="Next slide"><span className="stage-btn"><Button shape="circle" icon={<RightOutlined />} aria-label="Next slide" disabled={n >= deck.slides.length - 1} onClick={() => setN(n + 1)} /></span></Tooltip>
              </>
            }>
            <div className="board has-controls">
              <div>
                <div className="slide-title">{deck.slides[n].title}</div>
                <div className="slide-body">{deck.slides[n].body}</div>
              </div>
            </div>
          </MediaFrame>
        ) : null}
      </Modal>
    </Flex>
  );
}

export function Earnings() {
  const { s, set, email, me } = useStore();
  const { gap } = useDesign();
  const { message } = AntApp.useApp();
  const phone = usePhone();
  const q = useQuery();
  const dates = useDateFilter(q, 'Date', 'When the payout went out.');
  const [connect, setConnect] = useState(false);
  const [rules, setRules] = useState(false);
  const [busy, setBusy] = useState(false);
  const rate = PACKAGES[0].price * (1 - s.commission / 100);
  const weekLessons = s.lessons.filter((l) => l.teacherId === ME_TEACHER && l.status !== 'booked' && l.start > at(-6, 9));
  const pending = weekLessons.length * rate;
  const paid = s.payouts.reduce((sum, p) => sum + p.amount, 0);
  const nextPayout = at(1, 9);
  const status = q.get('status');
  const rows = s.payouts.filter((p) => (!status || p.status === status) && dates.test(p.at));

  const doConnect = () => {
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false); setConnect(false);
      set((st) => ({ ...st, stripeConnected: true }));
      message.success('Payout account connected. Weekly payouts go to your bank account.');
    }, 800);
  };
  const ALL_RULES = [
    { key: 'rate', icon: <PercentageOutlined />, title: <>You earn <strong>{gbp(rate)}</strong> for each lesson. Crown English keeps a commission of <strong>{s.commission}%</strong> at the moment of payment.</> },
    { key: 'hold', icon: <SafetyOutlined />, title: <>Your share is held until the lesson is <strong>Completed</strong> or <strong>No-show</strong>.</> },
    { key: 'weekly', icon: <CalendarOutlined />, title: <>Payouts go out <strong>weekly</strong> when you earned <strong>{gbp(20)}</strong> or more.</> },
    { key: 'carry', icon: <WalletOutlined />, title: <>A balance under <strong>{gbp(20)}</strong> carries over to the next week.</> },
    { key: 'mail', icon: <MailOutlined />, title: 'We email you each time a payout goes out.' },
  ].map((r) => ({ ...r, tone: 'primary' as const }));

  return (
    <Flex vertical gap={24}>
      <PageHead title="Earnings" sub="What is waiting for payout, what you earned, and when the next payout goes out."
        status={s.stripeConnected ? <Tag color="success">Payout account connected</Tag> : <Tag color="warning">No payout account</Tag>}
        action={s.stripeConnected
          ? <Button icon={<MailOutlined />} onClick={() => { email(me.email, `Payout summary: ${gbp(paid)} in ${s.payouts.length} weeks`); message.success(`Payout summary sent to ${me.email}`); }}>Email me a summary</Button>
          : <Button type="primary" icon={<BankOutlined />} onClick={() => setConnect(true)}>Connect payout account</Button>} />
      {s.stripeConnected ? null : <Alert type="warning" showIcon title="No payout account yet. Your earnings wait until you connect one." />}
      <Row gutter={[gap, gap]}>
        <Col xs={24} sm={12} lg={8}><MetricCard label="Pending payout" value={gbp(pending)} sub={`${weekLessons.length} lessons since the last payout`} tone="primary" icon={<HourglassOutlined />} /></Col>
        <Col xs={24} sm={12} lg={8}><MetricCard label="Next payout" value={fmtDate(nextPayout)} sub="Payouts go out once a week" icon={<CalendarOutlined />} /></Col>
        <Col xs={24} sm={12} lg={8}><MetricCard label="Total earned" value={gbp(paid + pending)} sub="After the Crown English commission" icon={<DollarOutlined />} /></Col>
      </Row>
      <Card title={<IconTitle icon={<FileTextOutlined />}>Payout rules</IconTitle>} extra={<Button onClick={() => setRules(true)}>All rules</Button>}>
        <ItemList label="Payout rules" items={ALL_RULES.slice(0, 3)} />
      </Card>
      <TableCard
        title={<IconTitle icon={<BankOutlined />}>Payout history</IconTitle>}
        note="Amounts in pounds sterling (GBP)."
        toolbar={
          <FilterBar
            filters={[selectFilter(q, 'status', 'Status', 'Paid or carried over.', Object.keys(PAYOUT_STATUS)), dates.filter]}
            onClear={() => q.set({ status: undefined, from: undefined, to: undefined })}
          />
        }
      >
        {(scroll) => (phone ? (
          <PhoneRows
            total={`${rows.length} ${rows.length === 1 ? 'payout' : 'payouts'}`}
            empty={<EmptyList what="payouts" filtered={rows.length !== s.payouts.length} />}
            items={[...rows].sort((a, b) => b.at - a.at).map((p) => ({
              key: p.id, icon: <BankOutlined />, tone: p.status === 'Paid' ? 'success' as const : 'warning' as const, title: gbp(p.amount), meta: `${fmtDate(p.at)} - ${p.lessons} lessons`,
              extra: <StatusTag status={p.status} map={PAYOUT_STATUS} />,
            }))}
          />
        ) : (
          <Table<Payout>
            rowKey="id"
            scroll={scroll}
            pagination={{ pageSize: 20, showSizeChanger: false, showTotal: (n) => `${n} ${n === 1 ? 'payout' : 'payouts'}` }}
            dataSource={rows}
            locale={{ emptyText: <EmptyList what="payouts" filtered={rows.length !== s.payouts.length} /> }}
            columns={[
              { title: 'Date', dataIndex: 'at', width: 170, defaultSortOrder: 'descend', sorter: (a, b) => a.at - b.at, render: (v: number) => fmtDate(v) },
              { title: 'Lessons', dataIndex: 'lessons', width: 120, align: 'right', responsive: ['md'], sorter: (a, b) => a.lessons - b.lessons },
              { title: 'Amount', dataIndex: 'amount', width: 140, align: 'right', sorter: (a, b) => a.amount - b.amount, render: (v: number) => gbp(v) },
              { title: 'Status', dataIndex: 'status', width: 160, render: (v: string) => <StatusTag status={v} map={PAYOUT_STATUS} /> },
            ]}
          />
        ))}
      </TableCard>
      <Modal title="Payout rules" open={rules} onCancel={() => setRules(false)} footer={<Button onClick={() => setRules(false)}>Close</Button>}>
        <ItemList label="All payout rules" variant="cards" items={ALL_RULES} />
      </Modal>
      <Modal title="Connect your payout account" open={connect} onCancel={() => setConnect(false)} okText="Connect account" confirmLoading={busy} onOk={doConnect}>
        <Flex vertical gap={16}>
          <Typography.Text type="secondary">Stripe keeps your bank details. Crown English does not see or store them.</Typography.Text>
          <Field label="Account holder" required hint="The name on the bank account." htmlFor="po-name">
            <Input id="po-name" defaultValue={me.name} />
          </Field>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12}><Field label="Sort code" required hint="6 digits." htmlFor="po-sort"><Input id="po-sort" defaultValue="10-88-00" /></Field></Col>
            <Col xs={24} sm={12}><Field label="Account number" required hint="8 digits." htmlFor="po-acc"><Input id="po-acc" defaultValue="00012345" /></Field></Col>
          </Row>
        </Flex>
      </Modal>
    </Flex>
  );
}

export function PostLessonReport() {
  const { id } = useParams();
  const { s, set, me } = useStore();
  const from = useFrom({ path: '/teacher/completed', label: 'Completed lessons', nav: '/teacher/completed' });
  const [category, setCategory] = useState<string>();
  const [notes, setNotes] = useState('');
  const [errs, setErrs] = useState<{ category?: string; notes?: string }>({});
  const [sent, setSent] = useState('');
  const lesson = s.lessons.find((l) => l.id === id);
  if (!lesson) return <Result status="404" title="This lesson is not available" extra={<Button type="primary" onClick={from.back}>Back to {from.label.toLowerCase()}</Button>} />;

  const submit = () => {
    const problems = {
      ...(category ? {} : { category: 'Choose a category.' }),
      ...(notes.trim().length >= 10 ? {} : { notes: 'Describe what happened in 10 characters or more.' }),
    };
    if (!category || Object.keys(problems).length) { setErrs(problems); return; }
    const incId = `INC-${105 + s.incidents.length - 4}`;
    const rec = s.recordings.find((r) => r.student === lesson.student && !r.deletedAt);
    set((st) => ({
      ...st,
      incidents: [{
        id: incId, lesson: rec?.lesson ?? `L-${lesson.id.toUpperCase()}`, teacher: me.name, student: lesson.student, category, notes: notes.trim(),
        at: Date.now(), status: 'new', recordingId: rec?.id ?? '', threadId: undefined,
      }, ...st.incidents],
      emails: [{ id: uid('e'), to: 'admin@crown-english.example', subject: `High priority: ${category} reported by ${me.name}`, at: Date.now() }, ...st.emails],
    }));
    setSent(incId);
  };

  if (sent) {
    return (
      <Card>
        <Result icon={<SuccessArt title="Report sent" />} title={`Report ${sent} sent to the Crown English admin`} subTitle="The admin sees it now with a high-priority flag, with the recording of the lesson."
          extra={<Button type="primary" onClick={from.back}>Back to {from.label.toLowerCase()}</Button>} />
      </Card>
    );
  }
  return (
    <Flex vertical gap={24}>
      <PageHead back={{ label: from.label, onClick: from.back }} title="Report a student or a lesson" sub="Use this form for a safeguarding concern, a technical problem or bad behaviour. The admin reviews each report." />
      <Card title={<IconTitle icon={<FileTextOutlined />}>{`Lesson with ${lesson.student}, ${fmtDateTime(lesson.start)}`}</IconTitle>}>
        <Flex vertical gap={20}>
          <div style={{ maxWidth: 560 }}>
            <Field label="Category" required hint="The admin sorts the reports by category." error={errs.category}>
              <Select style={{ width: '100%' }} placeholder="Choose a category" value={category} onChange={(v) => { setCategory(v); setErrs({}); }} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
            </Field>
          </div>
          <Field label="Notes" required hint="What happened, and when in the lesson." htmlFor="rep-notes" error={errs.notes}>
            <Input.TextArea id="rep-notes" rows={5} showCount maxLength={1000} value={notes} onChange={(e) => { setNotes(e.target.value); setErrs({}); }} />
          </Field>
          <Flex className="action-bar" justify="flex-end" align="center" gap={12} wrap>
            <Typography.Text type="secondary">Sending notifies the admin at once with a high-priority flag.</Typography.Text>
            <Button onClick={from.back}>Cancel</Button>
            <Button type="primary" onClick={submit}>Send report to admin</Button>
          </Flex>
        </Flex>
      </Card>
    </Flex>
  );
}
