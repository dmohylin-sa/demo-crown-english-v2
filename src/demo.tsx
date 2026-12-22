import { useState } from 'react';
import { App as AntApp, Button, Flex, Segmented, Tooltip, Typography } from 'antd';
import {
  CreditCardOutlined, ExperimentOutlined, FileProtectOutlined, HomeOutlined, KeyOutlined, MailOutlined, ReloadOutlined,
  SwapOutlined, ThunderboltOutlined, UnorderedListOutlined, VideoCameraOutlined,
} from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router';
import ChoiceGroup from './design/base/components/ChoiceGroup';
import DetailDrawer from './design/base/components/DetailDrawer';
import FactList from './design/base/components/FactList';
import FieldLabel from './design/base/components/FieldLabel';
import ItemList from './design/base/components/ItemList';
import Zone from './design/base/components/Zone';
import { ADMIN, DEMO_PASSWORD, HOME, ME_TEACHER, PARENT, ROLE_LABEL, emailOf, fmtDateTime, type Role } from './data';
import { useStore, type State } from './store';

const ROLE_HINT: Record<Role, string> = {
  parent: 'Books lessons, pays and writes to teachers.',
  student: 'Joins the live class.',
  teacher: 'Teaches, reports and gets payouts.',
  admin: 'Vets teachers and reviews safeguarding.',
};

/** The one place for the demo tools (B9): the role switch, the scenarios, the shortcuts and the emails the system sent. */
export function DemoDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, set, reset } = useStore();
  const { message } = AntApp.useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const go = (role: Role) => {
    set((st) => ({ ...st, role }));
    onClose();
    const inRoom = pathname === '/classroom' && (role === 'teacher' || role === 'student');
    if (!inRoom) navigate(HOME[role]);
    message.success(`You now see the app as ${ROLE_LABEL[role]}`);
  };
  const scenario = (patch: Partial<State['demo']>) => set((st) => ({ ...st, demo: { ...st.demo, ...patch } }));

  return (
    <DetailDrawer open={open} onClose={onClose} title="Demo tools" subtitle="For the presenter. These tools are not part of the product.">
      <Zone title="View the app as" icon={<SwapOutlined />}>
        <ChoiceGroup label="View the app as" columns={2} value={s.role ?? undefined} onChange={go}
          options={(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, title: ROLE_LABEL[r], description: ROLE_HINT[r] }))} />
      </Zone>
      <Zone title="Demo accounts" icon={<KeyOutlined />}>
        <FactList items={[
          { key: 'p', label: 'Parent', value: <Typography.Text copyable>{PARENT.email}</Typography.Text> },
          { key: 't', label: 'Teacher', value: <Typography.Text copyable>{emailOf(s.teachers.find((t) => t.id === ME_TEACHER)?.name ?? 'teacher')}</Typography.Text> },
          { key: 'a', label: 'Admin', value: <Typography.Text copyable>{ADMIN.email}</Typography.Text> },
          { key: 'pw', label: 'Password', value: <Typography.Text copyable>{DEMO_PASSWORD}</Typography.Text> },
        ]} />
      </Zone>
      <Zone title="Scenarios" icon={<ThunderboltOutlined />}>
        <Flex vertical gap={16}>
          <div>
            <FieldLabel hint="What the bank answers at the next checkout.">Card payment</FieldLabel>
            <Segmented<State['demo']['payment']> block value={s.demo.payment} onChange={(v) => scenario({ payment: v })}
              options={[{ value: 'ok', label: 'Succeeds', icon: <CreditCardOutlined /> }, { value: 'declined', label: 'Card is declined' }]} />
          </div>
          <div>
            <FieldLabel hint="What the scan finds in the next lesson PDF an admin uploads.">Virus scan</FieldLabel>
            <Segmented<State['demo']['scan']> block value={s.demo.scan} onChange={(v) => scenario({ scan: v })}
              options={[{ value: 'clean', label: 'Clean file', icon: <FileProtectOutlined /> }, { value: 'virus', label: 'File with a virus' }]} />
          </div>
          <div>
            <FieldLabel hint="What the first check finds when a student joins a class.">Camera and microphone</FieldLabel>
            <Segmented<State['demo']['devices']> block value={s.demo.devices} onChange={(v) => scenario({ devices: v })}
              options={[{ value: 'ok', label: 'Both work', icon: <VideoCameraOutlined /> }, { value: 'blocked', label: 'Browser blocks them' }]} />
          </div>
        </Flex>
      </Zone>
      <Zone title="Shortcuts" icon={<ExperimentOutlined />}>
        <ItemList variant="cards" items={[
          {
            key: 'scope', icon: <UnorderedListOutlined />, tone: 'primary', title: 'Phase 1 scope map', meta: 'Each scope item and the screen that shows it',
            action: <Button onClick={() => { onClose(); if (!s.role) set((st) => ({ ...st, role: 'parent' })); navigate('/demo/scope'); }}>Open</Button>,
          },
          { key: 'landing', icon: <HomeOutlined />, tone: 'primary', title: 'Public landing page', meta: 'What a visitor sees before signing in', action: <Button onClick={() => { onClose(); navigate('/'); }}>Open</Button> },
          {
            key: 'reset', icon: <ReloadOutlined />, title: 'Demo data', meta: 'Bookings, messages, payments and reports',
            action: <Button onClick={() => { reset(); message.success('Demo data reset to the start state'); }}>Reset</Button>,
          },
        ]} />
      </Zone>
      <Zone title={`Emails the system sent (${s.emails.length})`} icon={<MailOutlined />}>
        <ItemList variant="cards" empty="No emails yet. Book a lesson or send a message."
          items={s.emails.map((e) => ({
            key: e.id, icon: <MailOutlined />, title: e.subject, meta: `To ${e.to} - ${fmtDateTime(e.at)}`,
            action: e.link ? <Button onClick={() => { onClose(); navigate(e.link!); }}>Open link</Button> : undefined,
          }))} />
      </Zone>
    </DetailDrawer>
  );
}

/** The Demo tools as one icon in a bar without a user menu (the public pages, the classroom). */
export function DemoButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tooltip title="Demo tools">
        <Button type="text" shape="circle" className="header-icon" icon={<ExperimentOutlined />} aria-label="Demo tools" aria-expanded={open} onClick={() => setOpen(true)} />
      </Tooltip>
      <DemoDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}
