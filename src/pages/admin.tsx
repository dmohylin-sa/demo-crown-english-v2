import { useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  Alert, App as AntApp, Button, Card, Col, Flex, Input, InputNumber, Modal, Result, Row, Select, Space, Table, Tag, Tooltip, Typography,
  type TableColumnsType,
} from 'antd';
import {
  BookOutlined, CheckOutlined, DeleteOutlined, DownloadOutlined, ExclamationCircleFilled,
  FileProtectOutlined, FileTextOutlined, HistoryOutlined, LockOutlined, MailOutlined, MessageOutlined, PercentageOutlined,
  SolutionOutlined, TeamOutlined, UnlockOutlined, UploadOutlined, UserOutlined, VideoCameraOutlined, WarningOutlined,
} from '@ant-design/icons';
import { useParams } from 'react-router';
import { useDesign } from '../design/base/components/DesignProvider';
import ClampText from '../design/base/components/ClampText';
import DetailDrawer from '../design/base/components/DetailDrawer';
import FactList from '../design/base/components/FactList';
import FilterBar from '../design/base/components/FilterBar';
import ItemList, { type ListItem } from '../design/base/components/ItemList';
import MediaFrame from '../design/base/components/MediaFrame';
import MetricCard from '../design/base/components/MetricCard';
import PageHead from '../design/base/components/PageHead';
import PersonAvatar from '../design/base/components/PersonAvatar';
import StatusTag from '../design/base/components/StatusTag';
import TableCard from '../design/base/components/TableCard';
import Zone, { IconTitle } from '../design/base/components/Zone';
import {
  ADMIN, CATEGORIES, DOC_KINDS, LEVELS, LEVEL_LABEL, emailOf, fmtDate, fmtDateTime, fmtDay, missingDocs, photoOf, type CommissionChange, type Deck, type Incident,
  type IncidentStatus, type Level, type Recording, type Teacher, type TeacherDoc, type TeacherStatus, type UserRow,
} from '../data';
import { uid, useMarkSeen, useStore } from '../store';
import {
  ALERT_STATUS, DOC_ICON, DeckPreview, DocsBar, EmptyList, Field, HomeTop, INCIDENT_STATUS, KEPT, Person, PhoneRows, RecordingPlayer,
  USER_STATUS, VETTING_STATUS, completenessOf,
  selectFilter, useDateFilter, useFrom, useOpen, usePhone, useQuery, type Waiting,
} from '../ui';

const DAY = 86_400_000;
const rowLink = (go: () => void) => ({ onClick: go, tabIndex: 0, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter') go(); } });
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const pager = (one: string, many?: string) => ({ pageSize: 20, showSizeChanger: false, showTotal: (n: number) => count(n, one, many) });

function NotFound({ what, back, label }: { what: string; back: () => void; label: string }) {
  return <Result status="404" title={`This ${what} is not available`} extra={<Button type="primary" onClick={back}>Back to {label.toLowerCase()}</Button>} />;
}

/** A person on a record with the way to reach them (B17). */
const contact = (key: string, name: string, role: string, email?: string) => ({
  key, lead: <PersonAvatar name={name} src={photoOf(name)} size={32} />, title: name, meta: email ? `${role} - ${email}` : role,
  action: email ? <Tooltip title={`Write to ${email}`}><Button shape="circle" icon={<MailOutlined />} href={`mailto:${email}`} aria-label={`Email ${name}`} /></Tooltip> : undefined,
});

// ---- One chat message with its conversation: opened from an alert, the audit log or a report (B17) ----

function MessageDrawer({ msgId, onClose }: { msgId: string | null; onClose: () => void }) {
  const { s, set } = useStore();
  const { message } = AntApp.useApp();
  const thread = s.threads.find((t) => t.messages.some((m) => m.id === msgId));
  const msg = thread?.messages.find((m) => m.id === msgId);
  const alert = s.alerts.find((a) => a.msgId === msgId);
  const teacher = s.teachers.find((t) => t.id === thread?.teacherId)?.name ?? 'Teacher';
  const senderOf = (from: 'parent' | 'teacher') => (from === 'parent' ? thread?.parent ?? 'Parent' : teacher);
  // A handled alert closes its panel; the message offers the way back (B5).
  const review = () => {
    if (!alert) return;
    const apply = (reviewed: boolean) => set((st) => ({ ...st, alerts: st.alerts.map((x) => (x.id === alert.id ? { ...x, reviewed } : x)) }));
    const key = `alert-${alert.id}`;
    apply(true);
    onClose();
    message.success({ key, duration: 5, content: <>Alert about {alert.sender} marked as reviewed <Button type="link" size="small" onClick={() => { apply(false); message.destroy(key); }}>Undo</Button></> });
  };
  return (
    <DetailDrawer
      open={!!msg}
      onClose={onClose}
      title={msg ? `Message from ${senderOf(msg.from)}` : ''}
      subtitle={msg ? `To ${senderOf(msg.from === 'parent' ? 'teacher' : 'parent')} - ${fmtDateTime(msg.at)}` : undefined}
      status={alert ? <StatusTag status={alert.reviewed ? 'reviewed' : 'new'} map={ALERT_STATUS} /> : undefined}
      actions={alert ? [{ key: 'review', label: 'Mark reviewed', icon: <CheckOutlined />, primary: true, disabled: alert.reviewed, reason: 'This alert is already reviewed.', onClick: review }] : undefined}
    >
      {msg && thread ? (
        <Flex vertical gap={16}>
          {msg.flag ? <Alert type="warning" showIcon title={`${msg.flag} found in this message`} description="The system checks each message for phone numbers, email addresses and payment links." /> : null}
          <Zone title="Conversation" icon={<MessageOutlined />} extra={<span className="section-desc">Dashboard chat, read-only</span>}>
            <ItemList variant="cards" label="Conversation"
              items={thread.messages.map((m) => ({
                key: m.id,
                lead: <PersonAvatar name={senderOf(m.from)} src={photoOf(senderOf(m.from))} size={32} />,
                title: m.flag ? <mark className="flag">{m.text}</mark> : m.text,
                meta: `${senderOf(m.from)} - ${fmtDateTime(m.at)}`,
                extra: m.flag ? <Tag color="warning">{m.flag}</Tag> : undefined,
                selected: m.id === msg.id,
              }))} />
          </Zone>
        </Flex>
      ) : null}
    </DetailDrawer>
  );
}

/** The applications in the queue and on the home page: the same columns in both (UX24). */
const APPLICATION_COLUMNS: TableColumnsType<Teacher> = [
  { title: 'Teacher', dataIndex: 'name', width: 300, render: (v: string, t) => <Person name={v} sub={t.headline} photo={t.photo} /> },
  { title: 'Signed up', dataIndex: 'signedUp', width: 150, responsive: ['md'], defaultSortOrder: 'ascend', sorter: (a, b) => a.signedUp - b.signedUp, render: (v: number) => fmtDate(v) },
  { title: 'Completeness', key: 'docs', width: 230, responsive: ['md'], sorter: (a, b) => a.docs.length - b.docs.length, render: (_, t) => <DocsBar teacher={t} /> },
  { title: 'Status', dataIndex: 'status', width: 180, render: (v: string) => <StatusTag status={v} map={VETTING_STATUS} /> },
];
const applicationRow = (t: Teacher, onClick: () => void): ListItem => ({
  key: t.id, lead: <PersonAvatar name={t.name} src={t.photo} size={32} />, title: t.name, meta: `Signed up ${fmtDate(t.signedUp)} - ${completenessOf(t)}`,
  extra: <StatusTag status={t.status} map={VETTING_STATUS} />, onClick,
});
const byWait = (a: Teacher, b: Teacher) => a.signedUp - b.signedUp;

export function AdminHome() {
  const { s } = useStore();
  const phone = usePhone();
  const open = useOpen('Home', '/admin');
  const [msgId, setMsgId] = useState<string | null>(null);
  const queue = s.teachers.filter((t) => t.status === 'pending').sort(byWait);
  // A safeguarding concern goes before every other new report, then the one that waits longest.
  const reports = s.incidents.filter((i) => i.status === 'new').sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.at - b.at);
  const running = s.incidents.filter((i) => i.status === 'pending' || i.status === 'escalated').length;
  const alerts = s.alerts.filter((a) => !a.reviewed).sort((a, b) => a.at - b.at);
  const ready = queue.filter((t) => !missingDocs(t).length);

  // Safeguarding first, then the application that waits longest with every required document (UX47, B11).
  const waiting: Waiting[] = [];
  if (reports.length) waiting.push({
    key: 'reports', icon: <WarningOutlined />, tone: 'error', story: 'WBS 141, Incident Report Investigation; WBS 97, Post-Session Safeguarding Report; WBS 140, Omni-Channel Chat Audit (the alerts)',
    headline: reports.length === 1 ? '1 new report waits for a review' : `${reports.length} new reports wait for a review`,
    detail: `${reports[0].category} about ${reports[0].student}, reported by ${reports[0].teacher} on ${fmtDateTime(reports[0].at)}.`,
    button: { label: reports.length === 1 ? 'Review report' : 'Review the first', onClick: () => open(`/admin/incidents/${reports[0].id}`) },
  });
  if (alerts.length) waiting.push({
    key: 'alerts', icon: <MessageOutlined />, tone: 'warning', story: 'WBS 140, Omni-Channel Chat Audit',
    headline: alerts.length === 1 ? '1 chat alert waits for a review' : `${alerts.length} chat alerts wait for a review`,
    detail: `${alerts[0].kind} in a message from ${alerts[0].sender} on ${fmtDateTime(alerts[0].at)}.`,
    title: `${alerts[0].kind} in a chat message`, meta: `From ${alerts[0].sender}, ${fmtDateTime(alerts[0].at)}`,
    button: { label: 'Open message', onClick: () => setMsgId(alerts[0].msgId) },
  });
  if (queue.length) {
    const first = ready[0] ?? queue[0];
    waiting.push({
      key: 'applications', icon: <SolutionOutlined />, tone: 'primary', story: 'WBS 116, Review Application Queue; WBS 119, Execute Approval Decision',
      headline: ready.length === 1 ? '1 application is ready for a decision' : ready.length ? `${ready.length} applications are ready for a decision` : 'Teacher applications miss a document',
      detail: `${first.name} waits longest. ${completenessOf(first)}, signed up ${fmtDate(first.signedUp)}.`,
      title: ready.length ? `${first.name} waits for a decision` : `${first.name} has not sent every document`, meta: `${completenessOf(first)}, signed up ${fmtDate(first.signedUp)}`,
      button: { label: 'Review application', onClick: () => open(`/admin/vetting/${first.id}`) },
    });
  }
  // The number the spotlight already says is not repeated beside it.
  const facts = [
    { key: 'reports', label: 'New reports', value: reports.length, note: 'Sent after a lesson' },
    { key: 'alerts', label: 'New chat alerts', value: alerts.length, note: 'Found in messages' },
    { key: 'running', label: 'Open investigations', value: running, note: 'Pending or escalated' },
  ].filter((f) => f.key !== waiting[0]?.key);

  return (
    <Flex vertical gap={24}>
      <HomeTop page="Home" waiting={waiting} facts={facts} idle={{
        story: 'WBS 141, Incident Report Investigation; WBS 138, Global Recording Access',
        headline: 'Nothing new waits for you today', detail: 'There are no new reports, chat alerts or teacher applications.',
        button: running
          ? { label: 'Continue investigations', icon: <WarningOutlined />, onClick: () => open('/admin/incidents') }
          : { label: 'Open recordings', icon: <VideoCameraOutlined />, onClick: () => open('/admin/recordings') },
      }} />
      {/* The table stands under other blocks of the home, so it takes its natural height and the page scrolls as one. */}
      <TableCard fill={false} title={<IconTitle icon={<SolutionOutlined />}>Applications, the longest wait first</IconTitle>} extra={<Button type="link" onClick={() => open('/admin/vetting')}>All applications</Button>}>
        {(scroll) => (phone ? (
          <PhoneRows total={count(queue.length, 'application')} empty="No application waits for a review." items={queue.map((t) => applicationRow(t, () => open(`/admin/vetting/${t.id}`)))} />
        ) : (
          <Table<Teacher> rowKey="id" scroll={scroll} pagination={pager('application')} dataSource={queue} columns={APPLICATION_COLUMNS}
            rowClassName={() => 'is-clickable'} onRow={(t) => rowLink(() => open(`/admin/vetting/${t.id}`))}
            locale={{ emptyText: 'No application waits for a review.' }} />
        ))}
      </TableCard>
      <MessageDrawer msgId={msgId} onClose={() => setMsgId(null)} />
    </Flex>
  );
}

export function Vetting() {
  const { s } = useStore();
  const q = useQuery();
  const phone = usePhone();
  const open = useOpen('Teacher vetting', '/admin/vetting');
  const dates = useDateFilter(q, 'Signed up', 'When the teacher signed up.');
  const tab = q.get('tab') ?? 'pending';
  const status = q.get('status');
  const inTab = (t: Teacher, key: string) => (key === 'pending' ? t.status === 'pending' || t.status === 'changes' : t.status === 'approved' || t.status === 'rejected');
  const all = s.teachers.filter((t) => inTab(t, tab));
  const rows = all.filter((t) => `${t.name} ${t.headline}`.toLowerCase().includes(q.text('q'))).filter((t) => (!status || t.status === status) && dates.test(t.signedUp));
  useMarkSeen(s.teachers.filter((t) => t.status === 'pending').map((t) => `vet:${t.id}`));
  return (
    <Flex vertical gap={24}>
      <PageHead title="Teacher vetting" sub="Review each application before the teacher appears to parents. Open a row to see the documents." />
      <TableCard
        tabList={[
          { key: 'pending', label: `To review (${s.teachers.filter((t) => inTab(t, 'pending')).length})` },
          { key: 'done', label: `Decided (${s.teachers.filter((t) => inTab(t, 'done')).length})` },
        ]}
        activeTabKey={tab}
        onTabChange={(k) => q.set({ tab: k === 'pending' ? undefined : k, status: undefined })}
        toolbar={
          <FilterBar
            search={{ value: q.get('q') ?? '', onSearch: (v) => q.set({ q: v }), placeholder: 'Search teachers' }}
            filters={[
              selectFilter(q, 'status', 'Status', 'Where the application is now.', (tab === 'pending' ? ['pending', 'changes'] : ['approved', 'rejected']).map((k) => ({ value: k, label: String(VETTING_STATUS[k as TeacherStatus].label) }))),
              dates.filter,
            ]}
            onClear={() => q.set({ q: undefined, status: undefined, from: undefined, to: undefined })}
          />
        }
      >
        {(scroll) => (phone ? (
          <PhoneRows total={count(rows.length, 'application')} empty={<EmptyList what="applications" filtered={rows.length !== all.length} />}
            items={[...rows].sort(byWait).map((t) => applicationRow(t, () => open(`/admin/vetting/${t.id}`)))} />
        ) : (
          <Table<Teacher>
            rowKey="id"
            scroll={scroll}
            pagination={pager('application')}
            dataSource={rows}
            rowClassName={() => 'is-clickable'}
            onRow={(t) => rowLink(() => open(`/admin/vetting/${t.id}`))}
            locale={{ emptyText: <EmptyList what="applications" filtered={rows.length !== all.length} /> }}
            columns={APPLICATION_COLUMNS}
          />
        ))}
      </TableCard>
    </Flex>
  );
}

const FEEDBACK = ['Please re-upload a clearer photo ID.', 'Your DBS certificate is older than 3 years. Please upload a new one.', 'Please add a teaching certificate.'];

/** A page of the uploaded document on a stage (UX42): a mock of the file, opened on the page and in full screen. */
function DocPage({ doc, teacher }: { doc: TeacherDoc; teacher: Teacher }) {
  const facts: Record<TeacherDoc['kind'], { head: string; rows: [string, string][] }> = {
    'DBS certificate': { head: 'Enhanced DBS Certificate', rows: [['Name', teacher.name], ['Date of issue', fmtDay(teacher.signedUp - 200 * DAY)], ['Certificate number', '001 623 884 512'], ['Workforce', 'Child workforce']] },
    'Photo ID': { head: 'Passport - United Kingdom', rows: [['Name', teacher.name], ['Nationality', 'British citizen'], ['Document number', '533 401 772'], ['Date of expiry', fmtDay(teacher.signedUp + 1500 * DAY)]] },
    'Teaching certificate': { head: 'Certificate in Teaching English', rows: [['Awarded to', teacher.name], ['Qualification', teacher.quals[1] ?? teacher.quals[0] ?? 'Teaching certificate'], ['Awarded', fmtDay(teacher.signedUp - 900 * DAY)]] },
  };
  const f = facts[doc.kind];
  // On a phone the page stands upright, so its text keeps clear of the two labels.
  const phone = usePhone();
  return (
    <MediaFrame tone="light" ratio={phone ? '4 / 5' : '4 / 3'} fullscreen label={`${doc.kind} - ${doc.file}`} badge="Opened through a one-time link">
      <div className="doc-page">
        <FileProtectOutlined className="doc-page-mark" />
        <strong className="doc-page-head">{f.head}</strong>
        <FactList items={f.rows.map(([label, value]) => ({ label, value }))} />
      </div>
    </MediaFrame>
  );
}

export function VettingDetail() {
  const { id } = useParams();
  const { s, set } = useStore();
  const { gap } = useDesign();
  const { message } = AntApp.useApp();
  const from = useFrom({ path: '/admin/vetting', label: 'Teacher vetting', nav: '/admin/vetting' });
  const t = s.teachers.find((x) => x.id === id);
  const [docKind, setDocKind] = useState<TeacherDoc['kind']>();
  const [dlg, setDlg] = useState<'changes' | 'reject' | null>(null);
  const [text, setText] = useState('');
  if (!t) return <NotFound what="application" back={from.back} label={from.label} />;

  const decide = (status: TeacherStatus, feedback?: string) => {
    const before = { status: t.status, feedback: t.feedback };
    const apply = (st: TeacherStatus, fb?: string) => set((x) => ({
      ...x,
      teachers: x.teachers.map((y) => (y.id === t.id ? { ...y, status: st, feedback: fb } : y)),
      users: x.users.map((u) => (u.name === t.name && u.role === 'Teacher' ? { ...u, status: st === 'approved' ? 'Active' : 'Pending' } : u)),
    }));
    apply(status, feedback);
    set((x) => ({ ...x, emails: [{ id: uid('e'), to: emailOf(t.name), subject: status === 'approved' ? 'Your Crown English profile is approved' : status === 'changes' ? 'Crown English asks you to update your application' : 'About your Crown English application', at: Date.now() }, ...x.emails] }));
    const label = status === 'approved' ? 'approved and now visible to parents' : status === 'changes' ? 'sent back with your feedback' : 'rejected';
    const key = `vet-${t.id}`;
    message.success({ key, duration: 5, content: <>{t.name} {label}. We emailed the teacher. <Button type="link" size="small" onClick={() => { apply(before.status, before.feedback); message.destroy(key); }}>Undo</Button></> });
    setDlg(null); setText('');
    from.back();
  };

  const current = t.docs.find((d) => d.kind === docKind) ?? t.docs[0];
  const missing = missingDocs(t);
  const open = t.status === 'pending' || t.status === 'changes';
  const ask = (template: string) => { setText(template); setDlg('changes'); };

  return (
    <Flex vertical gap={24}>
      <PageHead back={{ label: from.label, onClick: from.back }} title={t.name} status={<StatusTag status={t.status} map={VETTING_STATUS} />} sub={t.headline} />
      <Row gutter={[gap, gap]} align="top">
        <Col xs={24} lg={15}>
          <Flex vertical gap={gap}>
            <Card title={<IconTitle icon={<FileProtectOutlined />}>{current ? current.kind : 'Documents'}</IconTitle>}
              extra={current ? <Button icon={<DownloadOutlined />} onClick={() => message.success(`${current.file} downloaded. The download is written to the access log.`)}>Download</Button> : null}>
              {current ? <DocPage doc={current} teacher={t} /> : <Typography.Text type="secondary">The teacher uploaded no documents yet. Ask for them with "Request changes".</Typography.Text>}
            </Card>
            <Card>
              <Zone title="About the teacher" icon={<UserOutlined />}>
                <Typography.Paragraph style={{ maxWidth: '75ch', margin: 0 }}>{t.bio}</Typography.Paragraph>
              </Zone>
              <Zone title="Qualifications" icon={<SolutionOutlined />}>
                {t.quals.length ? <div className="tag-row">{t.quals.map((x) => <Tag key={x}>{x}</Tag>)}</div> : <Typography.Text type="secondary">None listed.</Typography.Text>}
              </Zone>
            </Card>
          </Flex>
        </Col>
        <Col xs={24} lg={9}>
          <Card>
            <Zone title="Next step" icon={<ExclamationCircleFilled />}>
              <Flex vertical gap={10}>
                <Typography.Text>
                  {!open ? (t.status === 'approved' ? 'Nothing left to do. Parents can see and book this teacher.' : 'Nothing left to do. The application is rejected and the profile stays hidden.')
                    : missing.length ? `${missing.join(' and ')} ${missing.length === 1 ? 'is' : 'are'} missing. Ask the teacher for ${missing.length === 1 ? 'it' : 'them'} before you approve.`
                    : t.status === 'changes' ? 'You asked for changes. Check the documents again, then approve or reject.'
                    : 'Check each document, then approve, ask for changes or reject.'}
                </Typography.Text>
                {t.feedback ? <Alert type="info" showIcon title="Feedback sent to the teacher" description={t.feedback} /> : null}
                {open ? (
                  // The same three decisions on every application: the one a rule blocks stays, off, with the reason (B21).
                  <Flex gap={8} wrap>
                    <Tooltip title={missing.length ? `${missing.join(' and ')} ${missing.length === 1 ? 'is' : 'are'} missing.` : undefined}>
                      <span className="stage-btn"><Button type={missing.length ? 'default' : 'primary'} disabled={missing.length > 0} icon={<CheckOutlined />} onClick={() => decide('approved')}>Approve</Button></span>
                    </Tooltip>
                    <Button type={missing.length ? 'primary' : 'default'} onClick={() => ask(missing.length ? `Please upload your ${missing.join(' and your ')}.` : FEEDBACK[0])}>Request changes</Button>
                    <Button danger onClick={() => { setText(''); setDlg('reject'); }}>Reject</Button>
                  </Flex>
                ) : null}
              </Flex>
            </Zone>
            <Zone title="Documents" icon={<FileTextOutlined />} extra={<span className="section-desc">{t.docs.length} of {DOC_KINDS.length} uploaded</span>}>
              <ItemList variant="cards" label="Documents"
                items={DOC_KINDS.map((k) => {
                  const doc = t.docs.find((d) => d.kind === k.kind);
                  return {
                    key: k.kind,
                    icon: DOC_ICON[k.kind],
                    tone: doc ? 'success' as const : k.required ? 'warning' as const : 'default' as const,
                    title: k.kind,
                    meta: doc ? doc.file : k.required ? 'Required, not uploaded' : 'Optional, not uploaded',
                    selected: !!doc && doc.kind === current?.kind,
                    action: doc ? <Button disabled={doc.kind === current?.kind} onClick={() => setDocKind(doc.kind)}>{doc.kind === current?.kind ? 'Open now' : 'Open'}</Button> : undefined,
                  };
                })} />
            </Zone>
            <Zone title="Teacher" icon={<TeamOutlined />}>
              <ItemList items={[contact('t', t.name, 'Applicant', emailOf(t.name))]} />
            </Zone>
            <Zone title="Details" icon={<FileTextOutlined />}>
              <FactList items={[{ label: 'Signed up', value: fmtDate(t.signedUp) }, { label: 'Profile complete', value: `${t.completeness}%` }]} />
            </Zone>
          </Card>
        </Col>
      </Row>
      <Modal title={dlg === 'reject' ? `Reject ${t.name}?` : `Request changes from ${t.name}`} open={!!dlg} onCancel={() => setDlg(null)}
        okText={dlg === 'reject' ? 'Reject application' : 'Send feedback'} okButtonProps={{ danger: dlg === 'reject', disabled: dlg === 'changes' && !text.trim() }}
        onOk={() => decide(dlg === 'reject' ? 'rejected' : 'changes', text.trim() || undefined)}>
        <Flex vertical gap={16}>
          {dlg === 'reject' ? <Typography.Text>The teacher gets an email and the profile stays hidden from parents.</Typography.Text> : (
            <Field label="Template" hint="Start from a common request." optional>
              <Select style={{ width: '100%' }} value={FEEDBACK.includes(text) ? text : undefined} placeholder="Choose a template" onChange={setText} options={FEEDBACK.map((f) => ({ value: f, label: f }))} />
            </Field>
          )}
          <Field label={dlg === 'reject' ? 'Reason' : 'Feedback'} required={dlg === 'changes'} optional={dlg === 'reject'} hint="The teacher reads this text in the email and on the status page." htmlFor="vet-text">
            <Input.TextArea id="vet-text" rows={3} placeholder="e.g. Please re-upload a clearer photo ID." value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
        </Flex>
      </Modal>
    </Flex>
  );
}

const rank: Record<IncidentStatus, number> = { new: 0, escalated: 1, pending: 2, resolved: 3 };

export function Incidents() {
  const { s } = useStore();
  const q = useQuery();
  const phone = usePhone();
  const open = useOpen('Incidents', '/admin/incidents');
  const dates = useDateFilter(q, 'Reported', 'When the teacher sent the report.');
  const status = q.get('status');
  const category = q.get('category');
  const rows = [...s.incidents]
    .filter((i) => `${i.id} ${i.teacher} ${i.student} ${i.lesson}`.toLowerCase().includes(q.text('q')))
    .filter((i) => (!status || i.status === status) && (!category || i.category === category) && dates.test(i.at))
    .sort((a, b) => rank[a.status] - rank[b.status] || b.at - a.at);
  useMarkSeen(s.incidents.filter((i) => i.status === 'new').map((i) => `inc:${i.id}`));
  return (
    <Flex vertical gap={24}>
      <PageHead title="Incidents" sub="Reports that teachers send after a lesson. New reports are on top." />
      <TableCard
        title={<IconTitle icon={<WarningOutlined />}>Reported lessons</IconTitle>}
        toolbar={
          <FilterBar
            search={{ value: q.get('q') ?? '', onSearch: (v) => q.set({ q: v }), placeholder: 'Search reports' }}
            filters={[
              selectFilter(q, 'status', 'Status', 'Where the report is now.', (Object.keys(INCIDENT_STATUS) as IncidentStatus[]).map((k) => ({ value: k, label: INCIDENT_STATUS[k].label }))),
              selectFilter(q, 'category', 'Category', 'What the teacher reported.', CATEGORIES),
              dates.filter,
            ]}
            onClear={() => q.set({ q: undefined, status: undefined, category: undefined, from: undefined, to: undefined })}
          />
        }
      >
        {(scroll) => (phone ? (
          <PhoneRows total={count(rows.length, 'report')} empty={<EmptyList what="reports" filtered={rows.length !== s.incidents.length} />}
            items={rows.map((i) => ({
              key: i.id, icon: <WarningOutlined />, tone: i.status === 'new' ? 'error' as const : i.status === 'resolved' ? 'success' as const : i.status === 'escalated' ? 'warning' as const : 'primary' as const,
              title: i.category, meta: `${i.id} - ${i.student} - ${fmtDate(i.at)}`, extra: <StatusTag status={i.status} map={INCIDENT_STATUS} />, onClick: () => open(`/admin/incidents/${i.id}`),
            }))} />
        ) : (
          <Table<Incident>
            rowKey="id"
            scroll={scroll}
            pagination={pager('report')}
            dataSource={rows}
            rowClassName={() => 'is-clickable'}
            onRow={(i) => rowLink(() => open(`/admin/incidents/${i.id}`))}
            locale={{ emptyText: <EmptyList what="reports" filtered={rows.length !== s.incidents.length} /> }}
            // The widths add up to less than the card, so no status is cut on a wide screen, where the lesson has a column too.
            columns={[
              { title: 'Report', dataIndex: 'id', width: 90, responsive: ['md'], render: (v: string) => <Typography.Text strong>{v}</Typography.Text> },
              { title: 'Category', dataIndex: 'category', width: 190 },
              { title: 'Student', dataIndex: 'student', width: 210, responsive: ['md'], render: (v: string) => <Person name={v} /> },
              { title: 'Teacher', dataIndex: 'teacher', width: 195, responsive: ['md'], render: (v: string) => <Person name={v} /> },
              { title: 'Lesson', dataIndex: 'lesson', width: 88, responsive: ['xxl'] },
              { title: 'Reported', dataIndex: 'at', width: 127, responsive: ['md'], sorter: (a, b) => a.at - b.at, render: (v: number) => fmtDate(v) },
              { title: 'Status', dataIndex: 'status', width: 185, render: (v: string) => <StatusTag status={v} map={INCIDENT_STATUS} /> },
            ]}
          />
        ))}
      </TableCard>
    </Flex>
  );
}

export function IncidentDetail() {
  const { id } = useParams();
  const { s, set } = useStore();
  const { gap } = useDesign();
  const { message } = AntApp.useApp();
  const from = useFrom({ path: '/admin/incidents', label: 'Incidents', nav: '/admin/incidents' });
  const inc = s.incidents.find((i) => i.id === id);
  const open = useOpen(inc?.id ?? 'Report', from.nav);
  const [msgId, setMsgId] = useState<string | null>(null);
  if (!inc) return <NotFound what="report" back={from.back} label={from.label} />;
  const thread = s.threads.find((t) => t.id === inc.threadId);
  const rec = s.recordings.find((r) => r.id === inc.recordingId && !r.deletedAt);
  const teacherOf = (tid: string) => s.teachers.find((t) => t.id === tid)?.name ?? 'Teacher';
  const student = s.users.find((u) => u.name === inc.student);
  const parent = s.users.find((u) => u.id === student?.parentId);

  const setStatus = (status: IncidentStatus) => {
    const before = inc.status;
    const apply = (v: IncidentStatus) => set((st) => ({ ...st, incidents: st.incidents.map((i) => (i.id === inc.id ? { ...i, status: v } : i)) }));
    apply(status);
    const key = `inc-${inc.id}`;
    message.success({ key, duration: 5, content: <>{inc.id} set to {INCIDENT_STATUS[status].label} <Button type="link" size="small" onClick={() => { apply(before); message.destroy(key); }}>Undo</Button></> });
  };
  // A status changes through the button that names the next step, not through a status field (B17).
  const step: Record<IncidentStatus, { line: string; buttons: ReactNode }> = {
    new: { line: 'Watch the recording and read the chat, then start the investigation.', buttons: <><Button type="primary" onClick={() => setStatus('pending')}>Start investigation</Button><Button onClick={() => setStatus('escalated')}>Escalate</Button><Button onClick={() => setStatus('resolved')}>Resolve</Button></> },
    pending: { line: 'The investigation is open. Contact the people involved, then resolve or escalate the report.', buttons: <><Button type="primary" onClick={() => setStatus('resolved')}>Resolve report</Button><Button onClick={() => setStatus('escalated')}>Escalate</Button></> },
    escalated: { line: 'The report is escalated. Resolve it when the case is closed.', buttons: <><Button type="primary" onClick={() => setStatus('resolved')}>Resolve report</Button><Button onClick={() => setStatus('pending')}>Back to investigation</Button></> },
    resolved: { line: 'Nothing left to do. The report is resolved.', buttons: <Button onClick={() => setStatus('pending')}>Reopen</Button> },
  };

  return (
    <Flex vertical gap={24}>
      <PageHead back={{ label: from.label, onClick: from.back }} title={inc.id} status={<StatusTag status={inc.status} map={INCIDENT_STATUS} />} sub={`${inc.category} - reported by ${inc.teacher} on ${fmtDateTime(inc.at)}`} />
      <Row gutter={[gap, gap]} align="top">
        <Col xs={24} lg={15}>
          <Flex vertical gap={gap}>
            <Card title={<IconTitle icon={<VideoCameraOutlined />}>Recording of the lesson</IconTitle>}
              extra={rec ? <Button type="link" onClick={() => open(`/admin/recordings/${rec.id}`)}>Open {rec.id}</Button> : null}>
              {rec ? <RecordingPlayer rec={rec} /> : <Typography.Text type="secondary">No recording is linked to this report.</Typography.Text>}
            </Card>
            <Card title={<IconTitle icon={<MessageOutlined />}>Chat between the parent and the teacher</IconTitle>} extra={<span className="section-desc">Read-only</span>}>
              <ItemList label="Chat history" empty="This teacher and this parent have no chat messages."
                items={(thread?.messages ?? []).map((m) => {
                  const sender = m.from === 'parent' ? thread!.parent : teacherOf(thread!.teacherId);
                  return {
                    key: m.id, lead: <PersonAvatar name={sender} src={photoOf(sender)} size={32} />, title: m.flag ? <mark className="flag">{m.text}</mark> : m.text, meta: `${sender} - ${fmtDateTime(m.at)}`,
                    extra: m.flag ? <Tag color="warning">{m.flag}</Tag> : undefined,
                    action: m.flag ? <Button onClick={() => setMsgId(m.id)}>Open</Button> : undefined,
                  };
                })} />
            </Card>
          </Flex>
        </Col>
        <Col xs={24} lg={9}>
          <Card>
            <Zone title="Next step" icon={<ExclamationCircleFilled />}>
              <Flex vertical gap={10}>
                <Typography.Text>{step[inc.status].line}</Typography.Text>
                <Flex gap={8} wrap>{step[inc.status].buttons}</Flex>
              </Flex>
            </Zone>
            <Zone title="Comment of the teacher" icon={<MessageOutlined />}>
              <Typography.Paragraph style={{ margin: 0 }}>{inc.notes}</Typography.Paragraph>
            </Zone>
            <Zone title="People" icon={<TeamOutlined />}>
              <ItemList items={[
                contact('t', inc.teacher, 'Teacher', emailOf(inc.teacher)),
                ...(parent ? [contact('p', parent.name, `Parent of ${inc.student}`, parent.email)] : []),
                contact('s', inc.student, 'Student'),
              ]} />
            </Zone>
            <Zone title="Details" icon={<FileTextOutlined />}>
              <FactList items={[{ label: 'Category', value: inc.category }, { label: 'Lesson', value: inc.lesson }, { label: 'Reported', value: fmtDateTime(inc.at) }]} />
            </Zone>
          </Card>
        </Col>
      </Row>
      <MessageDrawer msgId={msgId} onClose={() => setMsgId(null)} />
    </Flex>
  );
}

type ChatRow = { id: string; at: number; sender: string; to: string; text: string; flag?: string; status?: 'new' | 'reviewed' };

export function ChatAudit() {
  const { s } = useStore();
  const q = useQuery();
  const phone = usePhone();
  const dates = useDateFilter(q, 'Sent', 'When the message was sent.');
  const [msgId, setMsgId] = useState<string | null>(null);
  const tab = q.get('tab') ?? 'dashboard';
  const sender = q.get('sender');
  const flag = q.get('flag');
  const nameOf = (tid: string) => s.teachers.find((t) => t.id === tid)?.name ?? 'Teacher';
  const idOf = (name: string) => s.users.find((u) => u.name === name)?.id ?? '';
  const statusOf = (msg: string) => { const a = s.alerts.find((x) => x.msgId === msg); return a ? (a.reviewed ? 'reviewed' as const : 'new' as const) : undefined; };
  const log: ChatRow[] = s.threads.flatMap((t) => t.messages.map((m) => ({
    id: m.id, at: m.at, text: m.text, flag: m.flag, status: statusOf(m.id),
    sender: m.from === 'parent' ? t.parent : nameOf(t.teacherId), to: m.from === 'parent' ? nameOf(t.teacherId) : t.parent,
  })));
  const all = tab === 'alerts' ? log.filter((m) => m.status) : tab === 'classroom' ? [] : log;
  const rows = all
    .filter((m) => `${m.sender} ${m.to} ${m.text}`.toLowerCase().includes(q.text('q')))
    .filter((m) => (!sender || m.sender === sender) && (!flag || m.flag === flag) && dates.test(m.at))
    .sort((a, b) => (tab === 'alerts' ? Number(a.status === 'reviewed') - Number(b.status === 'reviewed') : 0) || b.at - a.at);
  const fresh = s.alerts.filter((a) => !a.reviewed).length;
  useMarkSeen(s.alerts.filter((a) => !a.reviewed).map((a) => `alert:${a.id}`));

  return (
    <Flex vertical gap={24}>
      <PageHead title="Chat audit" sub="Read every chat between parents and teachers. The system checks each message for phone numbers, email addresses and payment links." />
      <TableCard
        tabList={[
          { key: 'dashboard', label: 'Dashboard chat' },
          { key: 'classroom', label: 'Classroom chat' },
          { key: 'alerts', label: `Detection alerts (${fresh})` },
        ]}
        activeTabKey={tab}
        onTabChange={(k) => q.set({ tab: k === 'dashboard' ? undefined : k })}
        note="Read-only log. Open a row to see the message in its conversation."
        toolbar={
          <FilterBar
            search={{ value: q.get('q') ?? '', onSearch: (v) => q.set({ q: v }), placeholder: 'Search sender or text' }}
            filters={[
              selectFilter(q, 'sender', 'Sender', 'Messages of one person.', [...new Set(log.map((m) => m.sender))].sort()),
              selectFilter(q, 'flag', 'Flag', 'What the system found.', [...new Set(log.flatMap((m) => (m.flag ? [m.flag] : [])))].sort()),
              dates.filter,
            ]}
            onClear={() => q.set({ q: undefined, sender: undefined, flag: undefined, from: undefined, to: undefined })}
          />
        }
      >
        {(scroll) => (phone ? (
          <PhoneRows total={count(rows.length, 'message')}
            empty={tab === 'classroom' && rows.length === all.length ? 'No classroom chat messages.' : <EmptyList what="messages" filtered={rows.length !== all.length} />}
            items={rows.map((m) => ({
              key: m.id, lead: <PersonAvatar name={m.sender} src={photoOf(m.sender)} size={32} />, title: m.flag ? <mark className="flag">{m.text}</mark> : m.text, meta: `${m.sender} to ${m.to} - ${fmtDateTime(m.at)}`,
              extra: m.status ? <StatusTag status={m.status} map={ALERT_STATUS} /> : m.flag ? <Tag color="warning">{m.flag}</Tag> : undefined, onClick: () => setMsgId(m.id),
            }))} />
        ) : (
          <Table<ChatRow>
            rowKey="id"
            scroll={scroll}
            pagination={pager('message')}
            dataSource={rows}
            rowClassName={() => 'is-clickable'}
            onRow={(m) => rowLink(() => setMsgId(m.id))}
            locale={{ emptyText: tab === 'classroom' && rows.length === all.length ? 'No classroom chat messages.' : <EmptyList what="messages" filtered={rows.length !== all.length} /> }}
            columns={[
              { title: 'Sent', dataIndex: 'at', width: 170, responsive: ['md'], sorter: (a, b) => a.at - b.at, render: (v: number) => fmtDateTime(v) },
              { title: 'Sender', dataIndex: 'sender', width: 230, render: (v: string, m) => <Person name={v} sub={`${idOf(v) ? `${idOf(v)} - ` : ''}to ${m.to}`} /> },
              { title: 'Message', dataIndex: 'text', width: 420, render: (v: string, m) => <div className="cell-text">{m.flag ? <mark className="flag">{v}</mark> : v}</div> },
              { title: 'Flag', dataIndex: 'flag', width: 150, responsive: ['md'], render: (v?: string) => (v ? <Tag color="warning">{v}</Tag> : '-') },
              { title: 'Alert', dataIndex: 'status', width: 120, render: (v?: string) => (v ? <StatusTag status={v} map={ALERT_STATUS} /> : '-') },
            ]}
          />
        ))}
      </TableCard>
      <MessageDrawer msgId={msgId} onClose={() => setMsgId(null)} />
    </Flex>
  );
}

export function Recordings() {
  const { s } = useStore();
  const q = useQuery();
  const phone = usePhone();
  const open = useOpen('Recordings', '/admin/recordings');
  const dates = useDateFilter(q, 'Lesson date', 'When the lesson took place.');
  const tab = q.get('tab') ?? 'vault';
  const teacher = q.get('teacher');
  const storage = q.get('storage');
  const all = s.recordings.filter((r) => (tab === 'log' ? !!r.deletedAt : !r.deletedAt));
  const rows = all
    .filter((r) => `${r.id} ${r.lesson} ${r.teacher} ${r.student}`.toLowerCase().includes(q.text('q')))
    .filter((r) => (!teacher || r.teacher === teacher) && (!storage || (storage === 'locked') === r.locked) && dates.test(r.at));
  return (
    <Flex vertical gap={24}>
      <PageHead title="Recordings" sub="Every lesson is recorded. A recording is deleted after 30 days unless you lock it." />
      <TableCard
        tabList={[
          { key: 'vault', label: `Recordings (${s.recordings.filter((r) => !r.deletedAt).length})` },
          { key: 'log', label: 'Deletion log' },
        ]}
        activeTabKey={tab}
        onTabChange={(k) => q.set({ tab: k === 'vault' ? undefined : k, storage: undefined })}
        note={tab === 'log' ? 'Read-only log of the recordings the system deleted after 30 days.' : 'Open a row to play the recording.'}
        toolbar={
          <FilterBar
            search={{ value: q.get('q') ?? '', onSearch: (v) => q.set({ q: v }), placeholder: 'Search recordings' }}
            filters={[
              selectFilter(q, 'teacher', 'Teacher', 'Lessons of one teacher.', [...new Set(s.recordings.map((r) => r.teacher))].sort()),
              ...(tab === 'vault' ? [selectFilter(q, 'storage', 'Storage', 'Locked, or deleted after 30 days.', [{ value: 'locked', label: 'Locked' }, { value: 'timed', label: 'Deletes after 30 days' }])] : []),
              dates.filter,
            ]}
            onClear={() => q.set({ q: undefined, teacher: undefined, storage: undefined, from: undefined, to: undefined })}
          />
        }
      >
        {(scroll) => (phone ? (
          <PhoneRows total={count(rows.length, 'recording')} empty={<EmptyList what="recordings" filtered={rows.length !== all.length} />}
            items={[...rows].sort((a, b) => b.at - a.at).map((r) => ({
              key: r.id, icon: <VideoCameraOutlined />, tone: r.locked ? 'primary' as const : 'default' as const, title: `${r.id} - ${r.student}`, meta: `${r.teacher} - ${fmtDateTime(r.at)}`,
              extra: r.deletedAt ? <span className="key-fact">Deleted {fmtDate(r.deletedAt)}</span> : r.locked ? <StatusTag status="locked" map={KEPT} /> : <span className="key-fact">Deletes {fmtDate(r.at + 30 * DAY)}</span>,
              onClick: tab === 'vault' ? () => open(`/admin/recordings/${r.id}`) : undefined,
            }))} />
        ) : (
          <Table<Recording>
            rowKey="id"
            scroll={scroll}
            pagination={pager('recording')}
            dataSource={rows}
            rowClassName={() => (tab === 'vault' ? 'is-clickable' : '')}
            onRow={(r) => (tab === 'vault' ? rowLink(() => open(`/admin/recordings/${r.id}`)) : {})}
            locale={{ emptyText: <EmptyList what="recordings" filtered={rows.length !== all.length} /> }}
            columns={[
              { title: 'Recording', dataIndex: 'id', width: 130, render: (v: string) => <Typography.Text strong>{v}</Typography.Text> },
              { title: 'Lesson ID', dataIndex: 'lesson', width: 110, responsive: ['md'] },
              { title: 'Student', dataIndex: 'student', width: 210, render: (v: string) => <Person name={v} /> },
              { title: 'Teacher', dataIndex: 'teacher', width: 210, responsive: ['md'], render: (v: string) => <Person name={v} /> },
              { title: 'Lesson date', dataIndex: 'at', width: 180, responsive: ['md'], defaultSortOrder: 'descend', sorter: (a, b) => a.at - b.at, render: (v: number) => fmtDateTime(v) },
              {
                title: 'Storage', key: 'lock', width: 190,
                render: (_, r) => (r.deletedAt ? <Typography.Text type="secondary">Deleted {fmtDate(r.deletedAt)}</Typography.Text>
                  : r.locked ? <StatusTag status="locked" map={KEPT} /> : <Typography.Text type="secondary">Deletes {fmtDate(r.at + 30 * DAY)}</Typography.Text>),
              },
            ]}
          />
        ))}
      </TableCard>
    </Flex>
  );
}

export function RecordingDetail() {
  const { id } = useParams();
  const { s, set } = useStore();
  const { gap } = useDesign();
  const { message } = AntApp.useApp();
  const from = useFrom({ path: '/admin/recordings', label: 'Recordings', nav: '/admin/recordings' });
  const r = s.recordings.find((x) => x.id === id);
  const open = useOpen(r?.id ?? 'Recording', from.nav);
  if (!r) return <NotFound what="recording" back={from.back} label={from.label} />;
  if (r.deletedAt) return <Result status="warning" title={`${r.id} was deleted on ${fmtDate(r.deletedAt)}`} subTitle="Recordings are deleted 30 days after the lesson unless they are locked." extra={<Button type="primary" onClick={from.back}>Back to {from.label.toLowerCase()}</Button>} />;
  const toggle = () => {
    set((st) => ({ ...st, recordings: st.recordings.map((x) => (x.id === r.id ? { ...x, locked: !x.locked } : x)) }));
    message.success(r.locked ? `${r.id} unlocked. It is deleted on ${fmtDate(r.at + 30 * DAY)}.` : `${r.id} locked. It is kept after 30 days.`);
  };
  const student = s.users.find((u) => u.name === r.student);
  const parent = s.users.find((u) => u.id === student?.parentId);
  const reports = s.incidents.filter((i) => i.recordingId === r.id);
  return (
    <Flex vertical gap={24}>
      <PageHead back={{ label: from.label, onClick: from.back }} title={r.id} status={r.locked ? <StatusTag status="locked" map={KEPT} /> : undefined} sub={`${r.student} with ${r.teacher}, ${fmtDateTime(r.at)}, ${r.minutes} minutes`}
        action={
          <>
            <Button icon={<DownloadOutlined />} onClick={() => message.success(`${r.id} downloaded. The download is written to the access log.`)}>Download</Button>
            <Button type={r.locked ? 'default' : 'primary'} icon={r.locked ? <UnlockOutlined /> : <LockOutlined />} onClick={toggle}>{r.locked ? 'Unlock recording' : 'Lock against deletion'}</Button>
          </>
        } />
      <Row gutter={[gap, gap]} align="top">
        <Col xs={24} lg={15}>
          <Card title={<IconTitle icon={<VideoCameraOutlined />}>Recording</IconTitle>} extra={<span className="section-desc">Streamed to admins only</span>}>
            <RecordingPlayer rec={r} />
          </Card>
        </Col>
        <Col xs={24} lg={9}>
          <Card>
            {reports.length ? (
              <Zone title="Linked reports" icon={<WarningOutlined />}>
                <ItemList variant="cards" items={reports.map((i) => ({
                  key: i.id, icon: <WarningOutlined />, tone: 'warning' as const, title: `${i.id} - ${i.category}`, meta: `Reported ${fmtDate(i.at)}`,
                  extra: <StatusTag status={i.status} map={INCIDENT_STATUS} />, onClick: () => open(`/admin/incidents/${i.id}`),
                }))} />
              </Zone>
            ) : null}
            <Zone title="People" icon={<TeamOutlined />}>
              <ItemList items={[
                contact('t', r.teacher, 'Teacher', emailOf(r.teacher)),
                ...(parent ? [contact('p', parent.name, `Parent of ${r.student}`, parent.email)] : []),
                contact('s', r.student, 'Student'),
              ]} />
            </Zone>
            <Zone title="Details" icon={<FileTextOutlined />}>
              <FactList items={[
                { label: 'Lesson ID', value: r.lesson },
                { label: 'Recorded', value: fmtDateTime(r.at) },
                { label: 'Length', value: `${r.minutes} minutes` },
                { label: 'Storage', value: r.locked ? 'Locked against deletion' : `Deletes on ${fmtDate(r.at + 30 * DAY)}` },
              ]} />
            </Zone>
          </Card>
        </Col>
      </Row>
    </Flex>
  );
}

const USER_TABS = [{ key: 'all', label: 'All' }, { key: 'Parent', label: 'Parents' }, { key: 'Student', label: 'Students' }, { key: 'Teacher', label: 'Teachers' }];

export function Users() {
  const { s } = useStore();
  const q = useQuery();
  const phone = usePhone();
  const open = useOpen('Users', '/admin/users');
  const dates = useDateFilter(q, 'Joined', 'When the account was created.');
  const tab = q.get('tab') ?? 'all';
  const status = q.get('status');
  const level = q.get('level');
  const childrenOf = (u: UserRow) => s.users.filter((c) => c.parentId === u.id).map((c) => c.name).join(' ');
  const all = s.users.filter((u) => tab === 'all' || u.role === tab);
  const rows = all
    .filter((u) => `${u.name} ${u.email} ${u.id} ${childrenOf(u)}`.toLowerCase().includes(q.text('q')))
    .filter((u) => (!status || u.status === status) && (!level || u.level === level) && dates.test(u.joined));
  return (
    <Flex vertical gap={24}>
      <PageHead title="Users" sub="All parents, students and teachers. Search by name, email or the name of a child." />
      <TableCard
        tabList={USER_TABS}
        activeTabKey={tab}
        onTabChange={(k) => q.set({ tab: k === 'all' ? undefined : k })}
        toolbar={
          <FilterBar
            search={{ value: q.get('q') ?? '', onSearch: (v) => q.set({ q: v }), placeholder: 'Search users' }}
            filters={[
              selectFilter(q, 'status', 'Status', 'The state of the account.', Object.keys(USER_STATUS)),
              selectFilter(q, 'level', 'English level', 'Students only.', LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l] }))),
              dates.filter,
            ]}
            onClear={() => q.set({ q: undefined, status: undefined, level: undefined, from: undefined, to: undefined })}
          />
        }
      >
        {(scroll) => (phone ? (
          <PhoneRows total={count(rows.length, 'user')} empty={<EmptyList what="users" filtered={rows.length !== all.length} />}
            items={rows.map((u) => ({
              key: u.id, lead: <PersonAvatar name={u.name} src={photoOf(u.name)} size={32} />, title: u.name, meta: <>{u.role}<ClampText>{u.email === '-' ? u.id : u.email}</ClampText></>,
              extra: <StatusTag status={u.status} map={USER_STATUS} />, onClick: () => open(`/admin/users/${u.id}`),
            }))} />
        ) : (
          <Table<UserRow>
            rowKey="id"
            scroll={scroll}
            pagination={pager('user')}
            dataSource={rows}
            rowClassName={() => 'is-clickable'}
            onRow={(u) => rowLink(() => open(`/admin/users/${u.id}`))}
            locale={{ emptyText: <EmptyList what="users" filtered={rows.length !== all.length} /> }}
            columns={[
              { title: 'Name', dataIndex: 'name', width: 300, sorter: (a, b) => a.name.localeCompare(b.name), render: (v: string, u) => <Person name={v} sub={u.email === '-' ? u.id : u.email} /> },
              { title: 'Role', dataIndex: 'role', width: 120 },
              { title: 'Status', dataIndex: 'status', width: 120, render: (v: string) => <StatusTag status={v} map={USER_STATUS} /> },
              { title: 'English level', dataIndex: 'level', width: 170, responsive: ['md'], render: (v?: Level) => (v ? LEVEL_LABEL[v] : '-') },
              { title: 'Joined', dataIndex: 'joined', width: 150, responsive: ['md'], sorter: (a, b) => a.joined - b.joined, render: (v: number) => fmtDate(v) },
            ]}
          />
        ))}
      </TableCard>
    </Flex>
  );
}

export function UserDetail() {
  const { id } = useParams();
  const { s, set } = useStore();
  const { gap } = useDesign();
  const { message, modal } = AntApp.useApp();
  const from = useFrom({ path: '/admin/users', label: 'Users', nav: '/admin/users' });
  const u = s.users.find((x) => x.id === id);
  const open = useOpen(u?.name ?? 'User', from.nav);
  if (!u) return <NotFound what="account" back={from.back} label={from.label} />;
  const kids = s.users.filter((c) => c.parentId === u.id);
  const parent = s.users.find((p) => p.id === u.parentId);
  const canDelete = u.role !== 'Teacher' && u.status !== 'Deleted';

  const remove = () => modal.confirm({
    title: `Delete the personal data of ${u.name}?`,
    content: `The system removes the name, the email and the profiles${kids.length ? ` of ${u.name} and ${count(kids.length, 'child', 'children')}` : ''}. It keeps the payment records without personal data. You cannot undo this.`,
    okText: 'Delete user data',
    okButtonProps: { danger: true },
    onOk: () => {
      const ids = new Set([u.id, ...kids.map((k) => k.id)]);
      set((st) => ({ ...st, users: st.users.map((x) => (ids.has(x.id) ? { ...x, name: `Deleted user ${x.id}`, email: '-', status: 'Deleted', level: undefined } : x)) }));
      message.success(`Personal data of ${u.id} deleted. Payment records are kept without personal data.`);
    },
  });

  return (
    <Flex vertical gap={24}>
      <PageHead back={{ label: from.label, onClick: from.back }} title={u.name} status={<StatusTag status={u.status} map={USER_STATUS} />} sub={`${u.role} - ${u.id}`}
        action={canDelete ? <Button danger icon={<DeleteOutlined />} onClick={remove}>Delete user data</Button> : null} />
      <Row gutter={[gap, gap]}>
        <Col xs={24} lg={12}>
          <Card title={<IconTitle icon={<UserOutlined />}>Account</IconTitle>}>
            <FactList items={[
              { label: 'Name', value: u.name },
              { label: 'Email', value: u.email === '-' ? (u.role === 'Student' ? 'No email: a child signs in through the parent' : undefined) : <Typography.Text copyable>{u.email}</Typography.Text> },
              { label: 'Role', value: u.role },
              { label: 'Joined', value: fmtDate(u.joined) },
              ...(u.level ? [{ label: 'English level', value: LEVEL_LABEL[u.level] }] : []),
            ]} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          {u.role === 'Parent' ? (
            <Card title={<IconTitle icon={<TeamOutlined />}>Child profiles</IconTitle>} extra={<span className="section-desc">{count(kids.length, 'child', 'children')}</span>}>
              <ItemList label="Child profiles" empty="No child profiles."
                items={kids.map((k) => ({ key: k.id, lead: <PersonAvatar name={k.name} size={32} />, title: k.name, meta: k.level ? LEVEL_LABEL[k.level] : k.id, extra: <StatusTag status={k.status} map={USER_STATUS} />, onClick: () => open(`/admin/users/${k.id}`) }))} />
            </Card>
          ) : u.role === 'Student' ? (
            <Card title={<IconTitle icon={<TeamOutlined />}>Parent</IconTitle>}>
              <ItemList label="Parent" empty="No parent account is linked."
                items={parent ? [{ key: parent.id, lead: <PersonAvatar name={parent.name} size={32} />, title: parent.name, meta: parent.email, extra: <StatusTag status={parent.status} map={USER_STATUS} />, onClick: () => open(`/admin/users/${parent.id}`) }] : []} />
            </Card>
          ) : (
            <Card title={<IconTitle icon={<SolutionOutlined />}>Vetting</IconTitle>}>
              <Flex justify="space-between" align="center" gap={12} wrap>
                <Typography.Text>Teacher accounts are reviewed on the Teacher vetting page. A teacher account cannot be deleted here.</Typography.Text>
                <Button onClick={() => { const t = s.teachers.find((x) => x.name === u.name); open(t ? `/admin/vetting/${t.id}` : '/admin/vetting'); }}>Open application</Button>
              </Flex>
            </Card>
          )}
        </Col>
      </Row>
    </Flex>
  );
}

export function Content() {
  const { s, set } = useStore();
  const { message, modal } = AntApp.useApp();
  const q = useQuery();
  const phone = usePhone();
  const dates = useDateFilter(q, 'Updated', 'When the slides last changed.');
  const [dlg, setDlg] = useState<{ edit?: Deck } | null>(null);
  const [preview, setPreview] = useState<Deck | null>(null);
  const [form, setForm] = useState({ title: '', level: 'Beginner' as Level, unit: 1, file: '' });
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<{ title?: string; file?: string }>({});
  const tab = q.get('tab') ?? 'all';
  const unit = q.get('unit');
  const all = s.decks.filter((d) => tab === 'all' || d.level === tab);
  const rows = all
    .filter((d) => `${d.title} ${d.file}`.toLowerCase().includes(q.text('q')))
    .filter((d) => (!unit || String(d.unit) === unit) && dates.test(d.updated))
    .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.unit - b.unit);

  const openDlg = (edit?: Deck) => {
    setErrs({});
    setForm(edit ? { title: edit.title, level: edit.level, unit: edit.unit, file: '' } : { title: '', level: 'Beginner', unit: 5, file: '' });
    setDlg({ edit });
  };
  const save = () => {
    const edit = dlg?.edit;
    const problems = {
      ...(form.title.trim() ? {} : { title: 'Enter the title of the lesson.' }),
      ...(edit || form.file ? {} : { file: 'Choose a PDF file.' }),
    };
    if (Object.keys(problems).length) { setErrs(problems); return; }
    const finish = () => {
      if (edit) {
        set((st) => ({ ...st, decks: st.decks.map((d) => (d.id === edit.id ? { ...d, title: form.title.trim(), level: form.level, unit: form.unit, file: form.file || d.file, updated: Date.now() } : d)) }));
        message.success(`Lesson "${form.title.trim()}" saved`);
      } else {
        const title = form.title.trim();
        set((st) => ({
          ...st,
          decks: [...st.decks, {
            id: uid('d'), level: form.level, unit: form.unit, title, file: form.file, updated: Date.now(),
            slides: [{ title, body: `Unit ${form.unit}` }, ...[1, 2, 3, 4, 5, 6].map((n) => ({ title: `${title} - page ${n + 1}`, body: 'Page of the uploaded PDF.' })), { title: 'Well done!', body: 'See you in the next lesson.' }],
          }],
        }));
        message.success(`Lesson "${title}" uploaded. Teachers see it in the lesson library.`);
      }
      setDlg(null);
    };
    if (!form.file) { finish(); return; }
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      if (s.demo.scan === 'virus') { setErrs({ file: `The virus scan rejected ${form.file}. Nothing was saved. Choose a clean file.` }); return; }
      finish();
    }, 900);
  };
  const remove = (d: Deck) => modal.confirm({
    title: `Delete the lesson "${d.title}"?`,
    content: 'Teachers and students lose this lesson at once. You cannot undo this.',
    okText: 'Delete lesson',
    okButtonProps: { danger: true },
    onOk: () => { set((st) => ({ ...st, decks: st.decks.filter((x) => x.id !== d.id) })); setDlg(null); message.success(`Lesson "${d.title}" deleted`); },
  });

  return (
    <Flex vertical gap={24}>
      <PageHead title="Lesson content" sub="The PDF slides of each lesson, by level and unit. Students see slides only in the live class."
        action={<Button type="primary" icon={<UploadOutlined />} onClick={() => openDlg()}>Upload PDF</Button>} />
      <TableCard
        tabList={[{ key: 'all', label: 'All' }, ...LEVELS.map((l) => ({ key: l, label: LEVEL_LABEL[l] }))]}
        activeTabKey={tab}
        onTabChange={(k) => q.set({ tab: k === 'all' ? undefined : k })}
        note="Open a row to see the slides. Each uploaded PDF is scanned for viruses before it is saved."
        toolbar={
          <FilterBar
            search={{ value: q.get('q') ?? '', onSearch: (v) => q.set({ q: v }), placeholder: 'Search lessons' }}
            filters={[
              selectFilter(q, 'unit', 'Unit', 'The order of the lesson in its level.', [...new Set(s.decks.map((d) => d.unit))].sort((a, b) => a - b).map((n) => ({ value: String(n), label: `Unit ${n}` }))),
              dates.filter,
            ]}
            onClear={() => q.set({ q: undefined, unit: undefined, from: undefined, to: undefined })}
          />
        }
      >
        {(scroll) => (phone ? (
          <PhoneRows total={count(rows.length, 'lesson')} empty={<EmptyList what="lessons" filtered={rows.length !== all.length} />}
            items={rows.map((d) => ({
              key: d.id, icon: <BookOutlined />, title: d.title, meta: `${LEVEL_LABEL[d.level]} - Unit ${d.unit} - updated ${fmtDate(d.updated)}`,
              action: <Button onClick={() => openDlg(d)}>Edit</Button>, onClick: () => setPreview(d),
            }))} />
        ) : (
          <Table<Deck>
            rowKey="id"
            scroll={scroll}
            pagination={pager('lesson')}
            dataSource={rows}
            rowClassName={() => 'is-clickable'}
            onRow={(d) => rowLink(() => setPreview(d))}
            locale={{ emptyText: <EmptyList what="lessons" filtered={rows.length !== all.length} /> }}
            columns={[
              { title: 'Lesson', dataIndex: 'title', width: 260, render: (v: string) => <Typography.Text strong>{v}</Typography.Text> },
              { title: 'Level', dataIndex: 'level', width: 170, render: (v: Level) => LEVEL_LABEL[v] },
              { title: 'Unit', dataIndex: 'unit', width: 90, responsive: ['md'], sorter: (a, b) => a.unit - b.unit },
              { title: 'PDF file', dataIndex: 'file', width: 240, responsive: ['md'] },
              { title: 'Updated', dataIndex: 'updated', width: 150, responsive: ['md'], sorter: (a, b) => a.updated - b.updated, render: (v: number) => fmtDate(v) },
              { title: 'Edit', key: 'act', width: 100, render: (_, d) => <Button onClick={(e) => { e.stopPropagation(); openDlg(d); }} onKeyDown={(e) => e.stopPropagation()}>Edit</Button> },
            ]}
          />
        ))}
      </TableCard>
      <DeckPreview deck={preview} onClose={() => setPreview(null)} />
      <Modal
        title={dlg?.edit ? `Edit "${dlg.edit.title}"` : 'Upload a lesson PDF'}
        open={!!dlg}
        onCancel={() => setDlg(null)}
        footer={
          <Flex justify="space-between" gap={8} wrap>
            {dlg?.edit ? <Button danger onClick={() => remove(dlg.edit!)}>Delete lesson</Button> : <span />}
            <Space>
              <Button onClick={() => setDlg(null)}>Cancel</Button>
              <Button type="primary" loading={busy} onClick={save}>{busy ? 'Scanning for viruses' : dlg?.edit ? 'Save lesson' : 'Upload lesson'}</Button>
            </Space>
          </Flex>
        }
      >
        <Flex vertical gap={16}>
          <Field label="Title" required hint="Teachers and students see this title." htmlFor="deck-title" error={errs.title}>
            <Input id="deck-title" placeholder="e.g. Animals at the zoo" value={form.title} onChange={(e) => { setForm({ ...form, title: e.target.value }); setErrs((x) => ({ ...x, title: undefined })); }}
              onBlur={() => setErrs((x) => ({ ...x, title: form.title.trim() ? undefined : 'Enter the title of the lesson.' }))} />
          </Field>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12}>
              <Field label="Level" required hint="The English level of the lesson.">
                <Select style={{ width: '100%' }} value={form.level} onChange={(v) => setForm({ ...form, level: v })} options={LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l] }))} />
              </Field>
            </Col>
            <Col xs={24} sm={12}>
              <Field label="Unit" required hint="The order in the level.">
                <InputNumber style={{ width: '100%' }} min={1} max={30} precision={0} placeholder="e.g. 5" value={form.unit} onChange={(v) => setForm({ ...form, unit: v ?? 1 })} />
              </Field>
            </Col>
          </Row>
          <Field label="PDF file" required={!dlg?.edit} optional={!!dlg?.edit} hint={dlg?.edit ? 'A new file replaces the slides. It is scanned again.' : 'PDF only. Each file is scanned for viruses.'} error={errs.file}>
            <Space wrap>
              <Button icon={<UploadOutlined />} onClick={() => { setForm({ ...form, file: `${(form.title.trim() || 'lesson').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf` }); setErrs({}); }}>{form.file ? 'Choose another file' : 'Choose a sample file'}</Button>
              {form.file ? <Tag icon={<FileTextOutlined />}>{form.file}</Tag> : null}
            </Space>
          </Field>
        </Flex>
      </Modal>
    </Flex>
  );
}

export function Commission() {
  const { s, set } = useStore();
  const { gap } = useDesign();
  const { message } = AntApp.useApp();
  const q = useQuery();
  const phone = usePhone();
  const dates = useDateFilter(q, 'Date', 'When the commission changed.');
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<number | null>(s.commission);
  const by = q.get('by');
  const rows = [...s.commissionLog].reverse().filter((c) => (!by || c.by === by) && dates.test(c.at));
  const save = () => {
    if (value === null || value === s.commission) { setOpen(false); return; }
    const from = s.commission;
    set((st) => ({ ...st, commission: value, commissionLog: [...st.commissionLog, { at: Date.now(), from, to: value, by: ADMIN.name }] }));
    setOpen(false);
    message.success(`Commission changed from ${from}% to ${value}%. It applies to new bookings only.`);
  };
  return (
    <Flex vertical gap={24}>
      <PageHead title="Commission" sub="The share of each lesson payment that Crown English keeps. A change applies to new bookings only."
        action={<Button type="primary" icon={<PercentageOutlined />} onClick={() => { setValue(s.commission); setOpen(true); }}>Change commission</Button>} />
      <Row gutter={[gap, gap]}>
        <Col xs={24} sm={12} lg={8}><MetricCard label="Platform commission" value={`${s.commission}%`} sub="Of each lesson payment" tone="primary" icon={<PercentageOutlined />} /></Col>
        <Col xs={24} sm={12} lg={8}><MetricCard label="Teacher share" value={`${100 - s.commission}%`} sub="Paid out weekly" icon={<TeamOutlined />} /></Col>
        <Col xs={24} sm={12} lg={8}><MetricCard label="Last change" value={fmtDate(s.commissionLog[s.commissionLog.length - 1].at)} sub={`By ${s.commissionLog[s.commissionLog.length - 1].by}`} icon={<HistoryOutlined />} /></Col>
      </Row>
      <TableCard
        title={<IconTitle icon={<HistoryOutlined />}>Change history</IconTitle>}
        note="Each payment is split at the moment of payment. The teacher's share is held until the lesson is Completed or No-show."
        toolbar={
          <FilterBar
            filters={[selectFilter(q, 'by', 'Changed by', 'The admin who made the change.', [...new Set(s.commissionLog.map((c) => c.by))].sort()), dates.filter]}
            onClear={() => q.set({ by: undefined, from: undefined, to: undefined })}
          />
        }
      >
        {(scroll) => (phone ? (
          <PhoneRows total={count(rows.length, 'change')} empty={<EmptyList what="changes" filtered={rows.length !== s.commissionLog.length} />}
            items={rows.map((c) => ({ key: c.at, icon: <PercentageOutlined />, tone: 'primary' as const, title: `From ${c.from}% to ${c.to}%`, meta: `${fmtDateTime(c.at)} - ${c.by}` }))} />
        ) : (
          <Table<CommissionChange>
            rowKey="at"
            scroll={scroll}
            pagination={pager('change')}
            dataSource={rows}
            locale={{ emptyText: <EmptyList what="changes" filtered={rows.length !== s.commissionLog.length} /> }}
            columns={[
              { title: 'Date', dataIndex: 'at', width: 200, sorter: (a, b) => a.at - b.at, render: (v: number) => fmtDateTime(v) },
              { title: 'From', dataIndex: 'from', width: 110, align: 'right', render: (v: number) => `${v}%` },
              { title: 'To', dataIndex: 'to', width: 110, align: 'right', render: (v: number) => `${v}%` },
              { title: 'Changed by', dataIndex: 'by', width: 240, responsive: ['md'], render: (v: string) => <Person name={v} /> },
            ]}
          />
        ))}
      </TableCard>
      <Modal title="Change the commission" open={open} onCancel={() => setOpen(false)} okText={value === null || value === s.commission ? 'Save commission' : `Set to ${value}%`} okButtonProps={{ disabled: value === null || value === s.commission }} onOk={save}>
        <Field label="New commission" required hint="From 0 to 50 percent. It applies to new bookings only.">
          <InputNumber style={{ width: '100%' }} min={0} max={50} precision={0} placeholder="e.g. 20" value={value} onChange={setValue} suffix="%" />
        </Field>
      </Modal>
    </Flex>
  );
}
