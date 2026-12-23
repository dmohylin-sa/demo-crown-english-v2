import { useEffect, useMemo, useState } from 'react';
import {
  Alert, App as AntApp, Button, Card, Checkbox, Col, Flex, Input, InputNumber, Modal, Result, Row, Segmented, Select,
  Space, Table, Tag, Tooltip, Typography,
} from 'antd';
import {
  CalendarOutlined, CreditCardOutlined, DownloadOutlined, FileTextOutlined, LineChartOutlined,
  LockOutlined, MessageOutlined, PlusOutlined, SafetyCertificateOutlined, TeamOutlined, TrophyOutlined, VideoCameraOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { useDesign } from '../design/base/components/DesignProvider';
import ChoiceGroup from '../design/base/components/ChoiceGroup';
import ClampText from '../design/base/components/ClampText';
import EntityCard from '../design/base/components/EntityCard';
import FactList from '../design/base/components/FactList';
import FilterBar from '../design/base/components/FilterBar';
import ItemList from '../design/base/components/ItemList';
import MetricCard from '../design/base/components/MetricCard';
import PageHead from '../design/base/components/PageHead';
import PersonAvatar, { Picture } from '../design/base/components/PersonAvatar';
import StatusTag from '../design/base/components/StatusTag';
import StepFlow from '../design/base/components/StepFlow';
import SuccessArt from '../design/base/components/SuccessArt';
import TableCard from '../design/base/components/TableCard';
import SummaryLayout from '../design/base/components/SummaryLayout';
import Zone, { IconTitle } from '../design/base/components/Zone';
import {
  LESSON_MINUTES, LEVELS, LEVEL_LABEL, PACKAGES, PARENT, PLANS, TZ, atWhen, firstName, fmtDate, fmtDateTime, fmtTime, gbp, pictureOf, until,
  type Child, type Lesson, type Level, type Txn,
} from '../data';
import { newMessageIn, threadsOf, uid, useStore } from '../store';
import {
  AGE_STATUS, EmptyList, Field, HomeTop, PhoneRows, PublicFrame, RecordingPlayer, SlotPicker, TXN_STATUS, VERIFIED, selectFilter,
  useDateFilter, useFrom, useNow, useOpen, usePhone, useQuery, type From, type Waiting,
} from '../ui';

const HOUR = 3_600_000;

function ChildDialog({ open, edit, onClose }: { open: boolean; edit?: Child; onClose: () => void }) {
  const { set } = useStore();
  const { message } = AntApp.useApp();
  const [name, setName] = useState('');
  const [age, setAge] = useState<number | null>(null);
  const [level, setLevel] = useState<Level>('Beginner');
  const [consent, setConsent] = useState(false);
  const [agree, setAgree] = useState(false);
  const [errs, setErrs] = useState<{ name?: string; age?: string }>({});

  useEffect(() => {
    if (!open) return;
    setName(edit?.name ?? ''); setAge(edit?.age ?? null); setLevel(edit?.level ?? 'Beginner'); setConsent(false); setAgree(false); setErrs({});
  }, [open, edit]);

  const ageOk = age !== null && age >= 4 && age <= 18;
  const check = (): { name?: string; age?: string } => ({
    ...(name.trim() ? {} : { name: 'Enter the name of the child.' }),
    ...(ageOk ? {} : { age: 'Enter an age from 4 to 18.' }),
  });
  const leave = (key: 'name' | 'age') => setErrs((e) => ({ ...e, [key]: check()[key] }));
  const next = () => {
    const problems = check();
    if (Object.keys(problems).length) { setErrs(problems); return; }
    if (edit) {
      set((st) => ({ ...st, children: st.children.map((c) => (c.id === edit.id ? { ...c, name: name.trim(), age: age!, level } : c)) }));
      message.success(`Profile of ${name.trim()} updated`);
      onClose();
      return;
    }
    setConsent(true);
  };
  const save = () => {
    const id = uid('c');
    set((st) => ({ ...st, children: [...st.children, { id, name: name.trim(), age: age!, level, consentAt: Date.now(), deckIndex: 0 }] }));
    message.success(`Profile of ${name.trim()} created. Consent saved in the consent log.`);
    onClose();
  };

  if (consent) {
    return (
      <Modal title={`Consent for ${name.trim()}`} open={open} onCancel={onClose} okText="Create profile" okButtonProps={{ disabled: !agree }} onOk={save} cancelText="Cancel">
        <Flex vertical gap={16}>
          <Typography.Text>Crown English collects this data about your child:</Typography.Text>
          <ItemList variant="cards" items={[
            { key: 'live', icon: <VideoCameraOutlined />, tone: 'primary', title: <>Live <strong>video and audio</strong> during lessons</> },
            { key: 'rec', icon: <LockOutlined />, tone: 'primary', title: <>A recording of each lesson, kept for <strong>30 days</strong></> },
            { key: 'progress', icon: <LineChartOutlined />, tone: 'primary', title: <>Learning <strong>progress</strong> data</> },
          ]} />
          <Checkbox checked={agree} onChange={(e) => setAgree(e.target.checked)}>
            I am the parent or legal guardian. I approve the lesson recordings and the contact between my child and Crown English teachers.
          </Checkbox>
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>We save your consent with the time, your parent ID and your IP address. The record cannot be changed.</Typography.Text>
        </Flex>
      </Modal>
    );
  }
  return (
    <Modal title={edit ? `Edit ${edit.name}` : 'Add a child'} open={open} onCancel={onClose} okText={edit ? 'Save profile' : 'Continue to consent'} onOk={next}>
      <Flex vertical gap={16}>
        <Field label="First name" required hint="The teacher uses this name in lessons." htmlFor="ch-name" error={errs.name}>
          <Input id="ch-name" placeholder="e.g. Mateo" value={name} onChange={(e) => { setName(e.target.value); setErrs((x) => ({ ...x, name: undefined })); }} onBlur={() => leave('name')} />
        </Field>
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12}>
            <Field label="Age" required hint="From 4 to 18 years." htmlFor="ch-age" error={errs.age}>
              <InputNumber id="ch-age" style={{ width: '100%' }} placeholder="e.g. 7" value={age} onChange={(v) => { setAge(v); setErrs((x) => ({ ...x, age: undefined })); }} onBlur={() => leave('age')} min={4} max={18} precision={0} />
            </Field>
          </Col>
          <Col xs={24} sm={12}>
            <Field label="English level" required hint="The first lessons match this level.">
              <Select style={{ width: '100%' }} value={level} onChange={setLevel} options={LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l] }))} />
            </Field>
          </Col>
        </Row>
        {ageOk && age! < 13 ? <Alert type="info" showIcon title="Under 13: UK GDPR asks for the consent of a parent or guardian. The next step records it." /> : null}
      </Flex>
    </Modal>
  );
}

function RescheduleDialog({ lesson, onClose }: { lesson: Lesson | null; onClose: () => void }) {
  const { s, set } = useStore();
  const { message } = AntApp.useApp();
  const [slot, setSlot] = useState<number | null>(null);
  useEffect(() => setSlot(null), [lesson]);
  const teacher = s.teachers.find((t) => t.id === lesson?.teacherId);
  const taken = useMemo(() => new Set(s.lessons.filter((l) => l.status === 'booked').map((l) => l.start)), [s.lessons]);

  const move = () => {
    if (!lesson || slot === null || !teacher) return;
    const old = lesson.start;
    const apply = (start: number, undo = false) => set((st) => ({
      ...st,
      lessons: st.lessons.map((l) => (l.id === lesson.id ? { ...l, start } : l)),
      notices: undo ? st.notices : [{ id: uid('n'), kind: 'moved', text: `Reschedule approved automatically: ${lesson.student} moved to ${fmtDateTime(start)}`, at: Date.now() }, ...st.notices],
    }));
    apply(slot);
    const key = `move-${lesson.id}`;
    message.success({
      key, duration: 5,
      content: <>The time is free, so the lesson of {firstName(lesson.student)} moved to {fmtDateTime(slot)} <Button type="link" size="small" onClick={() => { apply(old, true); message.destroy(key); }}>Undo</Button></>,
    });
    onClose();
  };

  return (
    <Modal title={lesson ? `Move the lesson of ${firstName(lesson.student)}` : ''} open={!!lesson} onCancel={onClose} width={720}
      okText="Move lesson" okButtonProps={{ disabled: slot === null }} onOk={move} cancelText="Keep the time">
      {lesson && teacher ? (
        <Flex vertical gap={16}>
          <Typography.Text>Now: <strong>{fmtDateTime(lesson.start)}</strong> with {teacher.name}. The system checks the calendar of the teacher and answers at once.</Typography.Text>
          <SlotPicker teacher={teacher} taken={taken} value={slot} onChange={setSlot} />
          <Typography.Text>{slot === null ? 'Choose a new time to move the lesson.' : <>New time: <strong>{fmtDateTime(slot)}</strong></>}</Typography.Text>
        </Flex>
      ) : null}
    </Modal>
  );
}

export function ParentDashboard() {
  const { s, set, threadWith } = useStore();
  const { gap } = useDesign();
  const navigate = useNavigate();
  const open = useOpen('Dashboard', '/parent');
  const now = useNow();
  const [params, setParams] = useSearchParams();
  const [childDlg, setChildDlg] = useState<{ open: boolean; edit?: Child }>({ open: false });
  const [move, setMove] = useState<Lesson | null>(null);

  useEffect(() => {
    if (params.get('add')) { setChildDlg({ open: true }); setParams({}, { replace: true }); }
  }, [params, setParams]);

  const upcoming = s.lessons.filter((l) => l.childId && l.status === 'booked').sort((a, b) => a.start - b.start);
  const next = upcoming[0];
  const nameOf = (teacherId?: string) => s.teachers.find((t) => t.id === teacherId)?.name ?? 'your teacher';

  // What needs the parent now, the most urgent first, each one click from acting (UX47, B11, B12).
  const waiting: Waiting[] = [];
  if (next) {
    const kid = firstName(next.student);
    const soon = next.start - now < HOUR;
    const deck = s.decks.find((d) => d.id === next.deckId);
    const lesson: Waiting = {
      key: 'next', icon: <VideoCameraOutlined />, tone: 'primary',
      story: 'WBS 28, Profile Selection Gate; WBS 50, Request Lesson Reschedule (the lessons on the dashboard); WBS 60, Join Live Classroom',
      headline: `${kid}'s lesson ${until(next.start, now).toLowerCase()}`,
      detail: `${deck?.title ?? 'English'} with ${nameOf(next.teacherId)}, ${atWhen(next.start, now)}.`,
      picture: pictureOf(s.teachers.find((t) => t.id === next.teacherId), kid),
      button: soon
        ? { label: `Join as ${kid}`, icon: <VideoCameraOutlined />, onClick: () => { set((st) => ({ ...st, childId: next.childId ?? st.childId, role: 'student' })); navigate('/student'); } }
        : { label: `Message ${firstName(nameOf(next.teacherId))}`, icon: <MessageOutlined />, onClick: () => navigate(`/parent/messages?t=${threadWith(next.teacherId)}`) },
    };
    waiting.push(lesson);
  }
  if (s.pending) {
    const booking: Waiting = {
      key: 'pending', icon: <CalendarOutlined />, tone: 'warning',
      story: 'WBS 46, Book Single Lesson; WBS 57, Secure Checkout with Stripe',
      headline: `Finish your booking with ${nameOf(s.pending.teacherId)}`,
      detail: `${fmtDateTime(s.pending.start)}. We book this time when the payment succeeds.`,
      button: { label: 'Continue booking', onClick: () => open('/parent/packages') },
    };
    // Only a lesson that starts within the hour is more urgent than a time that is not booked yet.
    if (next && next.start - now < HOUR) waiting.push(booking);
    else waiting.unshift(booking);
  } else if (s.credits <= 1) waiting.push({
    key: 'credits', icon: <WalletOutlined />, tone: 'warning',
    story: 'WBS 53, Select Lesson Package; WBS 55, View Payment History (the credit balance)',
    headline: 'Buy lessons to keep booking',
    detail: s.credits === 1 ? 'Your last lesson credit books one more lesson.' : 'You have used all your lesson credits.',
    button: { label: 'Buy lessons', onClick: () => open('/parent/packages') },
  });
  for (const t of threadsOf(s, 'parent')) {
    const m = newMessageIn(s, t, 'parent');
    if (m) waiting.push({
      key: t.id, icon: <MessageOutlined />, tone: 'primary', story: 'WBS 41, Out-of-Classroom Messaging',
      headline: `New message from ${nameOf(t.teacherId)}`, detail: m.text, meta: <ClampText lines={2}>{m.text}</ClampText>,
      button: { label: 'Reply', onClick: () => navigate(`/parent/messages?t=${t.id}`) },
    });
  }

  return (
    <Flex vertical gap={24}>
      <HomeTop page="Dashboard" waiting={waiting} idle={{
        story: 'WBS 46, Book Single Lesson; WBS 41, Out-of-Classroom Messaging',
        headline: 'No lesson is booked yet',
        detail: 'Choose a teacher and a free time with "Book a lesson" at the top of the page.',
        button: { label: 'Open messages', icon: <MessageOutlined />, onClick: () => navigate('/parent/messages') },
      }} />
      <Row gutter={[gap, gap]}>
        <Col xs={24} sm={12}><MetricCard label="Lesson credits left" value={s.credits} sub={`1 credit is 1 lesson of ${LESSON_MINUTES} minutes`} tone="primary" icon={<WalletOutlined />} /></Col>
        <Col xs={24} sm={12}><MetricCard label="Lessons booked" value={upcoming.length} sub={`Times shown in ${TZ}`} icon={<CalendarOutlined />} /></Col>
      </Row>
      <Card title={<IconTitle icon={<CalendarOutlined />}>Upcoming lessons</IconTitle>} extra={<span className="section-desc">You can move a lesson up to 12 hours before it starts</span>}>
        <ItemList
          variant="cards"
          label="Upcoming lessons"
          empty={<>No lessons booked yet. <Button type="link" style={{ paddingInline: 4 }} onClick={() => navigate('/parent/teachers')}>Find a teacher</Button></>}
          items={upcoming.map((l) => {
            const teacher = s.teachers.find((t) => t.id === l.teacherId);
            const late = l.start - now < 12 * HOUR;
            return {
              key: l.id,
              lead: <PersonAvatar name={l.student} />,
              title: `${firstName(l.student)} with ${teacher?.name ?? 'a teacher'}`,
              meta: `${fmtDateTime(l.start)}, ${LESSON_MINUTES} minutes${late ? '. Too late to move.' : ''}`,
              action: late ? (
                <Tooltip title="This lesson starts in less than 12 hours, so its time is fixed. The lesson credit is used if the child does not attend.">
                  <Button disabled>Move lesson</Button>
                </Tooltip>
              ) : <Button onClick={() => setMove(l)}>Move lesson</Button>,
            };
          })}
        />
      </Card>
      <Flex vertical gap={gap}>
        <Flex justify="space-between" align="flex-end" gap={12} wrap>
          <div>
            <h2 className="section-title">Your family</h2>
            <p className="section-desc">Each child has a profile with a name, an age and an English level.</p>
          </div>
          <Button icon={<PlusOutlined />} onClick={() => setChildDlg({ open: true })}>Add a child</Button>
        </Flex>
        <Row gutter={[gap, gap]}>
          {s.children.map((c) => (
            <Col xs={24} md={12} xl={8} key={c.id}>
              <EntityCard
                title={<Space><PersonAvatar name={c.name} size={32} /><ClampText strong>{c.name}</ClampText></Space>}
                extra={<StatusTag status={c.age < 13 ? 'under13' : 'over13'} map={AGE_STATUS} />}
                note={`Consent given ${fmtDate(c.consentAt)}`}
                footer={<><Button onClick={() => setChildDlg({ open: true, edit: c })}>Edit profile</Button><Button onClick={() => { set((st) => ({ ...st, childId: c.id })); open('/parent/teachers'); }}>Book for {c.name}</Button></>}
              >
                <FactList items={[{ label: 'Age', value: `${c.age} years` }, { label: 'English level', value: LEVEL_LABEL[c.level] }]} />
              </EntityCard>
            </Col>
          ))}
        </Row>
      </Flex>
      <ChildDialog open={childDlg.open} edit={childDlg.edit} onClose={() => setChildDlg({ open: false })} />
      <RescheduleDialog lesson={move} onClose={() => setMove(null)} />
    </Flex>
  );
}

export function TeacherDirectory() {
  const { s } = useStore();
  const { gap } = useDesign();
  const open = useOpen('Teachers', '/parent/teachers');
  const list = s.teachers.filter((t) => t.status === 'approved');
  // The teachers this family already has lessons with come first (B8).
  const mine = list
    .map((t) => ({ t, lessons: s.lessons.filter((l) => l.childId && l.teacherId === t.id && l.status === 'booked').sort((a, b) => a.start - b.start) }))
    .filter((x) => x.lessons.length > 0)
    .slice(0, 4);

  return (
    <Flex vertical gap={24}>
      <PageHead title="Teachers" sub="Native British teachers approved by Crown English. Open a profile to see free times and book." />
      {mine.length ? (
        <Flex vertical gap={gap}>
          <div>
            <h2 className="section-title">Your teachers</h2>
            <p className="section-desc">The teachers your children have lessons with.</p>
          </div>
          <ItemList variant="cards" columns={3} label="Your teachers" items={mine.map(({ t, lessons }) => ({
            key: t.id, lead: <PersonAvatar name={t.name} src={t.photo} size={44} />, title: t.name,
            meta: `${lessons.length} ${lessons.length === 1 ? 'lesson' : 'lessons'} booked`,
            extra: <span className="key-fact"><CalendarOutlined /> Next: {fmtDate(lessons[0].start)}</span>,
            onClick: () => open(`/parent/teachers/${t.id}`),
          }))} />
        </Flex>
      ) : null}
      <Flex vertical gap={gap}>
        <div>
          <h2 className="section-title">All teachers</h2>
          <p className="section-desc">{list.length} teachers</p>
        </div>
        <Row gutter={[gap, gap]}>
          {list.map((t) => (
            <Col xs={24} sm={12} xl={8} key={t.id}>
              <EntityCard
                hoverable
                onClick={() => open(`/parent/teachers/${t.id}`)}
                cover={<Picture name={t.name} src={t.photo} ratio="16 / 9" />}
                title={<ClampText>{t.name}</ClampText>}
                extra={<StatusTag status="verified" map={VERIFIED} />}
                note={t.booked ? <span className="key-fact"><TrophyOutlined /> <strong>{t.booked}</strong> lessons taught</span> : 'New on Crown English'}
                footer={<Button onClick={() => open(`/parent/teachers/${t.id}`)}>View profile</Button>}
              >
                <ClampText lines={2}>{t.headline}</ClampText>
                <div className="tag-row">{t.tags.map((x) => <Tag key={x}>{x}</Tag>)}</div>
              </EntityCard>
            </Col>
          ))}
        </Row>
      </Flex>
    </Flex>
  );
}

export function TeacherProfile() {
  const { id } = useParams();
  const { s, set, book, threadWith } = useStore();
  const { gap } = useDesign();
  const navigate = useNavigate();
  const from = useFrom({ path: '/parent/teachers', label: 'Teachers', nav: '/parent/teachers' });
  const [pick, setPick] = useState<number | null>(null);
  const [done, setDone] = useState<{ start: number; child: string } | null>(null);
  const teacher = s.teachers.find((t) => t.id === id && t.status === 'approved');
  const taken = useMemo(() => new Set(s.lessons.filter((l) => l.status === 'booked' && l.teacherId === id).map((l) => l.start)), [s.lessons, id]);
  const open = useOpen(teacher?.name ?? 'Teacher', from.nav);

  if (!teacher) return <Result status="404" title="This teacher is not available" extra={<Button type="primary" onClick={from.back}>Back to {from.label.toLowerCase()}</Button>} />;

  const child = s.children.find((c) => c.id === s.childId) ?? s.children[0];
  const hasCredit = s.credits > 0;

  const confirm = () => {
    if (pick === null) return;
    if (hasCredit) {
      book(teacher.id, pick);
      setDone({ start: pick, child: child.name });
      setPick(null);
    } else {
      set((st) => ({ ...st, pending: { teacherId: teacher.id, start: pick } }));
      open('/parent/packages');
    }
  };
  const openThread = () => navigate(`/parent/messages?t=${threadWith(teacher.id)}`);

  if (done) {
    return (
      <Card>
        <Result
          icon={<SuccessArt title="Lesson booked" />}
          title={`Lesson booked with ${teacher.name}`}
          subTitle={`${done.child}, ${fmtDateTime(done.start)}, ${LESSON_MINUTES} minutes. We emailed the confirmation to you and notified ${firstName(teacher.name)}.`}
          extra={[
            <Button key="again" onClick={() => setDone(null)}>Book another time</Button>,
            <Button key="home" type="primary" onClick={() => navigate('/parent')}>See my lessons</Button>,
          ]}
        />
      </Card>
    );
  }

  return (
    <Flex vertical gap={24}>
      <PageHead back={{ label: from.label, onClick: from.back }} title={teacher.name} status={<StatusTag status="verified" map={VERIFIED} />} sub={teacher.headline}
        action={<Button icon={<MessageOutlined />} onClick={openThread}>Message {firstName(teacher.name)}</Button>} />
      <Flex vertical gap={gap}>
        <Card>
          <Flex gap={16} align="flex-start" wrap>
            <div style={{ width: 200, flex: 'none' }}><Picture name={teacher.name} src={teacher.photo} ratio="1 / 1" className="is-rounded" /></div>
            <div style={{ flex: '1 1 260px', minWidth: 0 }}>
              <Zone title="About" icon={<TeamOutlined />}>
                <Flex vertical gap={10}>
                  <Typography.Paragraph style={{ maxWidth: '75ch', margin: 0 }}>{teacher.bio}</Typography.Paragraph>
                  <span className="key-fact"><TrophyOutlined /> <strong>{teacher.booked}</strong> lessons taught on Crown English</span>
                </Flex>
              </Zone>
              <Zone title="Qualifications" icon={<SafetyCertificateOutlined />}>
                <div className="tag-row">{teacher.quals.map((q) => <Tag key={q}>{q}</Tag>)}</div>
              </Zone>
            </div>
          </Flex>
        </Card>
        <SummaryLayout
          summary={
            <Card title="Your booking">
              <Flex vertical gap={16}>
                {pick !== null ? (
                  <FactList items={[
                    { label: 'Teacher', value: teacher.name },
                    { label: 'Date', value: fmtDate(pick) },
                    { label: 'Time', value: `${fmtTime(pick)}, ${LESSON_MINUTES} minutes` },
                  ]} />
                ) : <Typography.Text type="secondary">Choose a free time. It appears here before you confirm.</Typography.Text>}
                <Field label="Child" required hint="The lesson matches their level.">
                  <Select style={{ width: '100%' }} value={child.id} onChange={(v) => set((st) => ({ ...st, childId: v }))} options={s.children.map((c) => ({ value: c.id, label: `${c.name}, ${c.age} - ${LEVEL_LABEL[c.level]}` }))} />
                </Field>
                <Typography.Text type="secondary">
                  {hasCredit
                    ? <>This booking uses <strong>1 of your {s.credits}</strong> lesson {s.credits === 1 ? 'credit' : 'credits'}. We email you the confirmation and notify the teacher.</>
                    : <>You have <strong>no lesson credit</strong>. Next you choose a package and pay. We book this time when the payment succeeds.</>}
                </Typography.Text>
                <Button type="primary" block disabled={pick === null} icon={hasCredit ? undefined : <CreditCardOutlined />} onClick={confirm}>{hasCredit ? 'Confirm booking' : 'Continue to packages'}</Button>
              </Flex>
            </Card>
          }
        >
          <Card title={<IconTitle icon={<CalendarOutlined />}>Free times</IconTitle>}>
            <SlotPicker teacher={teacher} taken={taken} value={pick} onChange={setPick} />
          </Card>
        </SummaryLayout>
      </Flex>
    </Flex>
  );
}

export function Packages() {
  const { s, set } = useStore();
  const navigate = useNavigate();
  const from = useFrom({ path: '/parent/payments', label: 'Payments', nav: '/parent/payments' });
  const [plan, setPlan] = useState<number>();
  const [size, setSize] = useState<number>();
  const [step, setStep] = useState(0);
  const single = PACKAGES[0].price;
  const pendingTeacher = s.teachers.find((t) => t.id === s.pending?.teacherId);
  const ready = plan !== undefined && size !== undefined && step >= 2;
  const root: From = { path: from.path, label: from.label, nav: from.nav, prev: from.prev };

  return (
    <Flex vertical gap={24}>
      <PageHead back={{ label: from.label, onClick: from.back }} title="Choose your lessons" sub={`Lessons are ${LESSON_MINUTES} minutes long. 1 lesson credit is 1 lesson with any teacher.`} />
      {s.pending && pendingTeacher ? <Alert type="info" showIcon title={`After the payment we book ${fmtDateTime(s.pending.start)} with ${pendingTeacher.name}.`} /> : null}
      <Card>
        <StepFlow
          current={step}
          onStep={setStep}
          steps={[
            {
              key: 'plan', title: 'How often does your child learn?', description: 'This sets the pace. You can change it later.', summary: PLANS.find((p) => p.perWeek === plan)?.label,
              content: (
                <ChoiceGroup label="Lessons a week" value={plan} columns={3} onChange={(v) => { setPlan(v); set((st) => ({ ...st, plan: v })); setStep(1); }}
                  options={PLANS.map((p) => ({ value: p.perWeek, title: p.label, description: `${p.chosenBy} choose this plan`, badge: p.popular ? <Tag color="processing">Most popular</Tag> : undefined }))} />
              ),
            },
            {
              key: 'pack', title: 'Choose a package', description: 'Bigger packages cost less for each lesson.', summary: (() => { const p = PACKAGES.find((x) => x.size === size); return p ? `${p.label}, ${gbp(p.price)}` : undefined; })(),
              content: (
                <ChoiceGroup label="Package" value={size} columns={4} onChange={(v) => { setSize(v); setStep(2); }}
                  options={PACKAGES.map((p) => {
                    const each = p.price / p.size;
                    const save = single - each;
                    return {
                      value: p.size, title: p.label, description: `${gbp(each)} for each lesson`,
                      content: (
                        <Flex vertical gap={2}>
                          <span className="key-fact"><strong style={{ fontSize: 20 }}>{gbp(p.price)}</strong></span>
                          <Typography.Text type="secondary">{save > 0 ? `You save ${gbp(save)} on each lesson` : 'Standard price'}</Typography.Text>
                        </Flex>
                      ),
                    };
                  })} />
              ),
            },
          ]}
        />
      </Card>
      <Flex className="action-bar" justify="flex-end" align="center" gap={12} wrap>
        {ready ? null : <Typography.Text type="secondary">Choose how often and a package to continue.</Typography.Text>}
        <Button onClick={from.back}>Cancel</Button>
        <Button type="primary" icon={<CreditCardOutlined />} disabled={!ready}
          onClick={() => navigate(`/parent/checkout?size=${size}`, { state: { from: { path: '/parent/packages', label: 'Choose your lessons', nav: from.nav } satisfies From, root } })}>
          Continue to checkout
        </Button>
      </Flex>
    </Flex>
  );
}

export function Checkout() {
  const { s, set, book } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const from = useFrom({ path: '/parent/packages', label: 'Choose your lessons', nav: '/parent/payments' });
  // Where the purchase started (the dashboard, the payments page, a teacher's profile): the result screens return there.
  const root = (location.state as { root?: From } | null)?.root ?? { path: '/parent/payments', label: 'Payments', nav: '/parent/payments' };
  const pack = PACKAGES.find((p) => String(p.size) === params.get('size')) ?? PACKAGES[2];
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<'form' | 'paid' | 'failed' | 'cancelled'>('form');
  const [txnId, setTxnId] = useState('');
  const [booked, setBooked] = useState('');
  const vat = pack.price - pack.price / 1.2;

  const addTxn = (status: Txn['status']) => {
    const id = `TX-${50000 + s.txns.length * 37}`;
    setTxnId(id);
    set((st) => ({ ...st, txns: [{ id, at: Date.now(), desc: pack.label, amount: pack.price, status }, ...st.txns] }));
    return id;
  };

  const pay = () => {
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      if (s.demo.payment === 'declined') { addTxn('Failed'); setState('failed'); return; }
      const id = addTxn('Paid');
      const pending = s.pending;
      set((st) => ({
        ...st,
        credits: st.credits + pack.size,
        emails: [{ id: uid('e'), to: PARENT.email, subject: `Receipt ${id}: ${pack.label}, ${gbp(pack.price)}`, at: Date.now() }, ...st.emails],
      }));
      if (pending) { book(pending.teacherId, pending.start); setBooked(fmtDateTime(pending.start)); }
      setState('paid');
    }, 900);
  };
  const backToPackages = () => navigate(from.path, { state: { from: root } });

  if (state === 'paid') {
    return (
      <Card>
        <Result
          icon={<SuccessArt title="Payment received" />}
          title={`Payment of ${gbp(pack.price)} received`}
          subTitle={`${pack.size} lesson ${pack.size === 1 ? 'credit' : 'credits'} added. We emailed receipt ${txnId} to ${PARENT.email}.${booked ? ` Your lesson on ${booked} is booked.` : ''}`}
          extra={[
            <Button key="h" onClick={() => navigate('/parent/payments')}>See payment history</Button>,
            <Button key="d" type="primary" onClick={() => navigate(booked ? '/parent' : '/parent/teachers')}>{booked ? 'See my lessons' : 'Book a lesson'}</Button>,
          ]}
        />
      </Card>
    );
  }
  if (state === 'cancelled') {
    return (
      <Card>
        <Result status="info" title="Payment cancelled" subTitle="We did not charge your card. Your lesson time is not booked yet."
          extra={[<Button key="b" onClick={() => navigate(root.path)}>Back to {root.label.toLowerCase()}</Button>, <Button key="r" type="primary" onClick={() => setState('form')}>Return to checkout</Button>]} />
      </Card>
    );
  }
  return (
    <Flex vertical gap={24}>
      <PageHead back={{ label: from.label, onClick: backToPackages }} title="Checkout" sub="Secure card payment by Stripe. Crown English does not see or store your card." />
      <SummaryLayout
        summary={
          <Card title={<IconTitle icon={<FileTextOutlined />}>Order summary</IconTitle>}>
            <Zone>
              <FactList items={[
                { label: 'Package', value: pack.label },
                { label: 'Plan', value: `${s.plan} ${s.plan === 1 ? 'lesson' : 'lessons'} a week` },
              ]} />
            </Zone>
            <Zone>
              <FactList items={[
                { label: 'Price before VAT', value: gbp(pack.price - vat) },
                { label: 'VAT 20%', value: gbp(vat) },
                { label: <strong>Total</strong>, value: <strong>{gbp(pack.price)}</strong> },
              ]} />
            </Zone>
            <Flex vertical gap={8} style={{ marginTop: 20 }}>
              <Button type="primary" block loading={busy} icon={<LockOutlined />} onClick={pay}>Pay {gbp(pack.price)}</Button>
              <Button block disabled={busy} onClick={() => { addTxn('Cancelled'); setState('cancelled'); }}>Cancel payment</Button>
            </Flex>
          </Card>
        }
      >
        <Card title={<IconTitle icon={<CreditCardOutlined />}>Card payment</IconTitle>}>
          <Row gutter={[16, 16]}>
            <Col xs={24} md={8}>
              <Field label="Card number" required hint="On the front of the card." htmlFor="card-no"
                error={state === 'failed' ? 'Your bank declined this card. We did not charge you. Check the details or use another card, then pay again.' : undefined}>
                <Input id="card-no" placeholder="1234 5678 9012 3456" defaultValue="4242 4242 4242 4242" inputMode="numeric" autoComplete="cc-number" onChange={() => state === 'failed' && setState('form')} />
              </Field>
            </Col>
            <Col xs={12} md={8}>
              <Field label="Expiry" required hint="Month and year." htmlFor="card-exp">
                <Input id="card-exp" placeholder="MM / YY" defaultValue="12 / 29" autoComplete="cc-exp" />
              </Field>
            </Col>
            <Col xs={12} md={8}>
              <Field label="CVC" required hint="3 digits on the back." htmlFor="card-cvc">
                <Input id="card-cvc" placeholder="123" defaultValue="123" inputMode="numeric" autoComplete="cc-csc" />
              </Field>
            </Col>
          </Row>
        </Card>
      </SummaryLayout>
    </Flex>
  );
}

export function Payments() {
  const { s } = useStore();
  const { gap } = useDesign();
  const open = useOpen('Payments', '/parent/payments');
  const { message } = AntApp.useApp();
  const phone = usePhone();
  const q = useQuery();
  const dates = useDateFilter(q, 'Date', 'When the payment was made.');
  const [doc, setDoc] = useState<{ t: Txn; kind: 'Receipt' | 'VAT invoice' } | null>(null);
  const bought = s.txns.filter((t) => t.status === 'Paid').reduce((n, t) => n + (PACKAGES.find((p) => p.label === t.desc)?.size ?? 0), 0);
  const status = q.get('status');
  const rows = s.txns
    .filter((t) => `${t.id} ${t.desc}`.toLowerCase().includes(q.text('q')))
    .filter((t) => (!status || t.status === status) && dates.test(t.at));
  const filtered = rows.length !== s.txns.length;

  return (
    <Flex vertical gap={24}>
      <PageHead title="Payments" sub="Your lesson credits, every transaction, and the receipt and VAT invoice of each payment."
        action={<Button icon={<CreditCardOutlined />} onClick={() => open('/parent/packages')}>Buy lessons</Button>} />
      <Row gutter={[gap, gap]}>
        <Col xs={24} sm={12} lg={8}><MetricCard label="Lesson credits left" value={s.credits} sub="Purchased lessons minus used lessons" tone="primary" icon={<WalletOutlined />} /></Col>
        <Col xs={24} sm={12} lg={8}><MetricCard label="Lessons purchased" value={bought} sub="From all paid transactions" icon={<CreditCardOutlined />} /></Col>
        <Col xs={24} sm={12} lg={8}><MetricCard label="Lessons used or booked" value={Math.max(0, bought - s.credits)} sub="Completed, no-show and booked lessons" icon={<CalendarOutlined />} /></Col>
      </Row>
      <TableCard
        title={<IconTitle icon={<CreditCardOutlined />}>Transactions</IconTitle>}
        note="Amounts in pounds sterling (GBP), VAT included."
        toolbar={
          <FilterBar
            search={{ value: q.get('q') ?? '', onSearch: (v) => q.set({ q: v }), placeholder: 'Search transactions' }}
            filters={[selectFilter(q, 'status', 'Status', 'Paid, failed or cancelled.', Object.keys(TXN_STATUS)), dates.filter]}
            onClear={() => q.set({ q: undefined, status: undefined, from: undefined, to: undefined })}
          />
        }
      >
        {(scroll) => (phone ? (
          <PhoneRows
            total={`${rows.length} ${rows.length === 1 ? 'transaction' : 'transactions'}`}
            empty={<EmptyList what="transactions" filtered={filtered} />}
            items={rows.map((t) => ({
              key: t.id, icon: <CreditCardOutlined />, tone: t.status === 'Paid' ? 'success' as const : t.status === 'Failed' ? 'error' as const : 'default' as const,
              title: `${t.desc}, ${gbp(t.amount)}`, meta: fmtDate(t.at), extra: <StatusTag status={t.status} map={TXN_STATUS} />,
              onClick: t.status === 'Paid' ? () => setDoc({ t, kind: 'Receipt' }) : undefined,
            }))}
          />
        ) : (
          <Table<Txn>
            rowKey="id"
            scroll={scroll}
            rowClassName={(t) => (t.status === 'Paid' ? 'is-clickable' : '')}
            onRow={(t) => (t.status === 'Paid' ? { onClick: () => setDoc({ t, kind: 'Receipt' }) } : {})}
            pagination={{ pageSize: 20, showSizeChanger: false, showTotal: (n) => `${n} ${n === 1 ? 'transaction' : 'transactions'}` }}
            dataSource={rows}
            locale={{ emptyText: <EmptyList what="transactions" filtered={filtered} /> }}
            columns={[
              { title: 'Date', dataIndex: 'at', width: 150, defaultSortOrder: 'descend', sorter: (a, b) => a.at - b.at, render: (v: number) => fmtDate(v) },
              { title: 'Description', dataIndex: 'desc', width: 220, responsive: ['md'] },
              { title: 'Amount', dataIndex: 'amount', width: 120, align: 'right', sorter: (a, b) => a.amount - b.amount, render: (v: number) => gbp(v) },
              { title: 'Status', dataIndex: 'status', width: 120, render: (v: string) => <StatusTag status={v} map={TXN_STATUS} /> },
              {
                title: 'Documents', key: 'docs', width: 250, responsive: ['md'],
                render: (_, t) => (t.status === 'Paid' ? (
                  <Space onClick={(e) => e.stopPropagation()}>
                    <Button icon={<FileTextOutlined />} onClick={() => setDoc({ t, kind: 'Receipt' })}>Receipt</Button>
                    <Button icon={<FileTextOutlined />} onClick={() => setDoc({ t, kind: 'VAT invoice' })}>VAT invoice</Button>
                  </Space>
                ) : <Typography.Text type="secondary">No charge</Typography.Text>),
              },
            ]}
          />
        ))}
      </TableCard>
      <Modal
        title={doc ? `${doc.kind} ${doc.t.id}` : ''}
        open={!!doc}
        onCancel={() => setDoc(null)}
        footer={[
          <Button key="c" onClick={() => setDoc(null)}>Close</Button>,
          <Button key="d" type="primary" icon={<DownloadOutlined />} onClick={() => { message.success(`${doc?.kind} ${doc?.t.id} downloaded as PDF`); setDoc(null); }}>Download PDF</Button>,
        ]}
      >
        {doc ? (
          <>
            <Segmented<'Receipt' | 'VAT invoice'> block value={doc.kind} onChange={(kind) => setDoc({ t: doc.t, kind })} options={['Receipt', 'VAT invoice']} style={{ marginBottom: 16 }} />
            <Zone title="Details" icon={<FileTextOutlined />}>
              <FactList items={[
                { label: 'Transaction ID', value: doc.t.id },
                { label: 'Date', value: fmtDateTime(doc.t.at) },
                { label: 'Lesson package', value: doc.t.desc },
                ...(doc.kind === 'VAT invoice' ? [
                  { label: 'Seller', value: 'Crown English Ltd, 12 Example Street, London' },
                  { label: 'VAT number', value: 'GB 000 0000 00' },
                  { label: 'Billed to', value: `${PARENT.name}, Calle Ejemplo 5, Madrid` },
                ] : []),
              ]} />
            </Zone>
            <Zone title="Amounts" icon={<WalletOutlined />}>
              <FactList items={[
                ...(doc.kind === 'VAT invoice' ? [
                  { label: 'Net amount', value: gbp(doc.t.amount / 1.2) },
                  { label: 'VAT 20%', value: gbp(doc.t.amount - doc.t.amount / 1.2) },
                ] : []),
                { label: <strong>Amount paid</strong>, value: <strong>{gbp(doc.t.amount)}</strong> },
              ]} />
            </Zone>
          </>
        ) : null}
      </Modal>
    </Flex>
  );
}

export function RecordingLink() {
  const { id } = useParams();
  const { s } = useStore();
  const { message } = AntApp.useApp();
  const rec = s.recordings.find((r) => r.id === id) ?? s.recordings.find((r) => !r.deletedAt);
  if (!rec || rec.deletedAt) {
    return (
      <PublicFrame width={640}>
        <Card><Result status="warning" title="This recording is no longer available" subTitle="Recordings are deleted 30 days after the lesson." /></Card>
      </PublicFrame>
    );
  }
  return (
    <PublicFrame width={880}>
      <Flex vertical gap={24}>
        <PageHead title="Lesson recording" sub={`${rec.student} with ${rec.teacher}, ${fmtDateTime(rec.at)}, ${rec.minutes} minutes`}
          action={<Button type="primary" icon={<DownloadOutlined />} onClick={() => message.success(`Recording ${rec.id} downloaded`)}>Download recording</Button>} />
        <Card>
          <Flex vertical gap={16}>
            <RecordingPlayer rec={rec} />
            <Alert type="info" showIcon title={`This secure link works until ${fmtDate(rec.at + 30 * 24 * HOUR)}.`} description="Crown English deletes each recording 30 days after the lesson." />
          </Flex>
        </Card>
      </Flex>
    </PublicFrame>
  );
}
