import { useEffect, useState, type ReactNode } from 'react';
import { App as AntApp, Badge, Button, Layout, Menu } from 'antd';
import {
  AuditOutlined, BellOutlined, BookOutlined, CalendarOutlined, CheckCircleOutlined, CloseCircleOutlined, DollarOutlined,
  ExperimentOutlined, HomeOutlined, MenuOutlined, MessageOutlined, PercentageOutlined, ReadOutlined, SolutionOutlined,
  SwapOutlined, TeamOutlined, UserOutlined, VideoCameraOutlined, WalletOutlined, WarningOutlined,
} from '@ant-design/icons';
import { Outlet, useLocation, useNavigate } from 'react-router';
import DarkIsland from './design/base/components/DarkIsland';
import { useDesign } from './design/base/components/DesignProvider';
import DetailDrawer from './design/base/components/DetailDrawer';
import HeaderAction, { HeaderTask } from './design/base/components/HeaderAction';
import ItemList from './design/base/components/ItemList';
import UserMenu from './design/base/components/UserMenu';
import { fmtDateTime, photoOf, type Notice, type Role } from './data';
import { DemoDrawer } from './demo';
import { useMarkSeen, useNewCounts, useStore } from './store';
import type { From } from './ui';

const { Header, Sider, Content } = Layout;

type NavItem = { key: string; label: string; icon: ReactNode; badge?: keyof ReturnType<typeof useNewCounts> };

const NAV: Record<Role, NavItem[]> = {
  parent: [
    { key: '/parent', label: 'Dashboard', icon: <HomeOutlined /> },
    { key: '/parent/teachers', label: 'Teachers', icon: <TeamOutlined /> },
    { key: '/parent/messages', label: 'Messages', icon: <MessageOutlined />, badge: 'parentMessages' },
    { key: '/parent/payments', label: 'Payments', icon: <WalletOutlined /> },
  ],
  student: [{ key: '/student', label: 'My lessons', icon: <HomeOutlined /> }],
  teacher: [
    { key: '/teacher', label: 'Dashboard', icon: <HomeOutlined /> },
    { key: '/teacher/messages', label: 'Messages', icon: <MessageOutlined />, badge: 'teacherMessages' },
    { key: '/teacher/completed', label: 'Completed lessons', icon: <CheckCircleOutlined /> },
    { key: '/teacher/students', label: 'Students', icon: <TeamOutlined /> },
    { key: '/teacher/library', label: 'Lesson library', icon: <ReadOutlined /> },
    { key: '/teacher/earnings', label: 'Earnings', icon: <DollarOutlined /> },
  ],
  admin: [
    { key: '/admin', label: 'Home', icon: <HomeOutlined /> },
    { key: '/admin/vetting', label: 'Teacher vetting', icon: <SolutionOutlined />, badge: 'applications' },
    { key: '/admin/incidents', label: 'Incidents', icon: <WarningOutlined />, badge: 'incidents' },
    { key: '/admin/chat-audit', label: 'Chat audit', icon: <AuditOutlined />, badge: 'alerts' },
    { key: '/admin/recordings', label: 'Recordings', icon: <VideoCameraOutlined /> },
    { key: '/admin/users', label: 'Users', icon: <UserOutlined /> },
    { key: '/admin/content', label: 'Lesson content', icon: <BookOutlined /> },
    { key: '/admin/commission', label: 'Commission', icon: <PercentageOutlined /> },
  ],
};

/** Pages without a sidebar item of their own: after a reload or from a shared link, their usual parent is selected (B15). */
const PARENT_OF: Record<string, string> = { '/parent/packages': '/parent/payments', '/parent/checkout': '/parent/payments', '/teacher/report': '/teacher/completed' };

const roleOfPath = (p: string): Role | null => (['parent', 'student', 'teacher', 'admin'] as Role[]).find((r) => p === `/${r}` || p.startsWith(`/${r}/`)) ?? null;

const NOTICE_ICON: Record<Notice['kind'], { icon: ReactNode; tone: 'primary' | 'success' | 'warning' }> = {
  booking: { icon: <CalendarOutlined />, tone: 'primary' },
  moved: { icon: <SwapOutlined />, tone: 'success' },
  declined: { icon: <CloseCircleOutlined />, tone: 'warning' },
};

/** The teacher's bookings and reschedule results, behind the bell in the header (UX27, B18). */
function NoticesDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s } = useStore();
  useMarkSeen(open ? s.notices.map((n) => `notice:${n.id}`) : []);
  return (
    <DetailDrawer open={open} onClose={onClose} title="Bookings and changes" subtitle="A parent can move a lesson up to 12 hours before it starts. The system answers at once.">
      <ItemList variant="cards" empty="No bookings or changes yet."
        items={s.notices.map((n) => ({ key: n.id, ...NOTICE_ICON[n.kind], title: n.text, meta: fmtDateTime(n.at) }))} />
    </DetailDrawer>
  );
}

export default function Shell() {
  const { brand, darkSider } = useDesign();
  const { s, set, me } = useStore();
  const { message } = AntApp.useApp();
  const location = useLocation();
  const { pathname } = location;
  const navigate = useNavigate();
  const counts = useNewCounts();
  const [phone, setPhone] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [acct, setAcct] = useState(false);
  const [demo, setDemo] = useState(false);
  const [notices, setNotices] = useState(false);

  // The address decides the role, so a copied link opens the right side of the product.
  const pathRole = roleOfPath(pathname);
  const role: Role = pathRole ?? s.role ?? 'parent';
  useEffect(() => {
    if (s.role !== role) set((st) => ({ ...st, role }));
  }, [role, s.role, set]);

  // The open phone nav closes on Esc and on a tap outside it (UX16).
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setNavOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navOpen]);

  const items = NAV[role];
  // While a detail page is open, the sidebar keeps the page the person came from (B15); a page with its own item selects that item.
  const origin = (location.state as { from?: From } | null)?.from;
  const parentPage = Object.entries(PARENT_OF).find(([path]) => pathname === path || pathname.startsWith(`${path}/`))?.[1];
  const section = parentPage ?? items.filter((i) => pathname === i.key || pathname.startsWith(`${i.key}/`)).sort((a, b) => b.key.length - a.key.length)[0]?.key;
  const ownItem = items.some((i) => i.key === pathname);
  const selected = !ownItem && origin && items.some((i) => i.key === origin.nav) ? origin.nav : section;

  // The tab title follows the selected page (B2).
  const pageName = items.find((i) => i.key === selected)?.label;
  const product = brand.name ?? 'Crown English';
  useEffect(() => {
    document.title = pageName ? `${pageName} - ${product}` : product;
    return () => { document.title = product; };
  }, [pageName, product]);

  const logo = (
    <span className="brand">
      <span className="brand-mark">{brand.mark}</span>
      <span className="brand-name">{product}</span>
    </span>
  );

  // The parent's main task, within reach on every page (UX27). It opens the list of teachers, where a booking starts.
  const bookLesson = () => {
    if (pathname === '/parent/teachers') message.info('Choose a teacher on this page to see free times and book.');
    else navigate('/parent/teachers');
  };

  const signOut = () => {
    setAcct(false);
    set((st) => ({ ...st, role: null }));
    navigate(role === 'admin' ? '/admin/login' : '/login');
    message.success('You are signed out. All session tokens are cleared.');
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* `sidebar: 'dark'` in design.config.ts makes the sidebar a dark block on the light page (UX47); otherwise DarkIsland changes nothing. */}
      <DarkIsland when={darkSider}>
        <Sider theme="light" width={232} className={darkSider ? 'app-sider ds-dark' : 'app-sider'} breakpoint="lg" collapsedWidth={0} trigger={null}
          collapsed={phone && !navOpen} onBreakpoint={(below) => { setPhone(below); setNavOpen(false); }}>
          {phone ? null : <div className="sider-brand">{logo}</div>}
          <Menu mode="inline" selectedKeys={selected ? [selected] : []} onClick={({ key }) => { navigate(key); setNavOpen(false); }}
            items={items.map((i) => {
              const fresh = i.badge && i.key !== selected ? counts[i.badge] : 0;
              return { key: i.key, icon: i.icon, label: fresh ? <span className="tab-with-badge">{i.label}<Badge count={fresh} size="small" /></span> : i.label };
            })} />
        </Sider>
      </DarkIsland>
      {phone && navOpen ? <div className="nav-scrim" aria-hidden="true" onClick={() => setNavOpen(false)} /> : null}
      <Layout>
        <Header className="app-header">
          {phone ? (
            <>
              <Button type="text" icon={<MenuOutlined />} aria-label="Menu" aria-expanded={navOpen} onClick={() => setNavOpen((o) => !o)} />
              {logo}
            </>
          ) : null}
          <span className="spacer" />
          {role === 'parent' ? (
            <div className="header-tasks"><HeaderTask primary label="Book a lesson" icon={<CalendarOutlined />} onClick={bookLesson} /></div>
          ) : null}
          <div className="header-tools">
            {role === 'teacher' ? <HeaderAction label="Bookings and changes" icon={<BellOutlined />} count={counts.notices} onClick={() => setNotices(true)} phone="keep" /> : null}
            <UserMenu
              name={me.name}
              role={me.sub}
              avatar={photoOf(me.name)}
              open={acct}
              onOpenChange={setAcct}
              items={[
                ...(role === 'parent' || role === 'student'
                  ? [{ key: 'switch', label: 'Switch profile', icon: <SwapOutlined />, onClick: () => { setAcct(false); navigate('/who'); } }]
                  : []),
                { key: 'demo', label: 'Demo tools', icon: <ExperimentOutlined />, onClick: () => { setAcct(false); setDemo(true); } },
              ]}
              onSignOut={signOut}
            />
          </div>
        </Header>
        <Content><div className="content-wrap"><Outlet /></div></Content>
      </Layout>
      <DemoDrawer open={demo} onClose={() => setDemo(false)} />
      {role === 'teacher' ? <NoticesDrawer open={notices} onClose={() => setNotices(false)} /> : null}
    </Layout>
  );
}
