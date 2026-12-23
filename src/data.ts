import defaultPicture from './assets/lessons/default.jpg';
import food from './assets/lessons/food.jpg';
import holiday from './assets/lessons/holiday.jpg';
import jobs from './assets/lessons/jobs.jpg';
import planet from './assets/lessons/planet.jpg';
import town from './assets/lessons/town.jpg';
import weather from './assets/lessons/weather.jpg';
import zoo from './assets/lessons/zoo.jpg';

// Demo data for the Crown English Phase 1 demo. Everything here is mock data: no back end, no Stripe, no video.

export type Role = 'parent' | 'student' | 'teacher' | 'admin';
export type Level = 'Beginner' | 'Elementary' | 'Intermediate';
export const LEVELS: Level[] = ['Beginner', 'Elementary', 'Intermediate'];
/** The level with its CEFR code, the way parents, teachers and admins read it (the student's own screens show no level). */
export const LEVEL_LABEL: Record<Level, string> = { Beginner: 'Beginner (A1)', Elementary: 'Elementary (A2)', Intermediate: 'Intermediate (B1)' };
export const ROLE_LABEL: Record<Role, string> = { parent: 'Parent', student: 'Student', teacher: 'Teacher', admin: 'Admin' };
export const HOME: Record<Role, string> = { parent: '/parent', student: '/student', teacher: '/teacher', admin: '/admin' };

export const NOW = Date.now();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
export const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;

/** A moment `days` from today at `hour` UTC (UK winter time), e.g. at(2, 16.5) = in 2 days at 16:30 UK time. */
export const at = (days: number, hour: number) => {
  const d = new Date(NOW);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + days, Math.floor(hour), (hour % 1) * 60);
};

export const fmtDate = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
/** A date with its year, for documents and certificates. */
export const fmtDay = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
export const fmtTime = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
export const fmtDateTime = (ms: number) => `${fmtDate(ms)}, ${fmtTime(ms)}`;
export const gbp = (n: number) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n);
export const emailOf = (name: string) => `${name.toLowerCase().replace(/ /g, '.')}@example.com`;
export const firstName = (name: string) => name.split(' ')[0];

/** How long until a moment: "Starts in 4 min", "Starts in 2 h 15 min", "Starts in 3 days". */
export const until = (ms: number, now = Date.now()) => {
  const m = Math.round((ms - now) / MIN);
  if (m <= 0) return 'Started';
  if (m < 60) return `Starts in ${m} min`;
  if (m < 24 * 60) return m % 60 ? `Starts in ${Math.floor(m / 60)} h ${m % 60} min` : `Starts in ${m / 60} h`;
  const d = Math.floor(m / (24 * 60));
  return `Starts in ${d} ${d === 1 ? 'day' : 'days'}`;
};

/** A moment in words: "today at 16:00", "tomorrow at 16:00", "on Fri 25 Dec at 16:00". */
export const atWhen = (ms: number, now = Date.now()) => {
  const days = Math.round((new Date(ms).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / DAY);
  return `${days === 0 ? 'today' : days === 1 ? 'tomorrow' : `on ${fmtDate(ms)}`} at ${fmtTime(ms)}`;
};

/** A period in real dates: "22-28 December", or "29 Dec - 4 Jan" across two months. */
export const rangeLabel = (a: number, b: number) => {
  const day = (ms: number) => new Date(ms).getUTCDate();
  const month = (ms: number, form: 'long' | 'short') => new Date(ms).toLocaleDateString('en-GB', { month: form, timeZone: 'UTC' });
  return new Date(a).getUTCMonth() === new Date(b).getUTCMonth()
    ? `${day(a)}-${day(b)} ${month(a, 'long')}`
    : `${day(a)} ${month(a, 'short')} - ${day(b)} ${month(b, 'short')}`;
};

export type Child = { id: string; name: string; age: number; level: Level; consentAt: number; deckIndex: number };

export type TeacherStatus = 'approved' | 'pending' | 'changes' | 'rejected';
export type TeacherDoc = { kind: 'DBS certificate' | 'Photo ID' | 'Teaching certificate'; file: string };
export type Teacher = {
  id: string;
  name: string;
  headline: string;
  bio: string;
  /** Short labels: 1 to 3 words each. */
  quals: string[];
  /** What the teacher is known for, shown on the directory card. */
  tags: string[];
  /** A local picture (a drawn portrait in the demo). Without one the initials stand in. */
  photo?: string;
  status: TeacherStatus;
  signedUp: number;
  completeness: number;
  docs: TeacherDoc[];
  feedback?: string;
  /** Weekdays (0 = Sunday) and UK hours of the weekly availability, in 30-minute slots. */
  days: number[];
  hours: number[];
  booked: number;
};

export type LessonStatus = 'booked' | 'completed' | 'no_show';
export type Lesson = {
  id: string;
  teacherId: string;
  student: string;
  childId?: string;
  start: number;
  deckId: string;
  status: LessonStatus;
  minutes?: number;
};

export type Slide = { title: string; body: string };
export type Deck = { id: string; level: Level; unit: number; title: string; slides: Slide[]; updated: number; file: string };

export type Msg = { id: string; from: 'parent' | 'teacher'; text: string; tr: string; at: number; flag?: string };
export type Thread = { id: string; parent: string; teacherId: string; messages: Msg[] };

export type Txn = { id: string; at: number; desc: string; amount: number; status: 'Paid' | 'Failed' | 'Cancelled' };

export type IncidentStatus = 'new' | 'pending' | 'escalated' | 'resolved';
export type Incident = {
  id: string;
  lesson: string;
  teacher: string;
  student: string;
  category: string;
  notes: string;
  at: number;
  status: IncidentStatus;
  recordingId: string;
  threadId?: string;
};

export type Recording = { id: string; lesson: string; teacher: string; student: string; at: number; minutes: number; locked: boolean; deletedAt?: number };

export type Alert = { id: string; kind: string; sender: string; at: number; threadId: string; msgId: string; reviewed: boolean };

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: 'Parent' | 'Student' | 'Teacher';
  status: 'Active' | 'Pending' | 'Deleted';
  level?: Level;
  parentId?: string;
  joined: number;
};

export type Notice = { id: string; kind: 'booking' | 'moved' | 'declined'; text: string; at: number };
export type Email = { id: string; to: string; subject: string; at: number; link?: string };
export type Payout = { id: string; at: number; amount: number; lessons: number; status: 'Paid' | 'Carried over' };
export type CommissionChange = { at: number; from: number; to: number; by: string };

export type Classroom = {
  lessonId: string;
  deckId: string;
  slide: number;
  view: 'slides' | 'screen' | 'whiteboard';
  teacherMic: boolean;
  teacherCam: boolean;
  studentMic: boolean;
  studentCam: boolean;
  /** The teacher turned the student's mic or camera off; the student cannot turn it back on. */
  micLocked: boolean;
  camLocked: boolean;
  penAllowed: boolean;
  strokes: Record<string, number[][]>;
  startedAt: number;
};

export const CATEGORIES = ['Safeguarding concern', 'Technical issue', 'Inappropriate behaviour'];
/** The documents of a teacher application, in the order an admin checks them. */
export const DOC_KINDS: { kind: TeacherDoc['kind']; required: boolean; hint: string }[] = [
  { kind: 'DBS certificate', required: true, hint: 'Enhanced DBS, issued in the last 3 years.' },
  { kind: 'Photo ID', required: true, hint: 'Passport or driving licence.' },
  { kind: 'Teaching certificate', required: false, hint: 'For example CELTA, TEFL or PGCE.' },
];
/** The required documents a teacher has not uploaded yet. */
export const missingDocs = (t: Teacher) => DOC_KINDS.filter((k) => k.required && !t.docs.some((d) => d.kind === k.kind)).map((k) => k.kind);
export const LESSON_MINUTES = 30;
export const PARENT = { name: 'Lucia Fernandez', email: 'lucia.fernandez@example.com' };
export const ME_TEACHER = 't1';
export const ADMIN = { name: 'Harriet Cole', email: 'admin@crown-english.example' };
/** One password for every demo account. */
export const DEMO_PASSWORD = 'CrownDemo1';

// Demo prices: the client material gives no prices.
export const PACKAGES = [
  { size: 1, label: 'Single lesson', price: 25 },
  { size: 5, label: '5 lesson package', price: 115 },
  { size: 10, label: '10 lesson package', price: 215 },
  { size: 20, label: '20 lesson package', price: 400 },
];
export const PLANS = [
  { perWeek: 1, label: '1 lesson a week', chosenBy: '24% of families' },
  { perWeek: 2, label: '2 lessons a week', chosenBy: '58% of families', popular: true },
  { perWeek: 3, label: '3 lessons a week', chosenBy: '18% of families' },
];

type Shot = { src: string; alt: string; position?: string };
const DEFAULT_SHOT: Shot = { src: defaultPicture, alt: 'A box of crayons beside a child who draws', position: '30% 55%' };
/** The picture of a lesson's topic (sources in the README). A lesson without its own one takes the crayons. */
const LESSON_SHOTS: Record<string, Shot> = {
  'Animals at the zoo': { src: zoo, alt: 'A giraffe looks at you', position: '50% 20%' },
  'Food I like': { src: food, alt: 'A bowl of strawberries', position: '50% 60%' },
  'The weather today': { src: weather, alt: 'Rain on a clear umbrella' },
  'In the town': { src: town, alt: 'A red bus drives past Big Ben', position: '50% 40%' },
  'Holiday stories': { src: holiday, alt: 'The sun rises over the sea' },
  'Jobs and dreams': { src: jobs, alt: 'A blacksmith at work', position: '50% 40%' },
  'Our planet': { src: planet, alt: 'Waves reach a beach', position: '50% 70%' },
};
export const pictureOf = (deck?: Deck): Shot => LESSON_SHOTS[deck?.title ?? ''] ?? DEFAULT_SHOT;

const DECK_SEED: [Level, string, string[]][] = [
  ['Beginner', 'Hello and goodbye', ['Hello', 'Good morning', 'My name is...', 'How are you?', 'Thank you', 'Goodbye']],
  ['Beginner', 'Colours all around', ['Red', 'Blue', 'Yellow', 'Green', 'Orange', 'Purple']],
  ['Beginner', 'Animals at the zoo', ['Lion', 'Monkey', 'Giraffe', 'Penguin', 'Zebra', 'Elephant']],
  ['Beginner', 'My family', ['Mum', 'Dad', 'Sister', 'Brother', 'Grandma', 'Grandad']],
  ['Elementary', 'My day at school', ['Classroom', 'Break time', 'Lunch', 'Homework', 'Teacher', 'Timetable']],
  ['Elementary', 'Food I like', ['Breakfast', 'Sandwich', 'Vegetables', 'I like...', 'I do not like...', 'Delicious']],
  ['Elementary', 'The weather today', ['Sunny', 'Cloudy', 'Rainy', 'Windy', 'Snowy', 'Umbrella']],
  ['Elementary', 'In the town', ['Library', 'Park', 'Bus stop', 'Turn left', 'Turn right', 'Next to']],
  ['Intermediate', 'Holiday stories', ['Journey', 'Luggage', 'We travelled...', 'Seaside', 'Souvenir', 'Adventure']],
  ['Intermediate', 'Jobs and dreams', ['Engineer', 'Vet', 'I would like to be...', 'Skills', 'Interview', 'Career']],
  ['Intermediate', 'Our planet', ['Recycle', 'Ocean', 'Climate', 'Protect', 'Energy', 'Wildlife']],
  ['Intermediate', 'Telling a story', ['Once upon a time', 'Suddenly', 'Meanwhile', 'In the end', 'Character', 'Setting']],
];

export const seedDecks = (): Deck[] =>
  DECK_SEED.map(([level, title, words], i) => ({
    id: `d${i + 1}`,
    level,
    unit: (i % 4) + 1,
    title,
    file: `${title.toLowerCase().replace(/[^a-z]+/g, '-')}.pdf`,
    updated: NOW - (20 + i * 3) * DAY,
    slides: [
      { title, body: `Unit ${(i % 4) + 1}` },
      ...words.map((w) => ({ title: w, body: 'Listen, repeat and point.' })),
      { title: 'Well done!', body: 'See you in the next lesson.' },
    ],
  }));

const docs = (name: string, cert = true): TeacherDoc[] => {
  const slug = name.toLowerCase().replace(' ', '-');
  const list: TeacherDoc[] = [
    { kind: 'DBS certificate', file: `${slug}-dbs.pdf` },
    { kind: 'Photo ID', file: `${slug}-passport.jpg` },
  ];
  if (cert) list.push({ kind: 'Teaching certificate', file: `${slug}-celta.pdf` });
  return list;
};

// A drawn portrait stands in for a photo, so the build stays one offline file. The product uses the uploaded photo.
const portrait = (hair: string, top: string, ground: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="${ground}"/><circle cx="318" cy="64" r="92" fill="#fff" opacity=".22"/><path d="M92 300c0-74 48-118 108-118s108 44 108 118z" fill="${top}"/><rect x="178" y="150" width="44" height="52" rx="18" fill="#E9B998"/><circle cx="200" cy="118" r="52" fill="#F2C7A5"/><path d="M146 118c-6-50 22-78 56-78 38 0 62 30 54 76-12-26-34-40-58-42-22-2-40 14-52 44z" fill="${hair}"/></svg>`,
  )}`;

/** The picture that "Use a sample photo" adds in the teacher application. */
export const SAMPLE_PHOTO = portrait('#4A3428', '#7E7EA6', '#D6D6FF');

type TeacherSeed = Pick<Teacher, 'id' | 'name' | 'headline' | 'bio' | 'quals' | 'tags' | 'status' | 'days' | 'hours'> & {
  photo?: string; signedDaysAgo: number; completeness?: number; booked?: number;
};
const teacher = ({ signedDaysAgo, completeness = 100, booked = 0, ...t }: TeacherSeed): Teacher => ({
  ...t, booked, completeness,
  signedUp: NOW - signedDaysAgo * DAY,
  docs: completeness === 100 ? docs(t.name) : docs(t.name, false).slice(0, completeness > 60 ? 2 : 1),
});

export const seedTeachers = (): Teacher[] => [
  teacher({ id: 't1', name: 'Emily Carter', headline: 'Phonics and early readers, ages 4 to 9', bio: 'I taught Reception and Year 1 in Bristol for 8 years. My lessons use songs, stories and games, so young children speak from the first minute.', quals: ['PGCE Primary', 'CELTA', 'Enhanced DBS'], tags: ['Phonics', 'Early readers', 'Ages 4 to 9'], photo: portrait('#5B3A29', '#695EFE', '#DFDEF4'), status: 'approved', days: [1, 2, 3, 4, 5], hours: [15, 15.5, 16, 16.5, 17, 17.5], signedDaysAgo: 210, booked: 148 }),
  teacher({ id: 't2', name: 'James Whitfield', headline: 'Confident speaking for ages 8 to 14', bio: 'A former drama teacher from Leeds. I help quiet children find their voice through role play and short presentations.', quals: ['BA English and Drama', 'TEFL Level 5', 'Enhanced DBS'], tags: ['Speaking', 'Role play', 'Ages 8 to 14'], photo: portrait('#2B2B33', '#4C3EFE', '#D6D6FF'), status: 'approved', days: [1, 3, 5, 6], hours: [9, 9.5, 10, 16, 16.5, 17], signedDaysAgo: 180, booked: 96 }),
  teacher({ id: 't3', name: 'Charlotte Hughes', headline: 'Exam preparation for teenagers', bio: 'I prepare students for Cambridge exams and school entrance interviews. Clear goals, steady practice and honest feedback.', quals: ['MA Applied Linguistics', 'DELTA', 'Enhanced DBS'], tags: ['Exam preparation', 'Interviews', 'Teenagers'], photo: portrait('#8A5A2B', '#FF6AF8', '#F0F0FA'), status: 'approved', days: [2, 4, 6, 0], hours: [10, 10.5, 11, 18, 18.5], signedDaysAgo: 160, booked: 121 }),
  teacher({ id: 't4', name: 'Oliver Bennett', headline: 'Fun grammar for ages 7 to 12', bio: 'Grammar does not have to be dull. We build sentences with games, puzzles and a lot of laughter.', quals: ['BEd Primary Education', 'CELTA', 'Enhanced DBS'], tags: ['Grammar', 'Games', 'Ages 7 to 12'], photo: portrait('#C9A26B', '#7E7EA6', '#FFF0AA'), status: 'approved', days: [1, 2, 4], hours: [14, 14.5, 15, 15.5], signedDaysAgo: 120, booked: 63 }),
  teacher({ id: 't5', name: 'Sophie Marshall', headline: 'Story time English for ages 4 to 7', bio: 'A nursery teacher from Edinburgh. Picture books, puppets and songs for the youngest learners.', quals: ['BA Early Childhood', 'TEFL Level 3', 'Enhanced DBS'], tags: ['Stories', 'Songs', 'Ages 4 to 7'], status: 'approved', days: [2, 3, 5], hours: [8, 8.5, 9, 9.5], signedDaysAgo: 90, booked: 41 }),
  teacher({ id: 't6', name: 'Daniel Foster', headline: 'Reading and writing for ages 9 to 13', bio: 'I was a Year 5 class teacher for 6 years. I help children read longer texts and write with confidence.', quals: ['PGCE Primary', 'BA English Literature', 'Enhanced DBS'], tags: ['Reading', 'Writing', 'Ages 9 to 13'], photo: portrait('#3B2A20', '#4C3EFE', '#C7C6EC'), status: 'approved', days: [3, 4, 6], hours: [11, 11.5, 12, 17, 17.5], signedDaysAgo: 75, booked: 37 }),
  teacher({ id: 't7', name: 'Grace Thornton', headline: 'Phonics and SEND support', bio: 'Special educational needs teacher from Manchester with 5 years in primary schools.', quals: ['PGCE Primary SEND', 'TEFL Level 5'], tags: ['Phonics', 'SEND support'], status: 'pending', days: [1, 3, 5], hours: [15, 15.5, 16], signedDaysAgo: 2 }),
  teacher({ id: 't8', name: 'Henry Wallace', headline: 'Conversation practice for teenagers', bio: 'Secondary school English teacher from Cardiff.', quals: ['BA English', 'PGCE Secondary'], tags: ['Conversation', 'Teenagers'], status: 'pending', days: [2, 4], hours: [17, 17.5, 18], signedDaysAgo: 3 }),
  teacher({ id: 't9', name: 'Isabel Reed', headline: 'English through art for ages 6 to 10', bio: 'Art and English teacher from Brighton.', quals: ['BA Fine Art', 'CELTA'], tags: ['Art', 'Ages 6 to 10'], status: 'pending', days: [1, 2], hours: [10, 10.5], signedDaysAgo: 5, completeness: 67 }),
  teacher({ id: 't10', name: 'Thomas Kerr', headline: 'Primary English tutor', bio: 'Private tutor from Glasgow.', quals: ['BA History'], tags: ['Primary English'], status: 'pending', days: [6, 0], hours: [9, 9.5, 10], signedDaysAgo: 6, completeness: 34 }),
];

export const seedChildren = (): Child[] => [
  { id: 'c1', name: 'Mateo', age: 7, level: 'Beginner', consentAt: NOW - 40 * DAY, deckIndex: 2 },
  { id: 'c2', name: 'Sofia', age: 10, level: 'Elementary', consentAt: NOW - 40 * DAY, deckIndex: 5 },
  { id: 'c3', name: 'Valentina', age: 14, level: 'Intermediate', consentAt: NOW - 12 * DAY, deckIndex: 9 },
];

export const ROSTER = [
  { name: 'Mateo Fernandez', age: 7, level: 'Beginner' as Level, parent: 'Lucia Fernandez', lessons: 9 },
  { name: 'Sofia Fernandez', age: 10, level: 'Elementary' as Level, parent: 'Lucia Fernandez', lessons: 6 },
  { name: 'Haruto Tanaka', age: 6, level: 'Beginner' as Level, parent: 'Kenji Tanaka', lessons: 14 },
  { name: 'Lea Dubois', age: 8, level: 'Beginner' as Level, parent: 'Amelie Dubois', lessons: 11 },
  { name: 'Jakub Kowalski', age: 9, level: 'Elementary' as Level, parent: 'Piotr Kowalski', lessons: 7 },
  { name: 'Noor Al-Sayed', age: 5, level: 'Beginner' as Level, parent: 'Layla Al-Sayed', lessons: 4 },
  { name: 'Emil Lindqvist', age: 11, level: 'Elementary' as Level, parent: 'Sara Lindqvist', lessons: 16 },
  { name: 'Chiara Romano', age: 12, level: 'Intermediate' as Level, parent: 'Paolo Romano', lessons: 3 },
];

export const seedLessons = (): Lesson[] => {
  const up: Lesson[] = [
    { id: 'l1', teacherId: 't1', student: 'Mateo Fernandez', childId: 'c1', start: NOW + 4 * MIN, deckId: 'd3', status: 'booked' },
    { id: 'l2', teacherId: 't1', student: 'Sofia Fernandez', childId: 'c2', start: NOW + 9 * HOUR, deckId: 'd6', status: 'booked' },
    { id: 'l3', teacherId: 't1', student: 'Mateo Fernandez', childId: 'c1', start: at(2, 16), deckId: 'd4', status: 'booked' },
    { id: 'l4', teacherId: 't3', student: 'Valentina Fernandez', childId: 'c3', start: at(4, 18), deckId: 'd10', status: 'booked' },
    { id: 'l5', teacherId: 't1', student: 'Haruto Tanaka', start: NOW + 3 * HOUR, deckId: 'd2', status: 'booked' },
    { id: 'l6', teacherId: 't1', student: 'Lea Dubois', start: at(1, 15.5), deckId: 'd3', status: 'booked' },
    { id: 'l7', teacherId: 't1', student: 'Jakub Kowalski', start: at(1, 17), deckId: 'd5', status: 'booked' },
    { id: 'l8', teacherId: 't1', student: 'Noor Al-Sayed', start: at(3, 15), deckId: 'd1', status: 'booked' },
    { id: 'l9', teacherId: 't1', student: 'Emil Lindqvist', start: at(3, 16.5), deckId: 'd7', status: 'booked' },
  ];
  const done: Lesson[] = ROSTER.concat(ROSTER.slice(0, 4)).map((r, i) => ({
    id: `p${i + 1}`,
    teacherId: 't1',
    student: r.name,
    start: at(-(i + 1), 15 + (i % 4) * 0.5),
    deckId: `d${(i % 8) + 1}`,
    status: i === 5 ? 'no_show' : 'completed',
    minutes: i === 5 ? 0 : 28 + (i % 3),
  }));
  return [...up, ...done];
};

const m = (id: string, from: Msg['from'], text: string, tr: string, hoursAgo: number, flag?: string): Msg => ({ id, from, text, tr, at: NOW - hoursAgo * HOUR, flag });

export const seedThreads = (): Thread[] => [
  { id: 'th1', parent: 'Lucia Fernandez', teacherId: 't1', messages: [
    m('m1', 'parent', 'Hola Emily, Mateo estuvo muy contento despues de la clase de ayer.', 'Hello Emily, Mateo was very happy after yesterday\'s lesson.', 30),
    m('m2', 'teacher', 'That is lovely to hear! He remembered all the colours without help.', 'Me alegra mucho. Recordo todos los colores sin ayuda.', 29),
    m('m3', 'parent', 'Puede practicar algo en casa antes de la proxima clase?', 'Can he practise something at home before the next lesson?', 6),
    m('m4', 'teacher', 'Yes. Ask him to name 3 animals he sees in a book. We start the zoo unit today.', 'Si. Pidale que nombre 3 animales que vea en un libro. Hoy empezamos la unidad del zoo.', 5),
  ] },
  { id: 'th2', parent: 'Lucia Fernandez', teacherId: 't3', messages: [
    m('m5', 'teacher', 'Hello Lucia, I am looking forward to meeting Valentina this week.', 'Hola Lucia, tengo muchas ganas de conocer a Valentina esta semana.', 50),
    m('m6', 'parent', 'Gracias. Ella quiere preparar el examen B1.', 'Thank you. She wants to prepare for the B1 exam.', 48),
  ] },
  { id: 'th3', parent: 'Lucia Fernandez', teacherId: 't2', messages: [
    m('m7', 'parent', 'Buenos dias James, tiene clases los sabados por la manana?', 'Good morning James, do you have lessons on Saturday mornings?', 80),
    m('m8', 'teacher', 'Good morning! Yes, from 9:00 to 10:30 UK time.', 'Buenos dias. Si, de 9:00 a 10:30, hora del Reino Unido.', 78),
  ] },
  { id: 'th4', parent: 'Kenji Tanaka', teacherId: 't1', messages: [
    m('m9', 'parent', 'Haruto wa kyou sukoshi tsukarete imasu.', 'Haruto is a little tired today.', 4),
    m('m10', 'teacher', 'Thank you for telling me. We will keep today\'s lesson light.', 'Oshirase arigatou gozaimasu. Kyou no ressun wa karuku shimasu.', 3.5),
    m('m15', 'parent', 'Arigatou gozaimasu. Yoroshiku onegaishimasu.', 'Thank you very much. See you at the lesson.', 2),
  ] },
  { id: 'th5', parent: 'Amelie Dubois', teacherId: 't1', messages: [
    m('m11', 'parent', 'Bonjour, pouvez-vous m\'appeler au +33 6 12 34 56 78 pour parler de Lea ?', 'Hello, can you call me on +33 6 12 34 56 78 to talk about Lea?', 26, 'Phone number'),
    m('m12', 'teacher', 'Hello Amelie, please keep our contact on the platform. I am happy to answer here.', 'Bonjour Amelie, gardons nos echanges sur la plateforme. Je reponds ici avec plaisir.', 25),
  ] },
  { id: 'th6', parent: 'Piotr Kowalski', teacherId: 't1', messages: [
    m('m13', 'parent', 'Dzien dobry, czy moge zaplacic bezposrednio? paypal.me/piotr-k', 'Good morning, can I pay you directly? paypal.me/piotr-k', 70, 'Payment link'),
    m('m14', 'teacher', 'Good morning Piotr. All payments go through Crown English, thank you.', 'Dzien dobry. Wszystkie platnosci przechodza przez Crown English, dziekuje.', 69),
  ] },
];

export const seedAlerts = (): Alert[] => [
  { id: 'a1', kind: 'Phone number', sender: 'Amelie Dubois', at: NOW - 26 * HOUR, threadId: 'th5', msgId: 'm11', reviewed: false },
  { id: 'a2', kind: 'Payment link', sender: 'Piotr Kowalski', at: NOW - 70 * HOUR, threadId: 'th6', msgId: 'm13', reviewed: true },
];

export const seedTxns = (): Txn[] => [
  { id: 'TX-48213', at: NOW - 40 * DAY, desc: '10 lesson package', amount: 215, status: 'Paid' },
  { id: 'TX-48977', at: NOW - 21 * DAY, desc: 'Single lesson', amount: 25, status: 'Failed' },
  { id: 'TX-48981', at: NOW - 21 * DAY, desc: 'Single lesson', amount: 25, status: 'Paid' },
  { id: 'TX-49550', at: NOW - 12 * DAY, desc: '5 lesson package', amount: 115, status: 'Paid' },
  { id: 'TX-49902', at: NOW - 3 * DAY, desc: '20 lesson package', amount: 400, status: 'Cancelled' },
];

export const seedRecordings = (): Recording[] => {
  const rows: Recording[] = ROSTER.map((r, i) => ({
    id: `REC-${2041 - i}`, lesson: `L-${7310 - i * 7}`, teacher: i % 3 === 2 ? 'James Whitfield' : 'Emily Carter', student: r.name,
    at: at(-(i + 1), 15 + (i % 4) * 0.5), minutes: 28 + (i % 3), locked: i === 2,
  }));
  const gone: Recording[] = ROSTER.slice(0, 5).map((r, i) => ({
    id: `REC-${1988 - i}`, lesson: `L-${7102 - i * 9}`, teacher: 'Emily Carter', student: r.name,
    at: at(-(32 + i * 2), 16), minutes: 30, locked: false, deletedAt: at(-(2 + i * 2), 3),
  }));
  return [...rows, ...gone];
};

export const seedIncidents = (): Incident[] => [
  { id: 'INC-104', lesson: 'L-7296', teacher: 'Emily Carter', student: 'Lea Dubois', category: 'Safeguarding concern', notes: 'An adult off camera spoke sharply to the child several times. The child became quiet and stopped answering.', at: NOW - 20 * HOUR, status: 'new', recordingId: 'REC-2038', threadId: 'th5' },
  { id: 'INC-103', lesson: 'L-7289', teacher: 'James Whitfield', student: 'Chiara Romano', category: 'Technical issue', notes: 'The student lost sound 3 times. We finished 8 minutes early.', at: NOW - 2 * DAY, status: 'pending', recordingId: 'REC-2039' },
  { id: 'INC-102', lesson: 'L-7275', teacher: 'Emily Carter', student: 'Jakub Kowalski', category: 'Inappropriate behaviour', notes: 'The parent asked me to accept payment outside the platform during the lesson.', at: NOW - 3 * DAY, status: 'escalated', recordingId: 'REC-2037', threadId: 'th6' },
  { id: 'INC-101', lesson: 'L-7240', teacher: 'Emily Carter', student: 'Noor Al-Sayed', category: 'Technical issue', notes: 'The camera of the student stayed dark for the whole lesson.', at: NOW - 8 * DAY, status: 'resolved', recordingId: 'REC-2036' },
];

export const seedUsers = (): UserRow[] => {
  const rows: UserRow[] = [
    { id: 'U-1001', name: 'Lucia Fernandez', email: 'lucia.fernandez@example.com', role: 'Parent', status: 'Active', joined: NOW - 41 * DAY },
    { id: 'U-1002', name: 'Mateo Fernandez', email: '-', role: 'Student', status: 'Active', level: 'Beginner', parentId: 'U-1001', joined: NOW - 40 * DAY },
    { id: 'U-1003', name: 'Sofia Fernandez', email: '-', role: 'Student', status: 'Active', level: 'Elementary', parentId: 'U-1001', joined: NOW - 40 * DAY },
    { id: 'U-1004', name: 'Valentina Fernandez', email: '-', role: 'Student', status: 'Active', level: 'Intermediate', parentId: 'U-1001', joined: NOW - 12 * DAY },
    { id: 'U-1010', name: 'Kenji Tanaka', email: 'kenji.tanaka@example.com', role: 'Parent', status: 'Active', joined: NOW - 95 * DAY },
    { id: 'U-1011', name: 'Haruto Tanaka', email: '-', role: 'Student', status: 'Active', level: 'Beginner', parentId: 'U-1010', joined: NOW - 95 * DAY },
    { id: 'U-1020', name: 'Amelie Dubois', email: 'amelie.dubois@example.com', role: 'Parent', status: 'Active', joined: NOW - 70 * DAY },
    { id: 'U-1021', name: 'Lea Dubois', email: '-', role: 'Student', status: 'Active', level: 'Beginner', parentId: 'U-1020', joined: NOW - 70 * DAY },
    { id: 'U-1030', name: 'Piotr Kowalski', email: 'piotr.kowalski@example.com', role: 'Parent', status: 'Active', joined: NOW - 66 * DAY },
    { id: 'U-1031', name: 'Jakub Kowalski', email: '-', role: 'Student', status: 'Active', level: 'Elementary', parentId: 'U-1030', joined: NOW - 66 * DAY },
  ];
  seedTeachers().forEach((t, i) => rows.push({
    id: `U-20${String(i + 1).padStart(2, '0')}`, name: t.name, email: emailOf(t.name),
    role: 'Teacher', status: t.status === 'approved' ? 'Active' : 'Pending', joined: t.signedUp,
  }));
  return rows;
};

export const seedNotices = (): Notice[] => [
  { id: 'n1', kind: 'booking', text: 'Lucia Fernandez booked a lesson for Mateo', at: NOW - 5 * HOUR },
  { id: 'n2', kind: 'moved', text: 'Reschedule approved automatically: Lea Dubois moved her lesson to tomorrow', at: NOW - 22 * HOUR },
  { id: 'n3', kind: 'declined', text: 'Reschedule declined automatically: the slot Emil Lindqvist asked for is taken', at: NOW - 2 * DAY },
  { id: 'n4', kind: 'booking', text: 'Layla Al-Sayed booked a lesson for Noor', at: NOW - 3 * DAY },
];

export const seedPayouts = (): Payout[] => [
  { id: 'PO-311', at: at(-6, 9), amount: 240, lessons: 12, status: 'Paid' },
  { id: 'PO-298', at: at(-13, 9), amount: 280, lessons: 14, status: 'Paid' },
  { id: 'PO-284', at: at(-20, 9), amount: 0, lessons: 0, status: 'Carried over' },
  { id: 'PO-271', at: at(-27, 9), amount: 220, lessons: 11, status: 'Paid' },
];

export const seedEmails = (): Email[] => [
  { id: 'e1', to: 'lucia.fernandez@example.com', subject: 'Your recording of the lesson with Emily Carter is ready', at: NOW - 23 * HOUR, link: '/recording/REC-2041' },
  { id: 'e2', to: 'emily.carter@example.com', subject: 'Your weekly payout of GBP 240.00 is on its way', at: at(-6, 9) },
  { id: 'e3', to: 'lucia.fernandez@example.com', subject: 'Receipt TX-49550: 5 lesson package', at: NOW - 12 * DAY },
];

/** Free and taken 30-minute slots of a teacher for the next 4 weeks. Lesson starts that match a slot make it taken. */
export const slotsOf = (t: Teacher, taken: Set<number>) => {
  const out: { start: number; free: boolean }[] = [];
  for (let d = 0; d < 28; d += 1) {
    const day = new Date(at(d, 0)).getUTCDay();
    if (!t.days.includes(day)) continue;
    t.hours.forEach((h, i) => {
      const start = at(d, h);
      if (start < NOW + 30 * MIN) return;
      // A stable share of slots is already taken by other families.
      const busy = (d * 7 + i * 3 + t.name.length) % 5 === 0;
      out.push({ start, free: !busy && !taken.has(start) });
    });
  }
  return out;
};

/** The next 4 weeks of a teacher, each with its real dates and its days of slots (taken ones are marked). */
export const weeksOf = (t: Teacher, taken: Set<number>) => {
  const all = slotsOf(t, taken);
  return [0, 1, 2, 3].map((w) => {
    const from = at(w * 7, 0);
    const to = at(w * 7 + 7, 0);
    const inWeek = all.filter((x) => x.start >= from && x.start < to);
    const days = [...new Set(inWeek.map((x) => fmtDate(x.start)))];
    return {
      label: rangeLabel(from, at(w * 7 + 6, 0)),
      days: days.map((d) => ({
        key: d,
        label: d,
        slots: inWeek.filter((x) => fmtDate(x.start) === d).map((x) => ({ value: x.start, label: fmtTime(x.start), taken: !x.free })),
      })),
    };
  });
};

// Personal data and payment links in chat: the safeguarding detection rule.
export const detect = (text: string): string | undefined => {
  if (/(paypal\.me|revolut\.me|buy\.stripe\.com|venmo\.com|cash\.app)/i.test(text)) return 'Payment link';
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) return 'Email address';
  if (/(\+?\d[\d\s().-]{8,}\d)/.test(text)) return 'Phone number';
  return undefined;
};
