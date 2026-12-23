import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from 'react';
import { App as AntApp, Button, Card, Flex, Grid, Result, Tag, Tooltip, Typography } from 'antd';
import {
  AudioMutedOutlined, AudioOutlined, BookOutlined, BorderOutlined, ClearOutlined, DesktopOutlined, EditOutlined,
  EllipsisOutlined, LeftOutlined, LogoutOutlined, PoweroffOutlined, RightOutlined, StepForwardOutlined, SwapOutlined,
  VideoCameraAddOutlined, VideoCameraOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router';
import { useDesign } from '../design/base/components/DesignProvider';
import DetailDrawer from '../design/base/components/DetailDrawer';
import { SearchField } from '../design/base/components/FilterBar';
import ItemList from '../design/base/components/ItemList';
import MediaFrame from '../design/base/components/MediaFrame';
import PersonAvatar from '../design/base/components/PersonAvatar';
import ResponsiveMenu from '../design/base/components/ResponsiveMenu';
import SuccessArt from '../design/base/components/SuccessArt';
import ThemeToggle from '../design/base/components/ThemeToggle';
import { LEVEL_LABEL, firstName } from '../data';
import { DemoButton } from '../demo';
import { useStore } from '../store';
import { PublicFrame } from '../ui';

const W = 100;
const H = 56.25;

/** Full screen in a small window (a phone, upright or on its side): the people tiles on the stage (.media-frame-inset)
 *  are 120 px wide there, too narrow for buttons. */
const SMALL_WINDOW = '(max-width: 640px), (max-height: 560px)';
function subscribeStage(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange);
  window.addEventListener('resize', onChange);
  return () => {
    document.removeEventListener('fullscreenchange', onChange);
    window.removeEventListener('resize', onChange);
  };
}
const readSmallTiles = () => !!document.fullscreenElement && window.matchMedia(SMALL_WINDOW).matches;

export default function ClassroomPage() {
  const { s, set, cls, endClass } = useStore();
  const { brand } = useDesign();
  const { message, modal } = AntApp.useApp();
  const navigate = useNavigate();
  const phone = Grid.useBreakpoint().md === false;
  const smallTiles = useSyncExternalStore(subscribeStage, readSmallTiles, () => false);
  // The buttons on the people tiles need room; without it they are in the More menu.
  const tileButtons = !phone && !smallTiles;
  const isTeacher = s.role === 'teacher';
  const c = s.classroom;
  const [pen, setPen] = useState(false);
  const [switcher, setSwitcher] = useState(false);
  const [query, setQuery] = useState('');
  const [, setTick] = useState(0);
  const drawing = useRef(false);

  useEffect(() => {
    const t = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, []);

  if (!c) {
    const ended = s.lessons.find((l) => l.id === s.endedLessonId);
    return (
      <PublicFrame width={640}>
        <Card>
          {ended ? (
            isTeacher ? (
              <Result icon={<SuccessArt title="Lesson ended" />} title="The lesson ended" subTitle={`The call with ${ended.student} is closed for both sides. The recording goes to the parent by email.`}
                extra={[
                  <Button key="r" onClick={() => navigate(`/teacher/report/${ended.id}`, { state: { from: { path: '/teacher', label: 'Dashboard', nav: '/teacher' } } })}>Report this lesson</Button>,
                  <Button key="d" type="primary" onClick={() => navigate('/teacher')}>Back to dashboard</Button>,
                ]} />
            ) : (
              <Result icon={<SuccessArt title="Lesson ended" />} title="Your teacher ended the lesson" subTitle="Well done today! The video and the sound are off now."
                extra={<Button type="primary" onClick={() => navigate('/student')}>Back to my lessons</Button>} />
            )
          ) : (
            <Result status="info" title="No live lesson now" subTitle={isTeacher ? 'Start a class from your dashboard, 5 minutes before the lesson.' : 'Join your class from My lessons, 5 minutes before the lesson.'}
              extra={<Button type="primary" onClick={() => navigate(isTeacher ? '/teacher' : '/student')}>{isTeacher ? 'Back to dashboard' : 'Back to my lessons'}</Button>} />
          )}
        </Card>
      </PublicFrame>
    );
  }

  const lesson = s.lessons.find((l) => l.id === c.lessonId);
  const teacher = s.teachers.find((t) => t.id === lesson?.teacherId);
  const deck = s.decks.find((d) => d.id === c.deckId) ?? s.decks[0];
  const slide = deck.slides[Math.min(c.slide, deck.slides.length - 1)];
  const key = c.view === 'whiteboard' ? 'whiteboard' : `${deck.id}:${c.slide}`;
  const strokes = c.strokes[key] ?? [];
  const canDraw = c.view !== 'screen' && pen && (isTeacher || c.penAllowed);
  const secs = Math.max(0, Math.floor((Date.now() - c.startedAt) / 1000));
  const clock = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  const teacherSpeaks = c.teacherMic && Math.floor(secs / 3) % 2 === 0;
  const studentSpeaks = c.studentMic && !teacherSpeaks;
  const studentName = lesson?.student ?? 'Student';
  const kid = firstName(studentName);

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * W * 10) / 10, Math.round(((e.clientY - r.top) / r.height) * H * 10) / 10];
  };
  const draw = (e: PointerEvent<HTMLDivElement>, start: boolean) => {
    const [x, y] = point(e);
    set((st) => {
      if (!st.classroom) return st;
      const list = st.classroom.strokes[key] ?? [];
      const next = start ? [...list, [x, y]] : [...list.slice(0, -1), [...(list[list.length - 1] ?? []), x, y]];
      return { ...st, classroom: { ...st.classroom, strokes: { ...st.classroom.strokes, [key]: next } } };
    });
  };

  const goSlide = (d: number) => cls({ slide: Math.max(0, Math.min(deck.slides.length - 1, c.slide + d)), view: 'slides' });
  const loadDeck = (id: string) => {
    const d = s.decks.find((x) => x.id === id);
    cls({ deckId: id, slide: 0, view: 'slides' });
    setSwitcher(false);
    message.success(`Lesson "${d?.title}" loaded for both sides`);
  };
  const nextDeck = () => {
    const same = s.decks.filter((d) => d.level === deck.level);
    const nxt = same[same.findIndex((d) => d.id === deck.id) + 1];
    if (nxt) loadDeck(nxt.id);
    else message.info(`"${deck.title}" is the last lesson of the ${deck.level} level. Use Switch lesson to choose another one.`);
  };
  const end = () => modal.confirm({
    title: 'End the lesson?',
    content: `The call ends at once for you and for ${studentName}. You cannot reopen it.`,
    okText: 'End lesson',
    okButtonProps: { danger: true },
    cancelText: 'Back to the lesson',
    onOk: () => { endClass(); message.success(`Lesson with ${studentName} ended`); },
  });
  const leave = () => { navigate('/student'); message.success('You left the classroom. You can join again from My lessons.'); };
  const clear = () => cls({ strokes: { ...c.strokes, [key]: [] } });

  const found = s.decks.filter((d) => `${d.level} ${d.title} unit ${d.unit}`.toLowerCase().includes(query.toLowerCase()));

  const round = (label: string, icon: ReactNode, onClick: () => void, opts: { on?: boolean; disabled?: boolean; reason?: string } = {}) => (
    <Tooltip title={opts.disabled && opts.reason ? opts.reason : label} key={label}>
      <span className="stage-btn"><Button shape="circle" type={opts.on ? 'primary' : 'default'} icon={icon} aria-label={label} disabled={opts.disabled} onClick={onClick} /></span>
    </Tooltip>
  );

  const shareBtn = round(c.view === 'screen' ? 'Stop sharing your screen' : 'Share your screen', <DesktopOutlined />, () => cls({ view: c.view === 'screen' ? 'slides' : 'screen' }), { on: c.view === 'screen' });
  const boardBtn = round(c.view === 'whiteboard' ? 'Back to the slides' : 'Open the whiteboard', <BorderOutlined />, () => cls({ view: c.view === 'whiteboard' ? 'slides' : 'whiteboard' }), { on: c.view === 'whiteboard' });
  const penBtn = (allowed: boolean, reason?: string) =>
    round(pen && allowed ? 'Put the pen down' : 'Draw with the pen', <EditOutlined />, () => setPen(!pen), { on: pen && allowed, disabled: !allowed || c.view === 'screen', reason: c.view === 'screen' ? 'The pen works on slides and on the whiteboard.' : reason });

  const teacherControls = (
    <>
      {round('Previous slide', <LeftOutlined />, () => goSlide(-1), { disabled: c.view !== 'slides' || c.slide === 0, reason: c.view !== 'slides' ? 'Go back to the slides first.' : 'This is the first slide.' })}
      {round('Next slide', <RightOutlined />, () => goSlide(1), { disabled: c.view !== 'slides' || c.slide >= deck.slides.length - 1, reason: c.view !== 'slides' ? 'Go back to the slides first.' : 'This is the last slide.' })}
      {penBtn(true)}
      {phone ? null : shareBtn}
      {phone ? null : boardBtn}
      <ResponsiveMenu
        title="More classroom tools"
        menu={{
          items: [
            ...(phone ? [
              { key: 'share', icon: <DesktopOutlined />, label: c.view === 'screen' ? 'Stop sharing your screen' : 'Share your screen', onClick: () => cls({ view: c.view === 'screen' ? 'slides' : 'screen' }) },
              { key: 'board', icon: <BorderOutlined />, label: c.view === 'whiteboard' ? 'Back to the slides' : 'Open the whiteboard', onClick: () => cls({ view: c.view === 'whiteboard' ? 'slides' : 'whiteboard' }) },
            ] : []),
            ...(!tileButtons ? [
              { key: 'mic', icon: c.teacherMic ? <AudioOutlined /> : <AudioMutedOutlined />, label: c.teacherMic ? 'Mute' : 'Unmute', onClick: () => cls({ teacherMic: !c.teacherMic }) },
              { key: 'cam', icon: <VideoCameraOutlined />, label: c.teacherCam ? 'Stop video' : 'Start video', onClick: () => cls({ teacherCam: !c.teacherCam }) },
              { key: 'smic', icon: c.studentMic ? <AudioOutlined /> : <AudioMutedOutlined />, label: c.studentMic ? `Turn off the microphone of ${kid}` : `Turn on the microphone of ${kid}`, onClick: () => cls({ studentMic: !c.studentMic, micLocked: c.studentMic }) },
              { key: 'scam', icon: <VideoCameraOutlined />, label: c.studentCam ? `Turn off the camera of ${kid}` : `Turn on the camera of ${kid}`, onClick: () => cls({ studentCam: !c.studentCam, camLocked: c.studentCam }) },
              { key: 'spen', icon: <EditOutlined />, label: c.penAllowed ? `Take the pen from ${kid}` : `Give ${kid} the pen`, onClick: () => cls({ penAllowed: !c.penAllowed }) },
            ] : []),
            { key: 'clear', icon: <ClearOutlined />, label: 'Clear the drawing', disabled: strokes.length === 0, onClick: clear },
            { key: 'next', icon: <StepForwardOutlined />, label: 'Load the next lesson', onClick: nextDeck },
            { key: 'switch', icon: <SwapOutlined />, label: 'Switch lesson', onClick: () => setSwitcher(true) },
          ],
        }}
      >
        <Button shape="circle" icon={<EllipsisOutlined />} aria-label="More classroom tools" />
      </ResponsiveMenu>
      <Button danger type="primary" shape="round" icon={<PoweroffOutlined />} onClick={end}>{phone ? 'End' : 'End lesson'}</Button>
    </>
  );
  const studentControls = (
    <>
      {round(c.studentMic ? 'Mute' : 'Unmute', c.studentMic ? <AudioOutlined /> : <AudioMutedOutlined />, () => cls({ studentMic: !c.studentMic }), { on: !c.studentMic && !c.micLocked, disabled: c.micLocked, reason: 'Your teacher turned off your microphone.' })}
      {round(c.studentCam ? 'Stop video' : 'Start video', c.studentCam ? <VideoCameraOutlined /> : <VideoCameraAddOutlined />, () => cls({ studentCam: !c.studentCam }), { on: !c.studentCam && !c.camLocked, disabled: c.camLocked, reason: 'Your teacher turned off your camera.' })}
      {penBtn(c.penAllowed, 'You can draw when your teacher turns on your pen.')}
      <Button danger type="primary" shape="round" icon={<LogoutOutlined />} onClick={leave}>Leave</Button>
    </>
  );

  /** The two people: beside the stage, or as small tiles on it in full screen, where the browser shows the stage and
   *  nothing else. A small tile has room for the first name, and over its buttons for a smaller face. */
  const people = (onStage = false) => {
    const face = onStage && isTeacher && tileButtons ? 40 : 72;
    return (
      <>
        <MediaFrame ratio="4 / 3" className={teacherSpeaks ? 'is-speaking' : undefined} controlsShow="always"
          label={`${onStage ? firstName(teacher?.name ?? 'Teacher') : `Teacher - ${teacher?.name}`}${isTeacher ? ' (you)' : ''}`} badge={c.teacherMic ? undefined : 'Muted'}
          controls={isTeacher && tileButtons ? (
            <>
              {round(c.teacherMic ? 'Mute' : 'Unmute', c.teacherMic ? <AudioOutlined /> : <AudioMutedOutlined />, () => cls({ teacherMic: !c.teacherMic }), { on: !c.teacherMic })}
              {round(c.teacherCam ? 'Stop video' : 'Start video', c.teacherCam ? <VideoCameraOutlined /> : <VideoCameraAddOutlined />, () => cls({ teacherCam: !c.teacherCam }), { on: !c.teacherCam })}
            </>
          ) : undefined}>
          {c.teacherCam ? <PersonAvatar name={teacher?.name ?? 'Teacher'} src={teacher?.photo} size={face} /> : <span className="cam-off"><VideoCameraOutlined /> Camera off</span>}
        </MediaFrame>
        <MediaFrame ratio="4 / 3" className={studentSpeaks ? 'is-speaking' : undefined} controlsShow="always"
          label={`${onStage ? kid : `Student - ${kid}`}${isTeacher ? '' : ' (you)'}`} badge={c.micLocked && !smallTiles ? (phone || onStage ? 'Mic off by teacher' : 'Microphone off by the teacher') : c.studentMic ? undefined : 'Muted'}
          controls={isTeacher && tileButtons ? (
            <>
              {round(c.studentMic ? `Turn off the microphone of ${kid}` : `Turn on the microphone of ${kid}`, c.studentMic ? <AudioOutlined /> : <AudioMutedOutlined />,
                () => { cls({ studentMic: !c.studentMic, micLocked: c.studentMic }); message.success(`Microphone of ${kid} is ${c.studentMic ? 'off' : 'on'}`); }, { on: !c.studentMic })}
              {round(c.studentCam ? `Turn off the camera of ${kid}` : `Turn on the camera of ${kid}`, c.studentCam ? <VideoCameraOutlined /> : <VideoCameraAddOutlined />,
                () => { cls({ studentCam: !c.studentCam, camLocked: c.studentCam }); message.success(`Camera of ${kid} is ${c.studentCam ? 'off' : 'on'}`); }, { on: !c.studentCam })}
              {round(c.penAllowed ? `Take the pen from ${kid}` : `Give ${kid} the pen`, <EditOutlined />,
                () => { cls({ penAllowed: !c.penAllowed }); message.success(`${kid} ${c.penAllowed ? 'cannot draw now' : 'can now draw'}`); }, { on: c.penAllowed })}
            </>
          ) : undefined}>
          {c.studentCam ? <PersonAvatar name={studentName} size={face} /> : <span className="cam-off"><VideoCameraOutlined /> Camera off</span>}
        </MediaFrame>
      </>
    );
  };

  const stageLabel = c.view === 'slides' ? `Slide ${c.slide + 1} of ${deck.slides.length}` : c.view === 'screen' ? `Screen of ${teacher?.name}` : 'Whiteboard';

  return (
    <div className="room">
      <header className="room-bar">
        <span className="brand-mark">{brand.mark}</span>
        <div className="room-head">
          <div className="room-title">{deck.title}</div>
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>{isTeacher ? `${LEVEL_LABEL[deck.level]} - ` : ''}Unit {deck.unit} - {clock}</Typography.Text>
        </div>
        <Tooltip title="The recording runs while both people are in the room. Crown English keeps it for 30 days.">
          <span className="rec" tabIndex={0}><span className="rec-dot" />{phone ? 'Rec' : 'Recording'}</span>
        </Tooltip>
        <div className="header-tools">
          <DemoButton />
          <ThemeToggle />
        </div>
      </header>

      <div className="room-body">
        <div className="room-stage media-fit">
          <MediaFrame ratio="16 / 9" tone="light" fullscreen controlsShow="always" label={stageLabel} title="Lesson stage" inset={people(true)} controls={isTeacher ? teacherControls : studentControls}>
            <div className={`board has-controls${canDraw ? ' pen-on' : ''}`}
              onPointerDown={canDraw ? (e) => { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); draw(e, true); } : undefined}
              onPointerMove={canDraw ? (e) => { if (drawing.current) draw(e, false); } : undefined}
              onPointerUp={() => { drawing.current = false; }}>
              {c.view === 'slides' ? (
                <div>
                  <div className="slide-title">{slide.title}</div>
                  <div className="slide-body">{slide.body}</div>
                </div>
              ) : c.view === 'screen' ? (
                <div className="screen-mock">
                  <div className="screen-mock-bar"><i /><i /><i /><span>English songs for children - Browser</span></div>
                  <div className="screen-mock-body">
                    <DesktopOutlined style={{ fontSize: 28 }} />
                    <span>{isTeacher ? `${kid} sees your screen now.` : `You see the screen of ${teacher?.name}.`}</span>
                  </div>
                </div>
              ) : null}
              {c.view !== 'screen' ? (
                <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
                  {strokes.map((p, i) => <polyline key={i} points={p.length === 2 ? `${p[0]},${p[1]} ${p[0] + 0.1},${p[1] + 0.1}` : p.join(' ')} />)}
                </svg>
              ) : null}
            </div>
          </MediaFrame>
        </div>

        <div className="room-side">
          {people()}
        </div>
      </div>

      <DetailDrawer open={switcher} onClose={() => setSwitcher(false)} title="Switch lesson" subtitle="The lesson you select loads for you and for the student at once.">
        <Flex vertical gap={16}>
          <Flex><SearchField value={query} onSearch={setQuery} placeholder="Search by level or topic" /></Flex>
          <ItemList variant="cards" empty="No lesson matches the search."
            items={found.map((d) => ({
              key: d.id, icon: <BookOutlined />, tone: d.id === deck.id ? 'success' as const : 'default' as const, title: d.title,
              meta: `${LEVEL_LABEL[d.level]} - Unit ${d.unit} - ${d.slides.length} slides`,
              extra: d.id === deck.id ? <Tag color="success">In class now</Tag> : undefined,
              action: d.id === deck.id ? undefined : <Button onClick={() => loadDeck(d.id)}>Select</Button>,
            }))} />
        </Flex>
      </DetailDrawer>
    </div>
  );
}
