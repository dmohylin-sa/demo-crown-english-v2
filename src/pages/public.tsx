import { useState } from 'react';
import { Alert, App as AntApp, Button, Card, Col, DatePicker, Flex, Form, Input, Modal, Result, Row, Space, Steps, Tag, Typography, Upload } from 'antd';
import {
  CalendarOutlined, CheckCircleFilled, ExclamationCircleFilled, FileOutlined, LockOutlined, UploadOutlined, UserOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router';
import ChoiceGroup from '../design/base/components/ChoiceGroup';
import FieldLabel from '../design/base/components/FieldLabel';
import ItemList from '../design/base/components/ItemList';
import PageHead from '../design/base/components/PageHead';
import PersonAvatar, { Picture } from '../design/base/components/PersonAvatar';
import SuccessArt from '../design/base/components/SuccessArt';
import { useDesign } from '../design/base/components/DesignProvider';
import { ADMIN, DEMO_PASSWORD, ME_TEACHER, NOW, PARENT, emailOf } from '../data';
import { useStore } from '../store';
import { Field, PublicFrame } from '../ui';

const strong = (v: string) => v.length >= 8 && /[\d\W_]/.test(v);

function SignUpChoice({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  return (
    <Modal title="Who signs up?" open={open} onCancel={onClose} width={640} footer={<Button onClick={onClose}>Cancel</Button>}>
      <ChoiceGroup label="Who signs up?" columns={2} onChange={(v) => navigate(`/signup/${v}`)}
        options={[
          { value: 'parent', title: 'I am a parent', description: 'Book lessons for my child.' },
          { value: 'teacher', title: 'I am a teacher', description: 'Apply to teach on Crown English.' },
        ]} />
    </Modal>
  );
}

export function Landing() {
  const navigate = useNavigate();
  const { gap } = useDesign();
  const [choice, setChoice] = useState(false);
  const steps = [
    { icon: <UserOutlined />, title: '1. Choose a teacher', text: 'Every teacher is a native British speaker. Crown English checks the DBS certificate and the ID of each one.' },
    { icon: <CalendarOutlined />, title: '2. Book a time', text: 'See free 30-minute slots for the next 4 weeks in your own time zone, and book in 2 clicks.' },
    { icon: <VideoCameraOutlined />, title: '3. Learn in the live classroom', text: 'One-to-one video lessons with slides, a pen and a whiteboard. Each lesson is recorded for safety.' },
  ];
  return (
    <PublicFrame tools={<><Button onClick={() => navigate('/login')}>Sign in</Button><Button type="primary" onClick={() => setChoice(true)}>Sign up</Button></>}>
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
          {steps.map((st) => (
            <Col xs={24} md={8} key={st.title}>
              <Card className="how-step">
                <span className="icon-chip">{st.icon}</span>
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
    <PublicFrame width={480}>
      <Card title={admin ? 'Admin sign in' : 'Sign in'}>
        <Flex vertical gap={16}>
          {admin ? <Alert type="info" showIcon title="Crown English creates admin accounts by hand. There is no admin sign-up." /> : null}
          <Form form={form} layout="vertical" requiredMark={false} initialValues={{ email: admin ? ADMIN.email : PARENT.email, password: DEMO_PASSWORD }} onFinish={submit} onValuesChange={() => setError('')}>
            <Form.Item name="email" validateFirst rules={[{ required: true, message: 'Enter your email address.' }, { type: 'email', message: 'Enter an email address, like name@example.com.' }]}
              label={<FieldLabel required hint="The email address you signed up with.">Email</FieldLabel>}>
              <Input autoComplete="username" />
            </Form.Item>
            <Form.Item name="password" validateStatus={error ? 'error' : undefined} help={error || undefined} rules={[{ required: true, message: 'Enter your password.' }]}
              label={<FieldLabel required hint="Capital and small letters count.">Password</FieldLabel>}>
              <Input.Password autoComplete="current-password" />
            </Form.Item>
            <Flex justify="space-between" align="center" gap={8} wrap>
              <Button onClick={() => setForgot(true)}>Forgot password?</Button>
              <Button type="primary" size="large" htmlType="submit">Sign in</Button>
            </Flex>
          </Form>
          {admin ? null : (
            <Typography.Text type="secondary">
              New here? <Button type="link" style={{ paddingInline: 0 }} onClick={() => navigate('/signup/parent')}>Sign up as a parent</Button> or{' '}
              <Button type="link" style={{ paddingInline: 0 }} onClick={() => navigate('/signup/teacher')}>apply as a teacher</Button>
            </Typography.Text>
          )}
        </Flex>
      </Card>
      <Modal
        title="Reset your password"
        open={forgot}
        onCancel={() => setForgot(false)}
        okText="Send reset link"
        cancelText="Back to sign in"
        okButtonProps={{ disabled: !resetEmail.trim() }}
        onOk={() => { setForgot(false); message.success(`Reset link sent to ${resetEmail}`); }}
      >
        <Field label="Email" required hint="We email a link that sets a new password." htmlFor="reset-email">
          <Input id="reset-email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} />
        </Field>
      </Modal>
    </PublicFrame>
  );
}

function SignupForm({ teacher, onDone }: { teacher?: boolean; onDone: (email: string) => void }) {
  return (
    <Form layout="vertical" requiredMark={false} onFinish={(v) => onDone(v.email)}>
      {teacher ? null : (
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item name="first" rules={[{ required: true, message: 'Enter your first name.' }]} label={<FieldLabel required hint="As on your bank card.">First name</FieldLabel>}>
              <Input autoComplete="given-name" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="last" rules={[{ required: true, message: 'Enter your last name.' }]} label={<FieldLabel required hint="Shown to your teachers.">Last name</FieldLabel>}>
              <Input autoComplete="family-name" />
            </Form.Item>
          </Col>
        </Row>
      )}
      <Form.Item name="email" validateFirst rules={[{ required: true, message: 'Enter your email address.' }, { type: 'email', message: 'Enter an email address, like name@example.com.' }]}
        label={<FieldLabel required hint="We send a verification link to this address.">Email</FieldLabel>}>
        <Input autoComplete="email" placeholder="name@example.com" />
      </Form.Item>
      <Form.Item
        name="password"
        rules={[{ validator: (_, v) => (strong(v ?? '') ? Promise.resolve() : Promise.reject(new Error('Use 8 characters or more, with a number or a special character.'))) }]}
        label={<FieldLabel required hint="8 characters or more, with a number or a special character.">Password</FieldLabel>}
      >
        <Input.Password autoComplete="new-password" />
      </Form.Item>
      <Form.Item
        name="confirm"
        dependencies={['password']}
        rules={[({ getFieldValue }) => ({ validator: (_, v) => (v && v === getFieldValue('password') ? Promise.resolve() : Promise.reject(new Error('The two passwords do not match.'))) })]}
        label={<FieldLabel required hint="Type the same password again.">Confirm password</FieldLabel>}
      >
        <Input.Password autoComplete="new-password" />
      </Form.Item>
      <Flex justify="flex-end">
        <Button type="primary" size="large" htmlType="submit">{teacher ? 'Create teacher account' : 'Create parent account'}</Button>
      </Flex>
    </Form>
  );
}

export function ParentSignup() {
  const navigate = useNavigate();
  const { set, email } = useStore();
  const { message } = AntApp.useApp();
  const [sent, setSent] = useState('');
  return (
    <PublicFrame width={sent ? 640 : 480}>
      {sent ? (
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
      ) : (
        <Card title="Sign up as a parent">
          <SignupForm onDone={(e) => { email(e, 'Verify your Crown English account'); setSent(e); }} />
        </Card>
      )}
    </PublicFrame>
  );
}

export function TeacherSignup() {
  const navigate = useNavigate();
  const { s, set, email } = useStore();
  const [sent, setSent] = useState('');
  const start = () => {
    set((st) => ({ ...st, application: st.application ?? { step: 0, name: '', phone: '', dob: '', bio: '', photo: false, docs: [], slots: [], submitted: false } }));
    navigate('/onboarding');
  };
  return (
    <PublicFrame width={sent ? 640 : 480}>
      <Flex vertical gap={16}>
        {s.application ? (
          <Alert
            type="info"
            showIcon
            title={s.application.submitted ? 'You sent your application' : 'Continue your application'}
            description={s.application.submitted ? 'See its status and any feedback from the admin.' : `Your draft is saved at step ${s.application.step + 1} of 4.`}
            action={<Button onClick={() => navigate('/onboarding')}>{s.application.submitted ? 'See status' : 'Continue'}</Button>}
          />
        ) : null}
        {sent ? (
          <Card>
            <Result
              status="info"
              title="Check your email"
              subTitle={`We sent a verification link to ${sent}. Your profile stays hidden from parents until an admin approves it.`}
              extra={<Button type="primary" onClick={start}>Open the link and start onboarding</Button>}
            />
          </Card>
        ) : (
          <Card title="Apply as a teacher">
            <SignupForm teacher onDone={(e) => { email(e, 'Verify your Crown English teacher account'); setSent(e); }} />
          </Card>
        )}
      </Flex>
    </PublicFrame>
  );
}

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIMES = ['15:00', '15:30', '16:00', '16:30', '17:00', '17:30'];
const DOC_FIELDS = [
  { key: 'DBS certificate', required: true, hint: 'Enhanced DBS, issued in the last 3 years.' },
  { key: 'Photo ID', required: true, hint: 'Passport or driving licence.' },
  { key: 'Teaching certificate', required: false, hint: 'For example CELTA, TEFL or PGCE.' },
];

export function Onboarding() {
  const navigate = useNavigate();
  const { s, set } = useStore();
  const { message } = AntApp.useApp();
  const [errs, setErrs] = useState<Record<string, string>>({});
  const a = s.application ?? { step: 0, name: '', phone: '', dob: '', bio: '', photo: false, docs: [], slots: [], submitted: false };
  const patch = (p: Partial<typeof a>) => { setErrs({}); set((st) => ({ ...st, application: { ...a, ...p } })); };
  const mine = s.teachers.find((t) => t.id === 'tnew');

  // One message per field, next to the field that needs it (B10).
  const checks: (() => Record<string, string>)[] = [
    () => ({
      ...(a.name.trim() ? {} : { name: 'Enter your full legal name.' }),
      ...(a.dob ? {} : { dob: 'Choose your date of birth.' }),
      ...(a.phone.trim() ? {} : { phone: 'Enter your phone number.' }),
    }),
    () => ({
      ...(a.bio.trim().length >= 40 ? {} : { bio: `Write 40 characters or more. You have ${a.bio.trim().length}.` }),
      ...(a.photo ? {} : { photo: 'Add a profile photo.' }),
    }),
    () => Object.fromEntries(DOC_FIELDS.filter((d) => d.required && !a.docs.includes(d.key)).map((d) => [d.key, `Upload your ${d.key}.`])),
    (): Record<string, string> => (a.slots.length >= 2 ? {} : { slots: 'Choose 2 time slots or more.' }),
  ];

  const next = () => {
    const problems = checks[a.step]();
    if (Object.keys(problems).length) { setErrs(problems); return; }
    if (a.step < 3) { patch({ step: a.step + 1 }); return; }
    set((st) => ({
      ...st,
      application: { ...a, submitted: true },
      teachers: [
        ...st.teachers.filter((t) => t.id !== 'tnew'),
        {
          id: 'tnew', name: a.name.trim(), headline: 'New teacher application', bio: a.bio.trim(), quals: a.docs.includes('Teaching certificate') ? ['Teaching certificate'] : [], tags: [],
          status: 'pending', signedUp: NOW, completeness: 100, booked: 0, days: [1, 2, 3, 4, 5], hours: [15, 15.5, 16],
          docs: a.docs.map((d) => ({ kind: d as 'DBS certificate', file: `${d.toLowerCase().replace(/ /g, '-')}.pdf` })),
        },
      ],
      users: [...st.users.filter((u) => u.id !== 'U-2099'), { id: 'U-2099', name: a.name.trim(), email: 'new.teacher@example.com', role: 'Teacher', status: 'Pending', joined: NOW }],
    }));
    message.success('Application sent to the Crown English admin');
  };

  const body = [
    <Row gutter={[16, 16]} key="s1">
      <Col xs={24} md={12}>
        <Field label="Full legal name" required hint="As on your photo ID." htmlFor="ob-name" error={errs.name}>
          <Input id="ob-name" value={a.name} onChange={(e) => patch({ name: e.target.value })} autoComplete="name" />
        </Field>
      </Col>
      <Col xs={24} md={6}>
        <Field label="Date of birth" required hint="You must be 18 or older." error={errs.dob}>
          <DatePicker style={{ width: '100%' }} value={a.dob ? dayjs(a.dob) : null} defaultPickerValue={dayjs(NOW).subtract(30, 'year')} format="D MMM YYYY"
            onChange={(d) => patch({ dob: d ? d.format('YYYY-MM-DD') : '' })} disabledDate={(d) => d.isAfter(dayjs(NOW).subtract(18, 'year'))} />
        </Field>
      </Col>
      <Col xs={24} md={6}>
        <Field label="Phone" required hint="With the country code." htmlFor="ob-phone" error={errs.phone}>
          <Input id="ob-phone" value={a.phone} onChange={(e) => patch({ phone: e.target.value })} placeholder="+44 20 7946 0000" autoComplete="tel" />
        </Field>
      </Col>
    </Row>,
    <Flex vertical gap={20} key="s2">
      <Field label="Professional bio" required hint="Parents read this on your profile. 40 characters or more." htmlFor="ob-bio" error={errs.bio}>
        <Input.TextArea id="ob-bio" rows={5} showCount maxLength={600} value={a.bio} onChange={(e) => patch({ bio: e.target.value })} />
      </Field>
      <Field label="Profile photo" required hint="A clear photo of your face. JPG or PNG." error={errs.photo}>
        <Flex gap={12} align="center" wrap>
          {a.photo ? <PersonAvatar name={a.name || 'New teacher'} size={44} /> : null}
          <Upload accept=".jpg,.jpeg,.png" showUploadList={false} beforeUpload={() => { patch({ photo: true }); message.success('Profile photo added'); return false; }}>
            <Button icon={<UploadOutlined />}>{a.photo ? 'Replace photo' : 'Choose photo'}</Button>
          </Upload>
          {a.photo ? <Tag color="success" icon={<CheckCircleFilled />}>Photo added</Tag> : <Button onClick={() => { patch({ photo: true }); message.success('Sample photo added'); }}>Use a sample photo</Button>}
        </Flex>
      </Field>
    </Flex>,
    <Flex vertical gap={16} key="s3">
      <Alert type="info" showIcon icon={<LockOutlined />} title="Each file goes straight to private storage through a one-time secure link. Only Crown English admins can open it." />
      <ItemList
        label="Documents"
        items={DOC_FIELDS.map((d) => {
          const has = a.docs.includes(d.key);
          const problem = errs[d.key];
          return {
            key: d.key,
            icon: has ? <CheckCircleFilled /> : d.required ? <ExclamationCircleFilled /> : <FileOutlined />,
            tone: has ? 'success' as const : problem ? 'error' as const : d.required ? 'warning' as const : 'default' as const,
            title: d.required ? d.key : `${d.key} (optional)`,
            meta: problem ? <Typography.Text type="danger">{problem}</Typography.Text> : `${d.hint} PDF, JPG or PNG.`,
            extra: <Tag color={has ? 'success' : d.required ? 'warning' : 'default'}>{has ? 'Uploaded' : d.required ? 'Missing' : 'Not added'}</Tag>,
            action: (
              <>
                {has ? null : <Button onClick={() => { patch({ docs: [...a.docs, d.key] }); message.success(`Sample ${d.key} uploaded`); }}>Use a sample file</Button>}
                <Upload accept=".pdf,.jpg,.jpeg,.png" showUploadList={false} beforeUpload={() => { patch({ docs: [...a.docs.filter((x) => x !== d.key), d.key] }); message.success(`${d.key} uploaded`); return false; }}>
                  <Button icon={<UploadOutlined />}>{has ? 'Replace file' : 'Choose file'}</Button>
                </Upload>
              </>
            ),
          };
        })}
      />
    </Flex>,
    <Flex vertical gap={14} key="s4">
      <Typography.Text type="secondary">Choose the 30-minute slots you teach each week, in UK time. Leave a slot empty to keep a break between lessons.</Typography.Text>
      <div className="slot-grid is-rows" role="group" aria-label="Weekly availability">
        {WEEK.map((d) => (
          <div className="slot-day" key={d}>
            <span className="slot-day-name">{d}</span>
            <div className="slot-day-slots">
              {TIMES.map((t) => {
                const key = `${d} ${t}`;
                return (
                  <Tag.CheckableTag key={key} checked={a.slots.includes(key)} onChange={(on) => patch({ slots: on ? [...a.slots, key] : a.slots.filter((x) => x !== key) })}>{t}</Tag.CheckableTag>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {errs.slots ? <Typography.Text type="danger">{errs.slots}</Typography.Text> : <Typography.Text type="secondary">{a.slots.length} {a.slots.length === 1 ? 'slot' : 'slots'} chosen.</Typography.Text>}
    </Flex>,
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
              extra={<Button type="primary" onClick={() => patch({ submitted: false, step: 2 })}>Update my documents</Button>} />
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
        <PageHead back={{ label: 'Teacher sign-up', onClick: () => navigate('/signup/teacher') }} title="Teacher onboarding" sub="4 steps. Your draft is saved as you go, so you can finish later." />
        <Card>
          <Flex vertical gap={24}>
            <Steps size="small" current={a.step} responsive={false} titlePlacement="vertical"
              items={[{ title: 'Details' }, { title: 'Bio' }, { title: 'Documents' }, { title: 'Availability' }]} />
            {body[a.step]}
            <Flex className="action-bar" justify="space-between" gap={8} wrap>
              <Space wrap>
                <Button disabled={a.step === 0} onClick={() => patch({ step: a.step - 1 })}>Back</Button>
                <Button onClick={() => { message.success('Draft saved. Return from the teacher sign-up page.'); navigate('/signup/teacher'); }}>Save and return later</Button>
              </Space>
              <Button type="primary" onClick={next}>{a.step === 3 ? 'Send application' : 'Continue'}</Button>
            </Flex>
          </Flex>
        </Card>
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
        <h1 className="section-title" style={{ textAlign: 'center' }}>Who is learning today?</h1>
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
          <Input.Password id="gate-pw" autoFocus value={pw} onChange={(e) => { setPw(e.target.value); setErr(''); }} onPressEnter={openParent} />
        </Field>
      </Modal>
    </PublicFrame>
  );
}
