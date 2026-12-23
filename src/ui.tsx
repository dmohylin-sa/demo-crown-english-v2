import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Button, Col, DatePicker, Flex, Form, Grid, Modal, Row, Tooltip, Typography } from 'antd';
import { IdcardOutlined, LeftOutlined, RightOutlined, SafetyCertificateOutlined, TrophyOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { useDesign } from './design/base/components/DesignProvider';
import FieldLabel from './design/base/components/FieldLabel';
import { FILTER_WIDTH, type FilterDef } from './design/base/components/FilterBar';
import ItemList, { type ListItem } from './design/base/components/ItemList';
import MediaFrame, { MediaPlayer } from './design/base/components/MediaFrame';
import MetricCard from './design/base/components/MetricCard';
import PersonAvatar from './design/base/components/PersonAvatar';
import SlotGrid, { PeriodNav } from './design/base/components/SlotGrid';
import Spotlight from './design/base/components/Spotlight';
import { StageBar } from './design/base/components/StageRail';
import TableCard from './design/base/components/TableCard';
import ThemeToggle from './design/base/components/ThemeToggle';
import type { StatusMap } from './design/base/components/StatusTag';
import { DOC_KINDS, LESSON_MINUTES, LEVEL_LABEL, TZ, firstName, fmtDate, missingDocs, weeksOf, type Deck, type Recording, type Teacher, type TeacherDoc } from './data';
import { DemoButton } from './demo';

// ---- The way back (B15): a detail page names the page the person came from and returns there ----

/** `prev` is where the origin itself was opened from, so a chain of detail pages unwinds step by step. */
export type From = { path: string; label: string; nav: string; prev?: From };

/** Where this page was opened from; `fallback` is its usual parent (after a reload or from a shared link). */
export function useFrom(fallback: From) {
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: From } | null)?.from ?? fallback;
  return { ...from, back: () => navigate(from.path, from.prev ? { state: { from: from.prev } } : undefined) };
}

/** Opens a page and tells it where the person is now: `label` names this page, `nav` is its sidebar item. */
export function useOpen(label: string, nav: string) {
  const navigate = useNavigate();
  const { pathname, search, state } = useLocation();
  const here = (state as { from?: From } | null)?.from;
  return (to: string) => navigate(to, { state: { from: { path: pathname + search, label, nav, prev: here } satisfies From } });
}

// ---- List state in the address (B14): Back, a reload and a shared link keep the tab, the search and the filters ----

export function useQuery() {
  const [params, setParams] = useSearchParams();
  const get = (key: string) => params.get(key) ?? undefined;
  const set = (patch: Record<string, string | undefined>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (v) next.set(k, v);
          else next.delete(k);
        }
        return next;
      },
      { replace: true },
    );
  return { get, set, text: (key: string) => (params.get(key) ?? '').toLowerCase() };
}

type Range = [Dayjs | null, Dayjs | null] | null;
const DAY_FORMAT = 'YYYY-MM-DD';
const RANGE_PRESETS = [
  { label: 'Last 7 days', value: (): [Dayjs, Dayjs] => [dayjs().subtract(6, 'day'), dayjs()] },
  { label: 'Last 30 days', value: (): [Dayjs, Dayjs] => [dayjs().subtract(29, 'day'), dayjs()] },
  { label: 'Next 7 days', value: (): [Dayjs, Dayjs] => [dayjs(), dayjs().add(6, 'day')] },
];

/** The date range filter of a list (always the last filter, UX10), kept in the address as `from` and `to`.
 *  A range has two placeholders of its own, so in the bar its name stands before the field, not inside it. */
export function useDateFilter(q: ReturnType<typeof useQuery>, label: string, hint: string) {
  const from = q.get('from');
  const to = q.get('to');
  const value: Range = from || to ? [from ? dayjs(from) : null, to ? dayjs(to) : null] : null;
  const filter: FilterDef = {
    kind: 'custom', key: 'dates', label, hint, active: !!value,
    // The field, the name (at most 9 px a letter) and the space on its two sides, so the bar counts its room right.
    width: FILTER_WIDTH.dates + 16 + label.length * 9,
    render: ({ inDrawer }) => {
      const picker = (
        <DatePicker.RangePicker aria-label={label} allowEmpty={[true, true]} placeholder={['Start', 'End']} format={DAY_FORMAT} presets={RANGE_PRESETS} value={value}
          onChange={(v) => q.set({ from: v?.[0]?.format(DAY_FORMAT), to: v?.[1]?.format(DAY_FORMAT) })} style={{ width: inDrawer ? '100%' : FILTER_WIDTH.dates }} />
      );
      // In the panel and on a phone the field label above it carries the name.
      return inDrawer ? picker : <span className="date-filter"><span className="date-filter-name">{label}</span>{picker}</span>;
    },
  };
  const test = (ms: number) => (!from || ms >= dayjs(from).startOf('day').valueOf()) && (!to || ms <= dayjs(to).endOf('day').valueOf());
  return { filter, test };
}

/** What an empty select filter reads: the name and "all" in one phrase. */
const ALL_LABEL: Record<string, string> = {
  status: 'All statuses', level: 'All levels', category: 'All categories', sender: 'All senders', flag: 'All flags',
  teacher: 'All teachers', storage: 'Any storage', unit: 'All units', by: 'All admins', role: 'All roles',
};

/** A select filter kept in the address under `key`. A new key gets its phrase in ALL_LABEL. */
export const selectFilter = (q: ReturnType<typeof useQuery>, key: string, label: string, hint: string, options: string[] | { value: string; label: string }[]): FilterDef => ({
  kind: 'select', key, label, hint, allLabel: ALL_LABEL[key], value: q.get(key), onChange: (v) => q.set({ [key]: v }),
  options: options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o)),
});

export const EmptyList = ({ what, filtered }: { what: string; filtered: boolean }) => (
  <Typography.Text type="secondary">{filtered ? `No ${what} match the search and the filters. Clear them to see all.` : `No ${what} yet.`}</Typography.Text>
);

// ---- The card of a list page: as tall as its rows, and never taller than the window ----

/** The space between the card and the bottom of the window. */
const PAGE_END = 24;
/** A list that runs over the window by one row at most is shown whole: an inner scroll for one row is not worth it. */
const ONE_ROW = 56;
/** An overrun up to this comes out of the space under the card, so the page does not scroll for a few pixels. */
const TUCK = PAGE_END;

/**
 * TableCard for a list page, with the same props. A short list ends after its last row, with the note and the count
 * right under it; a list that does not fit fills the window and scrolls inside, as in TableCard. The card stays in its
 * fill mode either way and only its height is held at the height of the rows, so the table is never rebuilt while the
 * person types in the search. On a phone, and with fill={false} (a table under other blocks of a home), it is TableCard.
 */
export function ListCard({ className, style, minHeight = 360, ...rest }: ComponentProps<typeof TableCard>) {
  const box = useRef<HTMLDivElement>(null);
  const measure = useRef<() => void>(undefined);
  const on = !usePhone() && rest.fill !== false;
  const [fit, setFit] = useState<{ height: number; tuck: number } | null>(null);
  useLayoutEffect(() => {
    const card = box.current?.firstElementChild;
    if (!on || !card) return;
    const observer = new ResizeObserver(() => measure.current?.());
    let watched: Element | null = null;
    measure.current = () => {
      const body = card.querySelector<HTMLElement>('.ant-table-body');
      const table = body?.querySelector(':scope > table');
      // The rows area changes when the head above it does (a filter bar that wraps, a late font), the table when its rows do
      // (the next page of the list). antd builds both anew when the table starts to scroll, so the new ones are watched.
      if (body && table && table !== watched) {
        watched = table;
        observer.observe(body);
        observer.observe(table);
      }
      const at = card.getBoundingClientRect();
      // The card, plus what its rows area hides (or minus what it leaves empty); a horizontal scrollbar counts as card.
      const area = body ? body.getBoundingClientRect().height - (body.offsetHeight - body.clientHeight) : 0;
      const height = Math.ceil(at.height + (table ? table.getBoundingClientRect().height - area : 0));
      const over = height - Math.floor(window.innerHeight - at.top - window.scrollY - PAGE_END);
      const fits = over <= ONE_ROW || height <= minHeight + ONE_ROW;
      const tuck = over > 0 && over <= TUCK ? over : 0;
      setFit((f) => (!fits ? null : f?.height === height && f.tuck === tuck ? f : { height, tuck }));
    };
    const onResize = () => measure.current?.();
    observer.observe(card);
    observer.observe(card.closest('.content-wrap') ?? document.body);
    window.addEventListener('resize', onResize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      measure.current = undefined;
    };
  }, [on, minHeight]);
  // Also after every render, before the browser paints: other rows, another tab or an alert above the card.
  useLayoutEffect(() => measure.current?.());
  const held = on ? fit : null;
  return (
    <div ref={box} style={{ display: 'contents' }}>
      <TableCard {...rest} minHeight={minHeight} className={['list-card', held ? 'is-whole' : '', className].filter(Boolean).join(' ')}
        style={held ? { ...style, minHeight: held.height, maxHeight: held.height, marginBottom: -held.tuck } : style} />
    </div>
  );
}

// ---- A list on a phone (UX17): stacked rows in place of the table, the whole row tappable ----

export const usePhone = () => Grid.useBreakpoint().md === false;

export function PhoneRows({ items, empty, total }: { items: ListItem[]; empty: ReactNode; total: string }) {
  return (
    <div className="phone-rows">
      <ItemList items={items} empty={empty} />
      {items.length ? <Typography.Text type="secondary" className="phone-rows-total">{total}</Typography.Text> : null}
    </div>
  );
}

// ---- The top of every role's home (UX47, UX30, B11): one anchor for the most urgent work, the rest as cards ----

type HomeButton = { label: string; icon?: ReactNode; onClick: () => void; disabled?: boolean };
/** What the spotlight of a home says. `story` names the rows of the client's WBS behind it and never shows on the screen. */
type HomeAnchor = {
  story: string;
  /** What waits, as a sentence with its number. */
  headline: string;
  /** One line that makes it concrete: who, what, when. */
  detail: string;
  button?: HomeButton;
  picture?: { src: string; alt: string; position?: string };
};
/** Work that waits for the person. The first one of the list is the spotlight; the others are cards, with `title` and `meta`. */
export type Waiting = HomeAnchor & Pick<ListItem, 'icon' | 'tone' | 'meta'> & { key: string; title?: ReactNode };

/** `idle` is what the spotlight says when nothing waits; `facts` are 2-3 numbers that no tile or card under it repeats.
 *  The spotlight carries one message and its button, so the numbers are cards of their own: two stand beside it, three
 *  under it. */
export function HomeTop({ page, waiting, idle, facts }: {
  page: string; waiting: Waiting[]; idle: HomeAnchor; facts?: { label: string; value: ReactNode; note?: string }[];
}) {
  const { gap } = useDesign();
  const [lead, ...rest] = waiting;
  const { story, headline, detail, button, picture } = lead ?? idle;
  const beside = facts?.length === 2;
  const visual: { picture: NonNullable<HomeAnchor['picture']> } | { picture?: never } = picture && !facts ? { picture } : {};
  const spotlight = (
    <Spotlight story={story} eyebrow={page} title={headline} text={detail}
      action={button ? <Button type="primary" size="large" icon={button.icon} disabled={button.disabled} onClick={button.onClick}>{button.label}</Button> : undefined}
      {...visual} />
  );
  return (
    <>
      {facts ? (
        <Row gutter={[gap, gap]} className={beside ? 'home-lead' : undefined}>
          <Col xs={24} lg={beside ? 16 : 24}>{spotlight}</Col>
          <Col xs={24} lg={beside ? 8 : 24}>
            <Row gutter={[gap, gap]} style={{ height: '100%' }}>
              {facts.map((f) => <Col key={f.label} {...(beside ? { xs: 12, lg: 24 } : { xs: 24, sm: 8 })}><MetricCard label={f.label} value={f.value} sub={f.note} /></Col>)}
            </Row>
          </Col>
        </Row>
      ) : spotlight}
      <Attention items={rest.map((w) => ({
        key: w.key, icon: w.icon, tone: w.tone, title: w.title ?? w.headline, meta: w.meta ?? w.detail,
        action: w.button ? <Button onClick={w.button.onClick}>{w.button.label}</Button> : undefined,
      }))} />
    </>
  );
}

function Attention({ items }: { items: ListItem[] }) {
  if (!items.length) return null;
  const shown = items.slice(0, 6);
  return (
    <Flex vertical gap={12}>
      <h2 className="section-title">Needs your attention</h2>
      <ItemList variant="cards" chip="solid" columns={shown.length === 4 ? 2 : (Math.min(shown.length, 3) as 1 | 2 | 3)} label="Needs your attention" items={shown} />
    </Flex>
  );
}

// ---- Forms ----

/** A field outside an antd Form (UX21, UX31): the label and its description above the input, one error under it. */
export function Field({ label, hint, required, optional, error, htmlFor, children }: {
  label: ReactNode; hint: ReactNode; required?: boolean; optional?: boolean; error?: string; htmlFor?: string; children: ReactNode;
}) {
  return (
    <div style={{ minWidth: 0 }}>
      <FieldLabel required={required} optional={optional} hint={hint} htmlFor={htmlFor}>{label}</FieldLabel>
      <Form.Item validateStatus={error ? 'error' : undefined} help={error || undefined} style={{ marginBottom: 0 }}>{children}</Form.Item>
    </div>
  );
}

// ---- People ----

export function Person({ name, sub, photo }: { name: string; sub?: ReactNode; photo?: string }) {
  return (
    <Flex align="center" gap={10} style={{ minWidth: 0 }}>
      <PersonAvatar name={name} src={photo} size={32} />
      <span style={{ minWidth: 0 }}>
        <Typography.Text strong ellipsis style={{ display: 'block' }}>{name}</Typography.Text>
        {sub ? <Typography.Text type="secondary" ellipsis style={{ display: 'block', fontSize: 13 }}>{sub}</Typography.Text> : null}
      </span>
    </Flex>
  );
}

/** The recording of a lesson in a player (UX42): the two people on it are named. The demo has no file, so the timeline runs by itself. */
export function RecordingPlayer({ rec }: { rec: Pick<Recording, 'teacher' | 'student' | 'at' | 'minutes'> }) {
  // On a phone the stage is taller, so the player bar keeps clear of the names on the tiles.
  const phone = usePhone();
  return (
    <MediaPlayer ratio={phone ? '4 / 3' : '16 / 9'} duration={rec.minutes * 60} title="Recording of the lesson" badge={`Recorded ${fmtDate(rec.at)}`}>
      <Row gutter={12} style={{ width: '76%' }}>
        <Col span={12}><MediaFrame ratio="4 / 3" label={`Teacher - ${rec.teacher}`}><PersonAvatar name={rec.teacher} size={56} /></MediaFrame></Col>
        <Col span={12}><MediaFrame ratio="4 / 3" label={`Student - ${firstName(rec.student)}`}><PersonAvatar name={rec.student} size={56} /></MediaFrame></Col>
      </Row>
    </MediaPlayer>
  );
}

/** The time now, refreshed so that "Starts in 4 min" and the Join button stay right. */
export function useNow(everyMs = 10_000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(t);
  }, [everyMs]);
  return now;
}

// ---- Free times of a teacher: the same grid on the profile and in the "move the lesson" dialog (UX39) ----

export function SlotPicker({ teacher, taken, value, onChange }: { teacher: Teacher; taken: Set<number>; value: number | null; onChange: (start: number) => void }) {
  const [week, setWeek] = useState(0);
  const weeks = weeksOf(teacher, taken);
  const current = weeks[week];
  return (
    <Flex vertical gap={14}>
      <PeriodNav label={current.label} onPrev={() => setWeek(week - 1)} onNext={() => setWeek(week + 1)} prevDisabled={week === 0} nextDisabled={week === weeks.length - 1} prevLabel="Previous week" nextLabel="Next week" />
      <SlotGrid label={`Free times, ${current.label}`} days={current.days} value={value} onChange={onChange} empty="No free times in these days. Try the next week." />
      <Typography.Text type="secondary">Times in your time zone ({TZ}). Each lesson is {LESSON_MINUTES} minutes. Taken times are not shown.</Typography.Text>
    </Flex>
  );
}

// ---- The slides of a lesson: the same read-only preview for a teacher and an admin (B17, B22) ----

export function DeckPreview({ deck, onClose }: { deck: Deck | null; onClose: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => setN(0), [deck?.id]);
  const slide = deck?.slides[Math.min(n, deck.slides.length - 1)];
  return (
    <Modal title={deck?.title ?? ''} open={!!deck} onCancel={onClose} width={860} footer={<Button onClick={onClose}>Close preview</Button>}>
      {deck && slide ? (
        <Flex vertical gap={12}>
          <Typography.Text type="secondary">{LEVEL_LABEL[deck.level]}, unit {deck.unit}. A read-only preview: slides cannot be edited or downloaded here.</Typography.Text>
          <MediaFrame tone="light" ratio="16 / 9" fullscreen controlsShow="always" label={`Slide ${n + 1} of ${deck.slides.length}`}
            controls={
              <>
                <Tooltip title={n === 0 ? 'This is the first slide.' : 'Previous slide'}><span className="stage-btn"><Button shape="circle" icon={<LeftOutlined />} aria-label="Previous slide" disabled={n === 0} onClick={() => setN(n - 1)} /></span></Tooltip>
                <Tooltip title={n >= deck.slides.length - 1 ? 'This is the last slide.' : 'Next slide'}><span className="stage-btn"><Button shape="circle" icon={<RightOutlined />} aria-label="Next slide" disabled={n >= deck.slides.length - 1} onClick={() => setN(n + 1)} /></span></Tooltip>
              </>
            }>
            <div className="board has-controls">
              <div>
                <div className="slide-title">{slide.title}</div>
                <div className="slide-body">{slide.body}</div>
              </div>
            </div>
          </MediaFrame>
        </Flex>
      ) : null}
    </Modal>
  );
}

// ---- Documents of a teacher application: one icon per kind, and how many are there ----

export const DOC_ICON: Record<TeacherDoc['kind'], ReactNode> = {
  'DBS certificate': <SafetyCertificateOutlined />,
  'Photo ID': <IdcardOutlined />,
  'Teaching certificate': <TrophyOutlined />,
};

export const DOC_STATUS = {
  uploaded: { label: 'Uploaded', color: 'success' },
  missing: { label: 'Missing', color: 'warning' },
  optional: { label: 'Optional', color: 'default' },
} satisfies StatusMap;

/** How complete an application is, in words: "All documents uploaded", or the required ones that are missing. */
export const completenessOf = (t: Teacher) => {
  const missing = missingDocs(t);
  return missing.length ? `${missing.join(', ')} missing` : t.docs.length === DOC_KINDS.length ? 'All documents uploaded' : 'Required documents uploaded';
};

/** The uploaded documents as stages (UX24): green when every required one is there, amber while one is missing. */
export const DocsBar = ({ teacher }: { teacher: Teacher }) => (
  <StageBar total={DOC_KINDS.length} current={teacher.docs.length} tone={missingDocs(teacher).length ? 'warning' : 'success'} label={completenessOf(teacher)} />
);

// ---- Pages outside the signed-in shell: the brand top left, the tools top right ----

/** `width` centres a single-task screen (sign-in, a result); without it the page uses the full content width (UX25). */
export function PublicFrame({ children, tools, width }: { children: ReactNode; tools?: ReactNode; width?: number }) {
  const { brand } = useDesign();
  const navigate = useNavigate();
  return (
    <div className="public">
      <header className="public-bar">
        <button type="button" className="brand brand-btn" onClick={() => navigate('/')} aria-label={`${brand.name} home`}>
          <span className="brand-mark">{brand.mark}</span>
          <span className="brand-name">{brand.name}</span>
        </button>
        <span className="spacer" />
        <div className="header-tools">
          <DemoButton />
          <ThemeToggle />
        </div>
        {tools}
      </header>
      <main className={width ? 'public-main' : 'public-main content-wrap'} style={width ? { maxWidth: width } : undefined}>{children}</main>
    </div>
  );
}

// ---- Status maps: one meaning per colour in the whole app ----

export const LESSON_STATUS = {
  booked: { label: 'Booked', color: 'processing' },
  completed: { label: 'Completed', color: 'success' },
  no_show: { label: 'No-show', color: 'warning' },
} satisfies StatusMap;

export const TXN_STATUS = {
  Paid: { label: 'Paid', color: 'success' },
  Failed: { label: 'Failed', color: 'error' },
  Cancelled: { label: 'Cancelled', color: 'default' },
} satisfies StatusMap;

export const PAYOUT_STATUS = {
  Paid: { label: 'Paid', color: 'success' },
  'Carried over': { label: 'Carried over', color: 'warning', hint: 'The balance was under the payout minimum, so it moved to the next week.' },
} satisfies StatusMap;

export const VETTING_STATUS = {
  pending: { label: 'Awaiting approval', color: 'warning' },
  changes: { label: 'Changes requested', color: 'processing' },
  approved: { label: 'Approved', color: 'success' },
  rejected: { label: 'Rejected', color: 'error' },
} satisfies StatusMap;

export const INCIDENT_STATUS = {
  new: { label: 'New', color: 'error' },
  pending: { label: 'Pending investigation', color: 'processing' },
  escalated: { label: 'Escalated', color: 'warning' },
  resolved: { label: 'Resolved', color: 'success' },
} satisfies StatusMap;

export const USER_STATUS = {
  Active: { label: 'Active', color: 'success' },
  Pending: { label: 'Pending', color: 'warning' },
  Deleted: { label: 'Deleted', color: 'default' },
} satisfies StatusMap;

export const ALERT_STATUS = {
  new: { label: 'New', color: 'warning' },
  reviewed: { label: 'Reviewed', color: 'default' },
} satisfies StatusMap;

export const VERIFIED = {
  verified: {
    label: 'Verified', color: 'success', icon: <SafetyCertificateOutlined />,
    hint: 'A Crown English admin checked the enhanced DBS certificate and the photo ID of this teacher before the profile went live.',
  },
} satisfies StatusMap;

export const AGE_STATUS = {
  under13: { label: 'Under 13', color: 'processing', hint: 'Under 13: UK GDPR asks for the consent of a parent or guardian. It is recorded.' },
  over13: { label: '13 or older', color: 'default' },
} satisfies StatusMap;

export const KEPT = {
  locked: { label: 'Locked', color: 'processing', hint: 'Locked against deletion: this recording is kept after 30 days.' },
} satisfies StatusMap;
