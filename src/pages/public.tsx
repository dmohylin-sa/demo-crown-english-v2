import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, App as AntApp, Button, Card, Col, DatePicker, Flex, Form, Input, Modal, Result, Row, Space, Tooltip, Typography, Upload } from 'antd';
import {
  CalendarOutlined, FileTextOutlined, HomeOutlined, LockOutlined, MailOutlined, ReadOutlined, SolutionOutlined, TeamOutlined, UploadOutlined, UserOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router';
import ChoiceGroup from '../design/base/components/ChoiceGroup';
import FactList from '../design/base/components/FactList';
import FieldLabel from '../design/base/components/FieldLabel';
import ItemList from '../design/base/components/ItemList';
import PageHead from '../design/base/components/PageHead';
import { Picture } from '../design/base/components/PersonAvatar';
import SignInLayout from '../design/base/components/SignInLayout';
import StatusTag from '../design/base/components/StatusTag';
import StepLayout, { type LayoutStep } from '../design/base/components/StepLayout';
import SuccessArt from '../design/base/components/SuccessArt';
import ThemeToggle from '../design/base/components/ThemeToggle';
import Zone from '../design/base/components/Zone';
import { useDesign } from '../design/base/components/DesignProvider';
import signInPicture from '../assets/signin.jpg';
import { ADMIN, DEMO_PASSWORD, DOC_KINDS, ME_TEACHER, NOW, PARENT, SAMPLE_PHOTO, rememberPhoto, emailOf } from '../data';
import { DemoButton } from '../demo';
import { NEW_APPLICATION, useStore, type Application } from '../store';
import { DOC_ICON, DOC_STATUS, Field, PublicFrame, usePhone } from '../ui';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const strong = (v: string) => v.length >= 8 && /[\d\W_]/.test(v);

function SignUpChoice({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  return (
    <Modal title="Who signs up?" open={open} onCancel={onClose} width={640} footer={<Button onClick={onClose}>Cancel</Button>}>
      <ChoiceGroup label="Who signs up?" columns={2} onChange={(v) => navigate(`/signup/${v}`)}
        options={[
          { value: 'parent', icon: <TeamOutlined />, title: 'I am a parent', description: 'Book lessons for my child.' },
          { value: 'teacher', icon: <SolutionOutlined />, title: 'I am a teacher', description: 'Apply to teach on Crown English.' },
        ]} />
    </Modal>
  );
}

export function Landing() {
  const navigate = useNavigate();
  const { gap } = useDesign();
  const phone = usePhone();
  const [choice, setChoice] = useState(false);
  const steps = [
    { title: 'Choose a teacher', text: 'Every teacher is a native British speaker. Crown English checks the DBS certificate and the ID of each one.' },
    { title: 'Book a time', text: 'See free 30-minute slots for the next 4 weeks in your own time zone, and book in 2 clicks.' },
    { title: 'Learn in the live classroom', text: 'One-to-one video lessons with slides, a pen and a whiteboard. Each lesson is recorded for safety.' },
  ];
  return (
    <PublicFrame tools={<><Button onClick={() => navigate('/login')}>Sign in</Button>{phone ? null : <Button type="primary" onClick={() => setChoice(true)}>Sign up</Button>}</>}>
      <Flex vertical gap={24}>
        <div className="hero">
          <span className="eyebrow">Live English lessons for children aged 4 to 18</span>
          <h1>Native British teachers, one child at a time</h1>
          <div className="sub">Crown English connects your child with a checked British teacher for one-to-one live lessons. Book a time that suits your family, anywhere in the world.</div>
          <Space style={{ marginTop: 20 }} wrap>
            <Button size="large" onClick={() => setChoice(true)}>Sign up</Button>
            <Button size="large" onClick={() => navigate('/login')}>I have an account</Button>
          </Space>
        </div>
        <div>
          <h2 className="section-title">How it works</h2>
          <p className="section-desc">From the first visit to the first lesson in 3 steps.</p>
        </div>
        <Row gutter={[gap, gap]}>
          {steps.map((st, i) => (
            <Col xs={24} md={8} key={st.title}>
              <Card className="how-step">
                <span className="icon-chip how-number" aria-hidden="true">{i + 1}</span>
                <h3>{st.title}</h3>
                <p>{st.text}</p>
              </Card>
            </Col>
          ))}
        </Row>
      </Flex>
      <SignUpChoice open={choice} onClose={() => setChoice(false)} />
    </PublicFrame>
  );
}

/** Sign-in and sign-up (UX47): the form beside the picture. The way to the landing page and the presenter's tools sit in the corner. */
function AccountScreen({ title, sub, note, children }: { title: string; sub: string; note: ReactNode; children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="signin-page">
      <div className="header-tools signin-tools">
        <Tooltip title="Crown English home page">
          <Button type="text" shape="circle" className="header-icon" icon={<HomeOutlined />} aria-label="Crown English home page" onClick={() => navigate('/')} />
        </Tooltip>
        <DemoButton />
        <ThemeToggle />
      </div>
      <SignInLayout title={title} sub={sub} note={note} picture={{ src: signInPicture, position: '30% center' }}>{children}</SignInLayout>
    </div>
  );
}

/** A link inside a line of text. */
const InlineLink = ({ to, children }: { to: string; children: ReactNode }) => {
  const navigate = useNavigate();
  return <Button type="link" style={{ paddingInline: 0 }} onClick={() => navigate(to)}>{children}</Button>;
};

export function Login({ admin = false }: { admin?: boolean }) {
  const navigate = useNavigate();
  const { s, set } = useStore();
  const { message } = AntApp.useApp();
  const [form] = Form.useForm();
  const [error, setError] = useState('');
  const [forgot, setForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState(admin ? ADMIN.email : PARENT.email);
  const teacherEmail = emailOf(s.teachers.find((t) => t.id === ME_TEACHER)?.name ?? 'teacher');

  const submit = (v: { email: string; password: string }) => {
    if (v.password !== DEMO_PASSWORD) {
      setError('The email or the password is wrong. Check them, or reset your password.');
      return;
    }
    // The account decides the role: a teacher account opens the teacher side, any other one the parent side.
    const role = admin ? 'admin' : v.email.trim().toLowerCase() === teacherEmail ? 'teacher' : 'parent';
    set((st) => ({ ...st, role }));
    message.success(`Welcome back. You are signed in as ${v.email}`);
    navigate(role === 'admin' ? '/admin' : role === 'parent' ? '/who' : '/teacher');
  };

  return (
    <>
      <AccountScreen
        title={admin ? 'Admin sign in' : 'Sign in'}
        sub={admin ? 'For the Crown English team.' : 'For parents and teachers.'}
        note={admin ? 'Crown English creates admin accounts. There is no admin sign-up.'
          : <>New here? <InlineLink to="/signup/parent">Sign up as a parent</InlineLink> or <InlineLink to="/signup/teacher">apply as a teacher</InlineLink>.</>}
      >
        <Form form={form} layout="vertical" requiredMark={false} validateTrigger="onBlur" initialValues={{ email: admin ? ADMIN.email : PARENT.email, password: DEMO_PASSWORD }} onFinish={submit} onValuesChange={() => setError('')}>
          <Form.Item name="email" validateFirst rules={[{ required: true, message: 'Enter your email address.' }, { type: 'email', message: 'Enter an email address, like name@example.com.' }]}
            label={<FieldLabel required hint="The email address you signed up with.">Email</FieldLabel>}>
            <Input prefix={<MailOutlined />} placeholder="name@example.com" autoComplete="username" />
          </Form.Item>
          <Form.Item name="password" validateStatus={error ? 'error' : undefined} help={error || undefined} rules={[{ required: true, message: 'Enter your password.' }]}
            label={<FieldLabel required hint="Capital and small letters count.">Password</FieldLabel>}>
            <Input.Password prefix={<LockOutlined />} placeholder="Enter your password" autoComplete="current-password" />
          </Form.Item>
          <Flex vertical gap={12}>
            <Button type="primary" size="large" block htmlType="submit">Sign in</Button>
            <Button block onClick={() => setForgot(true)}>Forgot password?</Button>
          </Flex>
        </Form>
      </AccountScreen>
      <Modal
        title="Reset your password"
        open={forgot}
        onCancel={() => setForgot(false)}
        okText="Send reset link"
        cancelText="Back to sign in"
        okButtonProps={{ disabled: !EMAIL_RE.test(resetEmail.trim()) }}
        onOk={() => { setForgot(false); message.success(`Reset link sent to ${resetEmail}`); }}
      >
        <Field label="Email" required hint="We email a link that sets a new password." htmlFor="reset-email"
          error={resetEmail.trim() && !EMAIL_RE.test(resetEmail.trim()) ? 'Enter an email address, like name@example.com.' : undefined}>
          <Input id="reset-email" prefix={<MailOutlined />} placeholder="name@example.com" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} />
        </Field>
      </Modal>
    </>
  );
}

function SignupForm({ teacher, onDone }: { teacher?: boolean; onDone: (email: string) => void }) {
  return (
    <Form layout="vertical" requiredMark={false} validateTrigger="onBlur" onFinish={(v) => onDone(v.email)}>
      {teacher ? null : (
        <Row gutter={16}>
          <Col xs={24} lg={12}>
            <Form.Item name="first" rules={[{ required: true, message: 'Enter your first name.' }]} label={<FieldLabel required hint="As on your bank card.">First name</FieldLabel>}>
              <Input placeholder="e.g. Lucia" autoComplete="given-name" />
            </Form.Item>
          </Col>
          <Col xs={24} lg={12}>
            <Form.Item name="last" rules={[{ required: true, message: 'Enter your last name.' }]} label={<FieldLabel required hint="Shown to your teachers.">Last name</FieldLabel>}>
              <Input placeholder="e.g. Fernandez" autoComplete="family-name" />
            </Form.Item>
          </Col>
        </Row>
      )}
      <Form.Item name="email" validateFirst rules={[{ required: true, message: 'Enter your email address.' }, { type: 'email', message: 'Enter an email address, like name@example.com.' }]}
        label={<FieldLabel required hint="We send a verification link to this address.">Email</FieldLabel>}>
        <Input prefix={<MailOutlined />} autoComplete="email" placeholder="name@example.com" />
      </Form.Item>
      <Form.Item
        name="password"
        rules={[{ validator: (_, v) => (strong(v ?? '') ? Promise.resolve() : Promise.reject(new Error('Use 8 characters or more, with a number or a special character.'))) }]}
        label={<FieldLabel required hint="With a number or a special character.">Password</FieldLabel>}
      >
        <Input.Password prefix={<LockOutlined />} placeholder="At least 8 characters" autoComplete="new-password" />
      </Form.Item>
      <Form.Item
        name="confirm"
        dependencies={['password']}
        rules={[({ getFieldValue }) => ({ validator: (_, v) => (v && v === getFieldValue('password') ? Promise.resolve() : Promise.reject(new Error('The two passwords do not match.'))) })]}
        label={<FieldLabel required hint="Type the same password again.">Confirm password</FieldLabel>}
      >
        <Input.Password prefix={<LockOutlined />} placeholder="Repeat your password" autoComplete="new-password" />
      </Form.Item>
      <Button type="primary" size="large" block htmlType="submit">Create account</Button>
    </Form>
  );
}

export function ParentSignup() {
  const navigate = useNavigate();
  const { set, email } = useStore();
  const { message } = AntApp.useApp();
  const [sent, setSent] = useState('');
  if (!sent) {
    return (
      <AccountScreen title="Sign up as a parent" sub="One account for you and your children." note={<>Already have an account? <InlineLink to="/login">Sign in</InlineLink></>}>
        <SignupForm onDone={(e) => { email(e, 'Verify your Crown English account'); setSent(e); }} />
      </AccountScreen>
    );
  }
  return (
    <PublicFrame width={640}>
      <Card>
        <Result
          status="info"
          title="Check your email"
          subTitle={`We sent a verification link to ${sent}. You can sign in after you open the link.`}
          extra={[
            <Button key="re" onClick={() => { email(sent, 'Verify your Crown English account'); message.success(`Verification email sent again to ${sent}`); }}>Send the email again</Button>,
            <Button key="ok" type="primary" onClick={() => { set((st) => ({ ...st, role: 'parent' })); message.success('Email verified. Add your first child profile.'); navigate('/parent?add=1'); }}>Open the verification link</Button>,
          ]}
        />
      </Card>
    </PublicFrame>
  );
}

export function TeacherSignup() {
  const navigate = useNavigate();
  const { s, set, email } = useStore();
  const [sent, setSent] = useState('');
  const start = () => {
    set((st) => ({ ...st, application: st.application ?? NEW_APPLICATION }));
    navigate('/onboarding');
  };
  if (!sent) {
    return (
      <AccountScreen title="Apply as a teacher" sub="Create an account, then send your documents." note={<>Already have an account? <InlineLink to="/login">Sign in</InlineLink></>}>
        <Flex vertical gap={24}>
          {s.application ? (
            <Alert
              type="info"
              showIcon
              title={s.application.submitted ? 'You sent your application' : 'Continue your application'}
              description={s.application.submitted ? 'See its status and any feedback from the admin.' : `Your draft is saved at step ${s.application.step + 1} of 5.`}
              action={<Button onClick={() => navigate('/onboarding')}>{s.application.submitted ? 'See status' : 'Continue'}</Button>}
            />
          ) : null}
          <SignupForm teacher onDone={(e) => { email(e, 'Verify your Crown English teacher account'); setSent(e); }} />
        </Flex>
      </AccountScreen>
    );
  }
  return (
    <PublicFrame width={640}>
      <Card>
        <Result
          status="info"
          title="Check your email"
          subTitle={`We sent a verification link to ${sent}. Your profile stays hidden from parents until an admin approves it.`}
          extra={<Button type="primary" onClick={start}>Open the verification link</Button>}
        />
      </Card>
    </PublicFrame>
  );
}

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIMES = ['15:00', '15:30', '16:00', '16:30', '17:00', '17:30'];
const omit = (errs: Record<string, string>, keys: string[]) => Object.fromEntries(Object.entries(errs).filter(([k]) => !keys.includes(k)));

/** What each step still needs, one message per field, by the field that needs it (B10). */
const CHECKS: ((a: Application) => Record<string, string>)[] = [
  (a) => ({
    ...(a.name.trim() ? {} : { name: 'Enter your full legal name.' }),
    ...(a.dob ? {} : { dob: 'Choose your date of birth.' }),
    ...(a.phone.replace(/\D/g, '').length >= 8 ? {} : { phone: a.phone.trim() ? 'Enter the whole number, with the country code.' : 'Enter your phone number.' }),
  }),
  (a) => ({
    ...(a.bio.trim().length >= 40 ? {} : { bio: `Write 40 characters or more. You have ${a.bio.trim().length}.` }),
    ...(a.photo ? {} : { photo: 'Add a profile photo.' }),
  }),
  (a) => Object.fromEntries(DOC_KINDS.filter((d) => d.required && !a.docs.includes(d.kind)).map((d) => [d.kind, `Upload your ${d.kind}.`])),
  (a): Record<string, string> => (a.slots.length >= 2 ? {} : { slots: 'Choose 2 time slots or more.' }),
];

export function Onboarding() {
  const navigate = useNavigate();
  const { s, set } = useStore();
  const { message } = AntApp.useApp();
  const [errs, setErrs] = useState<Record<string, string>>({});
  const a = s.application ?? NEW_APPLICATION;
  const latest = useRef(a);
  useEffect(() => { latest.current = a; });
  const patch = (p: Partial<Application>, fixed: string[] = Object.keys(p)) => {
    setErrs((e) => omit(e, fixed));
    set((st) => ({ ...st, application: { ...(st.application ?? NEW_APPLICATION), ...p } }));
  };
  // A field shows its error as soon as it is left; the timeout lets the last change arrive first.
  const leave = (key: string) => window.setTimeout(() => {
    const problem = CHECKS[latest.current.step]?.(latest.current)[key];
    setErrs((e) => (problem ? { ...e, [key]: problem } : omit(e, [key])));
  }, 0);
  const goTo = (step: number) => { setErrs({}); patch({ step }); };
  const mine = s.teachers.find((t) => t.id === 'tnew');

  const next = () => {
    const problems = CHECKS[a.step](a);
    if (Object.keys(problems).length) setErrs(problems);
    else goTo(a.step + 1);
  };
  const send = () => {
    rememberPhoto(a.name.trim(), a.photo || undefined);
    set((st) => ({
      ...st,
      application: { ...a, submitted: true },
      teachers: [
        ...st.teachers.filter((t) => t.id !== 'tnew'),
        {
          id: 'tnew', name: a.name.trim(), headline: 'New teacher application', bio: a.bio.trim(), quals: a.docs.includes('Teaching certificate') ? ['Teaching certificate'] : [], tags: [],
          photo: a.photo || undefined, status: 'pending', signedUp: NOW, completeness: 100, booked: 0,
          days: [...new Set(a.slots.map((x) => (WEEK.indexOf(x.split(' ')[0]) + 1) % 7))],
          hours: [...new Set(a.slots.map((x) => { const [h, m] = x.split(' ')[1].split(':').map(Number); return h + m / 60; }))].sort((x, y) => x - y),
          docs: DOC_KINDS.filter((d) => a.docs.includes(d.kind)).map((d) => ({ kind: d.kind, file: `${d.kind.toLowerCase().replace(/ /g, '-')}.pdf` })),
        },
      ],
      users: [...st.users.filter((u) => u.id !== 'U-2099'), { id: 'U-2099', name: a.name.trim(), email: 'new.teacher@example.com', role: 'Teacher', status: 'Pending', joined: NOW }],
    }));
    message.success('Application sent to the Crown English admin');
  };

  const steps: LayoutStep[] = [
    {
      key: 'details', title: 'Your details', description: 'The admin compares these with your documents.',
      content: (
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <Field label="Full legal name" required hint="As on your photo ID." htmlFor="ob-name" error={errs.name}>
              <Input id="ob-name" placeholder="e.g. Emily Jane Carter" value={a.name} onChange={(e) => patch({ name: e.target.value })} onBlur={() => leave('name')} autoComplete="name" />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="Date of birth" required hint="You must be 18 or older." htmlFor="ob-dob" error={errs.dob}>
              <DatePicker id="ob-dob" style={{ width: '100%' }} placeholder="e.g. 14 Mar 1990" value={a.dob ? dayjs(a.dob) : null} defaultPickerValue={dayjs(NOW).subtract(30, 'year')} format="D MMM YYYY"
                onChange={(d) => patch({ dob: d ? d.format('YYYY-MM-DD') : '' })} onBlur={() => leave('dob')} disabledDate={(d) => d.isAfter(dayjs(NOW).subtract(18, 'year'))} />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="Phone" required hint="With the country code." htmlFor="ob-phone" error={errs.phone}>
              <Input id="ob-phone" value={a.phone} onChange={(e) => patch({ phone: e.target.value })} onBlur={() => leave('phone')} placeholder="+44 20 7946 0000" inputMode="tel" autoComplete="tel" />
            </Field>
          </Col>
        </Row>
      ),
    },
    {
      key: 'bio', title: 'Bio and photo', description: 'Parents see both on your profile after the approval.',
      content: (
        <Flex vertical gap={24}>
          <Field label="Professional bio" required hint="Your experience and how you teach. 40 characters or more." htmlFor="ob-bio" error={errs.bio}>
            <Input.TextArea id="ob-bio" rows={5} showCount maxLength={600} placeholder="e.g. I taught Year 2 in Leeds for 6 years. My lessons use stories and games." value={a.bio} onChange={(e) => patch({ bio: e.target.value })} onBlur={() => leave('bio')} />
          </Field>
          <Field label="Profile photo" required hint="A clear photo of your face. JPG or PNG." error={errs.photo}>
            <Flex gap={16} align="center" wrap>
              {a.photo ? <div style={{ width: 96, flex: 'none' }}><Picture name={a.name || 'New teacher'} src={a.photo} ratio="1 / 1" className="is-rounded" /></div> : null}
              <Upload accept=".jpg,.jpeg,.png" showUploadList={false} beforeUpload={(file) => { patch({ photo: URL.createObjectURL(file) }); message.success('Profile photo added'); return false; }}>
                <Button icon={<UploadOutlined />}>{a.photo ? 'Replace photo' : 'Choose photo'}</Button>
              </Upload>
              {a.photo ? null : <Button onClick={() => { patch({ photo: SAMPLE_PHOTO }); message.success('Sample photo added'); }}>Use a sample photo</Button>}
            </Flex>
          </Field>
        </Flex>
      ),
    },
    {
      key: 'documents', title: 'Documents', description: 'PDF, JPG or PNG. Only Crown English admins can open these files.',
      content: (
        <ItemList
          variant="cards"
          label="Documents"
          items={DOC_KINDS.map((d) => {
            const has = a.docs.includes(d.kind);
            const problem = errs[d.kind];
            const add = () => patch({ docs: [...a.docs.filter((x) => x !== d.kind), d.kind] }, [d.kind]);
            return {
              key: d.kind,
              icon: DOC_ICON[d.kind],
              tone: has ? 'success' as const : problem ? 'error' as const : d.required ? 'warning' as const : 'default' as const,
              title: d.kind,
              meta: problem ? <Typography.Text type="danger">{problem}</Typography.Text> : d.hint,
              extra: <StatusTag status={has ? 'uploaded' : d.required ? 'missing' : 'optional'} map={DOC_STATUS} />,
              action: (
                <>
                  {has ? null : <Button onClick={() => { add(); message.success(`Sample ${d.kind} uploaded`); }}>Use a sample file</Button>}
                  <Upload accept=".pdf,.jpg,.jpeg,.png" showUploadList={false} beforeUpload={() => { add(); message.success(`${d.kind} uploaded`); return false; }}>
                    <Button icon={<UploadOutlined />}>{has ? 'Replace file' : 'Choose file'}</Button>
                  </Upload>
                </>
              ),
            };
          })}
        />
      ),
    },
    {
      key: 'availability', title: 'Weekly availability', description: 'The 30-minute slots you teach each week, in UK time. Leave a slot empty for a break.',
      content: (
        <Flex vertical gap={16}>
          <div className="slot-grid is-rows" role="group" aria-label="Weekly availability">
            {WEEK.map((d) => (
              <div className="slot-day" key={d}>
                <span className="slot-day-name">{d}</span>
                <div className="slot-day-slots">
                  {TIMES.map((t) => {
                    const key = `${d} ${t}`;
                    const on = a.slots.includes(key);
                    // The slot buttons of the booking grid (UX39); here several may be on.
                    return (
                      <Button key={key} className="slot" type={on ? 'primary' : 'default'} role="checkbox" aria-checked={on} aria-label={key} onClick={() => patch({ slots: on ? a.slots.filter((x) => x !== key) : [...a.slots, key] })}>{t}</Button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          {errs.slots ? <Typography.Text type="danger">{errs.slots}</Typography.Text> : <Typography.Text type="secondary">{a.slots.length} {a.slots.length === 1 ? 'slot' : 'slots'} chosen. Choose 2 or more.</Typography.Text>}
        </Flex>
      ),
    },
    {
      key: 'check', title: 'Check and send', description: 'An admin reviews your application and we email you the decision.',
      content: (
        <div>
          <Zone title="Your details" icon={<UserOutlined />}>
            <Flex gap={16} align="flex-start" wrap>
              <div style={{ width: 96, flex: 'none' }}><Picture name={a.name || 'New teacher'} src={a.photo || undefined} ratio="1 / 1" className="is-rounded" /></div>
              <FactList items={[{ label: 'Full legal name', value: a.name }, { label: 'Date of birth', value: a.dob ? dayjs(a.dob).format('D MMMM YYYY') : undefined }, { label: 'Phone', value: a.phone }]} />
            </Flex>
          </Zone>
          <Zone title="Bio" icon={<ReadOutlined />}><Typography.Paragraph style={{ margin: 0, maxWidth: '75ch' }}>{a.bio}</Typography.Paragraph></Zone>
          <Zone title="Documents" icon={<FileTextOutlined />}>
            <FactList items={DOC_KINDS.map((d) => ({ label: d.kind, value: a.docs.includes(d.kind) ? 'Uploaded' : 'Not added (optional)' }))} />
          </Zone>
          <Zone title="Weekly availability" icon={<CalendarOutlined />}>
            <FactList items={WEEK.filter((d) => a.slots.some((x) => x.startsWith(d))).map((d) => ({ label: d, value: TIMES.filter((t) => a.slots.includes(`${d} ${t}`)).join(', ') }))} />
          </Zone>
        </div>
      ),
    },
  ];

  if (a.submitted) {
    const status = mine?.status ?? 'pending';
    return (
      <PublicFrame width={720}>
        <Card>
          {status === 'approved' ? (
            <Result icon={<SuccessArt title="Profile approved" />} title="Your profile is approved" subTitle="Parents can now see your profile and book your free slots. Connect your payout account to receive weekly payouts."
              extra={<Button type="primary" onClick={() => { set((st) => ({ ...st, role: 'teacher', stripeConnected: false })); navigate('/teacher/earnings'); }}>Set up payouts</Button>} />
          ) : status === 'rejected' ? (
            <Result status="error" title="Your application was not approved" subTitle={mine?.feedback || 'Crown English cannot offer you a place at the moment.'} />
          ) : status === 'changes' ? (
            <Result status="warning" title="The admin asked for changes" subTitle={mine?.feedback}
              extra={<Button type="primary" onClick={() => patch({ submitted: false, step: 2 })}>Update documents</Button>} />
          ) : (
            <Result status="info" title="Awaiting approval" subTitle="An admin reviews your documents. Your profile is hidden from parents until it is approved. We email you the decision." />
          )}
        </Card>
      </PublicFrame>
    );
  }

  return (
    <PublicFrame>
      <Flex vertical gap={24}>
        <PageHead back={{ label: 'Teacher sign-up', onClick: () => navigate('/signup/teacher') }} title="Teacher onboarding" sub="Your draft is saved as you go, so you can finish later."
          action={<Button onClick={() => { message.success('Draft saved. Return from the teacher sign-up page.'); navigate('/signup/teacher'); }}>Finish later</Button>} />
        <StepLayout steps={steps} current={a.step} onStep={goTo} onNext={next} onFinish={send} finishLabel="Send application" />
      </Flex>
    </PublicFrame>
  );
}

export function WhoIsLearning() {
  const navigate = useNavigate();
  const { s, set } = useStore();
  const { gap } = useDesign();
  const { message } = AntApp.useApp();
  const [ask, setAsk] = useState(false);
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');

  const openParent = () => {
    if (pw !== DEMO_PASSWORD) { setErr('This is not the account password. Try again.'); return; }
    setAsk(false); setPw('');
    set((st) => ({ ...st, role: 'parent' }));
    navigate('/parent');
  };
  const enter = (id: string, name: string) => {
    set((st) => ({ ...st, childId: id, role: 'student' }));
    message.success(`Hello ${name}!`);
    navigate('/student');
  };

  return (
    <PublicFrame width={860}>
      <Flex vertical gap={24} align="center">
        <h1 className="section-title page-head-title" style={{ textAlign: 'center' }}>Who is learning today?</h1>
        <Row gutter={[gap, gap]} style={{ width: '100%' }} justify="center">
          {s.children.map((c) => (
            <Col xs={12} sm={8} md={6} key={c.id}>
              <Card hoverable className="profile-card" role="button" tabIndex={0} aria-label={`Learn as ${c.name}`} onClick={() => enter(c.id, c.name)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enter(c.id, c.name); } }}>
                <Picture name={c.name} ratio="1 / 1" className="is-rounded" />
                <Typography.Text strong className="profile-card-name">{c.name}</Typography.Text>
              </Card>
            </Col>
          ))}
        </Row>
        <Button icon={<LockOutlined />} onClick={() => { setAsk(true); setErr(''); }}>Parent area</Button>
      </Flex>
      <Modal title="Parent area" open={ask} onCancel={() => { setAsk(false); setPw(''); }} okText="Open parent area" onOk={openParent} destroyOnHidden>
        <Field label="Account password" required hint="Enter the account password again to open the parent area." htmlFor="gate-pw" error={err}>
          <Input.Password id="gate-pw" prefix={<LockOutlined />} placeholder="Enter your password" autoComplete="current-password" autoFocus value={pw} onChange={(e) => { setPw(e.target.value); setErr(''); }} onPressEnter={openParent} />
        </Field>
      </Modal>
    </PublicFrame>
  );
}
