import { useEffect, useState } from 'react';
import { Alert, App as AntApp, Button, Card, Col, Flex, Progress, Result, Row, Tooltip, Typography } from 'antd';
import { AudioOutlined, BookOutlined, ClockCircleOutlined, LockOutlined, ReadOutlined, VideoCameraOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router';
import { useDesign } from '../design/base/components/DesignProvider';
import ItemList from '../design/base/components/ItemList';
import MediaFrame from '../design/base/components/MediaFrame';
import PageHead from '../design/base/components/PageHead';
import PersonAvatar from '../design/base/components/PersonAvatar';
import Zone, { IconTitle } from '../design/base/components/Zone';
import { fmtDate, fmtDateTime, fmtTime, until } from '../data';
import { useStore } from '../store';
import { useNow } from '../ui';

const MIN = 60_000;

export function StudentHome() {
  const { s, me } = useStore();
  const navigate = useNavigate();
  const now = useNow();
  const child = s.children.find((c) => c.id === s.childId) ?? s.children[0];
  const next = s.lessons.filter((l) => l.childId === child.id && l.status === 'booked').sort((a, b) => a.start - b.start)[0];
  const teacher = s.teachers.find((t) => t.id === next?.teacherId);
  const deck = s.decks.find((d) => d.id === next?.deckId);
  const live = s.classroom?.lessonId === next?.id;
  const open = !!next && (live || next.start - now <= 5 * MIN);
  const levelDecks = s.decks.filter((d) => d.level === child.level);
  const at = Math.max(0, levelDecks.findIndex((d) => d.id === deck?.id));
  const topics = [...levelDecks.slice(at), ...s.decks.filter((d) => d.level !== child.level)].slice(0, 5);

  return (
    <Flex vertical gap={24}>
      <PageHead title={`Hello, ${me.name}!`} sub="Your next lesson and the topics that come after it." />
      <Card title={<IconTitle icon={<VideoCameraOutlined />}>Your next lesson</IconTitle>}>
        {next && teacher ? (
          <Flex justify="space-between" align="center" gap={16} wrap>
            <Flex gap={16} align="center" style={{ minWidth: 0, flex: '1 1 320px' }}>
              <PersonAvatar name={teacher.name} src={teacher.photo} size={56} />
              <Flex vertical gap={2} style={{ minWidth: 0 }}>
                <h2 className="section-title">{deck?.title ?? 'Your lesson'}</h2>
                <Typography.Text type="secondary">With {teacher.name} - {fmtDateTime(next.start)}</Typography.Text>
                <span className="key-fact"><ClockCircleOutlined /> <strong>{live ? 'Your teacher is in the classroom' : until(next.start, now)}</strong></span>
              </Flex>
            </Flex>
            <Flex vertical align="flex-end" gap={6} className="action-bar">
              <Tooltip title={open ? undefined : `The classroom opens at ${fmtTime(next.start - 5 * MIN)}, 5 minutes before the lesson starts.`}>
                <Button type="primary" icon={<VideoCameraOutlined />} disabled={!open} onClick={() => navigate(`/student/check?lesson=${next.id}`)}>Join class</Button>
              </Tooltip>
              {open ? null : <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>Opens {fmtDate(next.start)} at {fmtTime(next.start - 5 * MIN)}</Typography.Text>}
            </Flex>
          </Flex>
        ) : <Result status="info" title="No lesson booked" subTitle="Ask your parent to book your next lesson." />}
      </Card>
      <Card title={<IconTitle icon={<ReadOutlined />}>Coming up</IconTitle>} extra={<span className="section-desc">The slides open in the live class with your teacher</span>}>
        <ItemList
          label="Topics that come next"
          items={topics.map((d, i) => ({
            key: d.id,
            icon: <BookOutlined />,
            tone: i === 0 ? 'primary' as const : 'default' as const,
            title: d.title,
            meta: `Unit ${d.unit}`,
            extra: <span className="key-fact"><LockOutlined /> {i === 0 && next ? `Opens ${fmtDate(next.start)}` : 'Opens in a later lesson'}</span>,
          }))}
        />
      </Card>
    </Flex>
  );
}

export function DeviceCheck() {
  const { s, startClass } = useStore();
  const { gap } = useDesign();
  const { message } = AntApp.useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const lesson = s.lessons.find((l) => l.id === params.get('lesson'));
  const [state, setState] = useState<'checking' | 'ok' | 'failed'>('checking');
  const [level, setLevel] = useState(0);
  const child = s.children.find((c) => c.id === s.childId) ?? s.children[0];
  const blocked = s.demo.devices === 'blocked';

  // The first check finds what the Demo tools scenario says; "Check again" follows the person allowing the devices.
  const check = (allowed: boolean) => {
    setState('checking');
    window.setTimeout(() => setState(allowed ? 'ok' : 'failed'), 900);
  };
  useEffect(() => check(!blocked), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (state !== 'ok') { setLevel(0); return; }
    const t = window.setInterval(() => setLevel(20 + Math.round(Math.random() * 60)), 350);
    return () => window.clearInterval(t);
  }, [state]);

  const back = () => navigate('/student');
  if (!lesson) return <Result status="warning" title="This lesson is not available" extra={<Button type="primary" onClick={back}>Back to my lessons</Button>} />;

  return (
    <Flex vertical gap={24}>
      <PageHead back={{ label: 'My lessons', onClick: back }} title="Camera and microphone check" sub="We check that your teacher can see you and hear you." />
      <Card>
        <Row gutter={[gap * 2, gap * 2]} align="middle">
          <Col xs={24} md={12}>
            <MediaFrame ratio="4 / 3" label={`You - ${child.name}`} badge={state === 'failed' ? 'No camera picture' : state === 'checking' ? 'Checking' : undefined}>
              <PersonAvatar name={child.name} size={72} tone={state === 'failed' ? 'neutral' : 'auto'} />
            </MediaFrame>
          </Col>
          <Col xs={24} md={12}>
            <Zone title="Microphone" icon={<AudioOutlined />}>
              <Progress percent={level} showInfo={false} aria-label="Microphone level" />
              <Typography.Text type="secondary">{state === 'ok' ? 'Say hello! The bar moves when we hear you.' : state === 'checking' ? 'Checking your camera and microphone...' : 'We cannot hear you.'}</Typography.Text>
            </Zone>
            <Zone title="Result" icon={<VideoCameraOutlined />}>
              {state === 'failed' ? (
                <Alert type="error" showIcon title="The browser blocks the camera and the microphone."
                  description="Click the camera icon in the address bar, choose Allow, then check again. Ask your parent for help."
                  action={<Button onClick={() => check(true)}>Check again</Button>} />
              ) : state === 'ok' ? (
                <Alert type="success" showIcon title="Your camera and microphone work." description="Your teacher can see you and hear you." />
              ) : <Alert type="info" showIcon title="Checking your devices. This takes a moment." />}
            </Zone>
          </Col>
        </Row>
      </Card>
      <Flex className="action-bar" justify="flex-end" align="center" gap={12} wrap>
        {state === 'ok' ? null : <Typography.Text type="secondary">You can enter when the camera and the microphone work.</Typography.Text>}
        <Button onClick={back}>Not now</Button>
        <Button type="primary" icon={<VideoCameraOutlined />} disabled={state !== 'ok'} loading={state === 'checking'}
          onClick={() => { startClass(lesson.id); message.success('You joined the class'); navigate('/classroom'); }}>
          Enter class
        </Button>
      </Flex>
    </Flex>
  );
}
