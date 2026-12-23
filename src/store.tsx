import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ADMIN, LESSON_MINUTES, ME_TEACHER, NOW, PACKAGES, PARENT, at, detect, emailOf, fmtDateTime, seedAlerts, seedChildren, seedDecks, seedEmails,
  seedIncidents, seedLessons, seedNotices, seedPayouts, seedRecordings, seedTeachers, seedThreads, seedTxns, seedUsers,
  type Alert, type Child, type Classroom, type CommissionChange, type Deck, type Email, type Incident, type Lesson,
  type Msg, type Notice, type Payout, type Recording, type Role, type Teacher, type Thread, type Txn, type UserRow,
} from './data';

/** A teacher application while it is written; `photo` is the picture's address, empty until there is one. */
export type Application = { step: number; name: string; phone: string; dob: string; bio: string; photo: string; docs: string[]; slots: string[]; submitted: boolean };
export const NEW_APPLICATION: Application = { step: 0, name: '', phone: '', dob: '', bio: '', photo: '', docs: [], slots: [], submitted: false };
export type ReportDraft = { category?: string; notes: string };

export type State = {
  role: Role | null;
  childId: string;
  children: Child[];
  teachers: Teacher[];
  lessons: Lesson[];
  decks: Deck[];
  threads: Thread[];
  txns: Txn[];
  credits: number;
  plan: number;
  pending: { teacherId: string; start: number } | null;
  incidents: Incident[];
  recordings: Recording[];
  alerts: Alert[];
  users: UserRow[];
  notices: Notice[];
  emails: Email[];
  payouts: Payout[];
  commission: number;
  commissionLog: CommissionChange[];
  stripeConnected: boolean;
  classroom: Classroom | null;
  /** The lesson that just ended, so each side sees its end state. */
  endedLessonId: string | null;
  application: Application | null;
  /** Unfinished work is kept (B12): a report by lesson id, a message by side and conversation. */
  reportDrafts: Record<string, ReportDraft>;
  msgDrafts: Record<string, string>;
  /** Demo scenarios, set in the Demo tools panel: what the next payment, upload scan and device check answer. */
  demo: { payment: 'ok' | 'declined'; scan: 'clean' | 'virus'; devices: 'ok' | 'blocked' };
  /** New items the person has already looked at (a notice, an alert, a report, a message): their badge is gone. */
  seen: Record<string, true>;
};

const seed = (): State => ({
  role: null,
  childId: 'c1',
  children: seedChildren(),
  teachers: seedTeachers(),
  lessons: seedLessons(),
  decks: seedDecks(),
  threads: seedThreads(),
  txns: seedTxns(),
  credits: 1,
  plan: 2,
  pending: null,
  incidents: seedIncidents(),
  recordings: seedRecordings(),
  alerts: seedAlerts(),
  users: seedUsers(),
  notices: seedNotices(),
  emails: seedEmails(),
  payouts: seedPayouts(),
  commission: 20,
  commissionLog: [
    { at: NOW - 200 * 86_400_000, from: 0, to: 25, by: ADMIN.name },
    { at: NOW - 90 * 86_400_000, from: 25, to: 20, by: ADMIN.name },
  ],
  stripeConnected: true,
  classroom: null,
  endedLessonId: null,
  application: null,
  reportDrafts: {},
  msgDrafts: {},
  demo: { payment: 'ok', scan: 'clean', devices: 'ok' },
  seen: {},
});

let n = 0;
export const uid = (p: string) => `${p}${Date.now().toString(36)}${(n += 1)}`;

type Store = {
  s: State;
  set: (fn: (s: State) => State) => void;
  reset: () => void;
  email: (to: string, subject: string) => void;
  book: (teacherId: string, start: number) => void;
  send: (threadId: string, from: 'parent' | 'teacher', text: string) => string | undefined;
  /** The conversation of this parent with a teacher; it is opened when there is none yet. Returns its id. */
  threadWith: (teacherId: string) => string;
  startClass: (lessonId: string) => void;
  cls: (patch: Partial<Classroom>) => void;
  endClass: () => void;
  markSeen: (keys: string[]) => void;
  me: { name: string; email: string; sub: string };
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(seed);
  const set = useCallback((fn: (s: State) => State) => setS(fn), []);
  const reset = useCallback(() => setS((old) => ({ ...seed(), role: old.role })), []);

  const email = useCallback((to: string, subject: string) => {
    setS((st) => ({ ...st, emails: [{ id: uid('e'), to, subject, at: Date.now() }, ...st.emails] }));
  }, []);

  const book = useCallback((teacherId: string, start: number) => {
    const id = uid('l');
    setS((st) => {
      const child = st.children.find((c) => c.id === st.childId) ?? st.children[0];
      const t = st.teachers.find((x) => x.id === teacherId);
      const levelDecks = st.decks.filter((d) => d.level === child.level);
      const deck = levelDecks[child.deckIndex % Math.max(1, levelDecks.length)] ?? st.decks[0];
      const made: Lesson = { id, teacherId, student: `${child.name} Fernandez`, childId: child.id, start, deckId: deck.id, status: 'booked' };
      const when = fmtDateTime(start);
      return {
        ...st,
        pending: null,
        credits: st.credits - 1,
        lessons: [...st.lessons, made],
        notices: [{ id: uid('n'), kind: 'booking', text: `${PARENT.name} booked a lesson for ${child.name} on ${when}`, at: Date.now() }, ...st.notices],
        emails: [
          { id: uid('e'), to: PARENT.email, subject: `Booking confirmed: ${child.name} with ${t?.name} on ${when}`, at: Date.now() },
          { id: uid('e'), to: emailOf(t?.name ?? 'teacher'), subject: `New booking: ${child.name} on ${when}`, at: Date.now() },
          ...st.emails,
        ],
      };
    });
  }, []);

  const send = useCallback((threadId: string, from: 'parent' | 'teacher', text: string) => {
    const flag = detect(text);
    const id = uid('m');
    setS((st) => {
      const th = st.threads.find((t) => t.id === threadId);
      if (!th) return st;
      const teacher = st.teachers.find((t) => t.id === th.teacherId);
      const sender = from === 'parent' ? th.parent : teacher?.name ?? 'Teacher';
      const to = from === 'parent' ? emailOf(teacher?.name ?? 'teacher') : emailOf(th.parent);
      return {
        ...st,
        threads: st.threads.map((t) => t.id === threadId
          ? { ...t, messages: [...t.messages, { id, from, text, tr: `(Machine translation) ${text}`, at: Date.now(), flag }] }
          : t),
        alerts: flag ? [{ id: uid('a'), kind: flag, sender, at: Date.now(), threadId, msgId: id, reviewed: false }, ...st.alerts] : st.alerts,
        emails: [{ id: uid('e'), to, subject: `New message from ${sender} - reply on Crown English`, at: Date.now() }, ...st.emails],
      };
    });
    return flag;
  }, []);

  const threadWith = useCallback((teacherId: string) => {
    const known = s.threads.find((t) => t.teacherId === teacherId && t.parent === PARENT.name);
    if (known) return known.id;
    const made: Thread = { id: uid('th'), parent: PARENT.name, teacherId, messages: [] };
    setS((st) => ({ ...st, threads: [made, ...st.threads] }));
    return made.id;
  }, [s.threads]);

  const startClass = useCallback((lessonId: string) => {
    setS((st) => {
      if (st.classroom?.lessonId === lessonId) return st;
      const lesson = st.lessons.find((l) => l.id === lessonId);
      if (!lesson) return st;
      return {
        ...st,
        endedLessonId: null,
        classroom: {
          lessonId, deckId: lesson.deckId, slide: 0, view: 'slides', teacherMic: true, teacherCam: true, studentMic: true,
          studentCam: true, micLocked: false, camLocked: false, penAllowed: false, strokes: {}, startedAt: Date.now(),
        },
      };
    });
  }, []);

  const cls = useCallback((patch: Partial<Classroom>) => {
    setS((st) => (st.classroom ? { ...st, classroom: { ...st.classroom, ...patch } } : st));
  }, []);

  const endClass = useCallback(() => {
    setS((st) => {
      const c = st.classroom;
      if (!c) return st;
      const lesson = st.lessons.find((l) => l.id === c.lessonId);
      const minutes = Math.max(1, Math.min(LESSON_MINUTES, Math.round((Date.now() - c.startedAt) / 60_000)));
      const teacher = st.teachers.find((t) => t.id === lesson?.teacherId);
      const recId = `REC-${2042 + st.recordings.length}`;
      return {
        ...st,
        classroom: null,
        endedLessonId: c.lessonId,
        lessons: st.lessons.map((l) => (l.id === c.lessonId ? { ...l, status: 'completed', minutes, deckId: c.deckId } : l)),
        // Automatic lesson progression: the child's next lesson opens the next deck.
        children: st.children.map((ch) => (ch.id === lesson?.childId ? { ...ch, deckIndex: ch.deckIndex + 1 } : ch)),
        recordings: [
          { id: recId, lesson: `L-${7400 + st.recordings.length}`, teacher: teacher?.name ?? '', student: lesson?.student ?? '', at: c.startedAt, minutes, locked: false },
          ...st.recordings,
        ],
        emails: [
          { id: uid('e'), to: PARENT.email, subject: `Your recording of the lesson with ${teacher?.name} is ready (secure link, 30 days)`, at: Date.now(), link: `/recording/${recId}` },
          ...st.emails,
        ],
      };
    });
  }, []);

  const markSeen = useCallback((keys: string[]) => {
    setS((st) => (keys.every((k) => st.seen[k]) ? st : { ...st, seen: { ...st.seen, ...Object.fromEntries(keys.map((k) => [k, true as const])) } }));
  }, []);

  const me = useMemo(() => {
    if (s.role === 'teacher') {
      const t = s.teachers.find((x) => x.id === ME_TEACHER);
      return { name: t?.name ?? 'Teacher', email: emailOf(t?.name ?? 'teacher'), sub: 'Teacher' };
    }
    if (s.role === 'admin') return { ...ADMIN, sub: 'Admin' };
    if (s.role === 'student') {
      const c = s.children.find((x) => x.id === s.childId);
      return { name: c?.name ?? 'Student', email: '', sub: 'Student' };
    }
    return { ...PARENT, sub: 'Parent' };
  }, [s.role, s.teachers, s.children, s.childId]);

  const value = useMemo<Store>(
    () => ({ s, set, reset, email, book, send, threadWith, startClass, cls, endClass, markSeen, me }),
    [s, set, reset, email, book, send, threadWith, startClass, cls, endClass, markSeen, me],
  );
  return <Ctx value={value}>{children}</Ctx>;
}

export function useStore(): Store {
  const ctx = use(Ctx);
  if (!ctx) throw new Error('useStore() must be used inside <StoreProvider>');
  return ctx;
}

/** Marks new items as seen when their place is opened, so their badge goes (B18). */
export function useMarkSeen(keys: string[]) {
  const { s, markSeen } = useStore();
  const fresh = keys.filter((k) => !s.seen[k]).join('|');
  useEffect(() => {
    if (fresh) markSeen(fresh.split('|'));
  }, [fresh, markSeen]);
}

/** The last message of a conversation when it is new for this side: sent by the other one in the last 12 hours, not opened yet. */
export function newMessageIn(s: State, t: Thread, side: 'parent' | 'teacher'): Msg | undefined {
  const last = t.messages[t.messages.length - 1];
  return last && last.from !== side && Date.now() - last.at < 12 * 3_600_000 && !s.seen[`msg:${side}:${last.id}`] ? last : undefined;
}

/** The conversations of one side. */
export const threadsOf = (s: State, side: 'parent' | 'teacher') =>
  s.threads.filter((t) => (side === 'parent' ? t.parent === PARENT.name : t.teacherId === ME_TEACHER));

/** What waits for the next weekly payout of this teacher: the lessons since the last one, at the teacher's share. */
export const pendingPayout = (s: State) => {
  const rate = PACKAGES[0].price * (1 - s.commission / 100);
  const lessons = s.lessons.filter((l) => l.teacherId === ME_TEACHER && l.status !== 'booked' && l.start > at(-6, 9)).length;
  return { rate, lessons, amount: lessons * rate };
};

/** What is new for a role, by the place where it lives: the counts behind the badges in the sidebar and the header. */
export function useNewCounts() {
  const { s } = useStore();
  const unseen = (key: string) => !s.seen[key];
  const unread = (side: 'parent' | 'teacher') => threadsOf(s, side).filter((t) => newMessageIn(s, t, side)).length;
  return {
    notices: s.notices.filter((n) => Date.now() - n.at < 3 * 86_400_000 && unseen(`notice:${n.id}`)).length,
    incidents: s.incidents.filter((i) => i.status === 'new' && unseen(`inc:${i.id}`)).length,
    alerts: s.alerts.filter((a) => !a.reviewed && unseen(`alert:${a.id}`)).length,
    applications: s.teachers.filter((t) => t.status === 'pending' && unseen(`vet:${t.id}`)).length,
    parentMessages: unread('parent'),
    teacherMessages: unread('teacher'),
  };
}
