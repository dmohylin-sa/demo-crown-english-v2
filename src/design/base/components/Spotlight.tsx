import type { ReactNode } from 'react';
import { Card } from 'antd';
import { useDesign } from './DesignProvider';
import DarkIsland from './DarkIsland';
import MetricCard from './MetricCard';

// The one anchor of a role's home screen (references/ux-layout.md UX47): the block the eye meets first. It says what
// waits for this person and carries the button that starts it; one strong visual goes with it. It opens the page in
// the place of PageHead: `eyebrow` names the page, `title` is the h1. Everything around it stays calm.
//
// - One per home, on no other page, never on a page with a .hero (that one is for a public or a first-time page).
// - It shows scope, not decoration: `story` names the item of the scope document (the WBS row) it stands for. It is
//   required, so a spotlight without a story does not compile. It is a note in the code and is never rendered (B9).
// - Its number is said once: no tile, attention card or tab under it repeats the same count (UX23).
// - Its button is the next piece of work, not the main task that already sits in the header (UX27).
// - One filling, by what the story holds:
//     aside    a TimeChart with one series in the brand colour (tone="primary"), when the story has data over time;
//              a comparison (last year) is tone="default". A split by status keeps its status tones, so it is a chart
//              of its own further down, never here: one status has one colour on the whole page (UX30).
//     facts    2 or 3 numbers about the rest of the day, when it has none: they are MetricCards of their own, two beside
//              the block, three in a row under it, so the block keeps one message. They are the home's row of tiles
//     picture  a wide picture, for a consumer role (a student, a guest, a buyer): the product in use by this person,
//              never the topic of a record or a pretty view (UX41). Keep its subject right of the middle: the left third
//              fades into the block, a tablet crops the sides, a phone shows it whole on top (about 2:1)
//   With none of them the button moves to the right of the text (UX35).
// - When nothing waits, the title says so ("Nothing waits for you today") and the button is the next useful thing.
// - The look is the style's: a dark block on a light page (Default, Flat, Flat 2.0), or the style's own loud block.
// - Keep selects and tooltips out of it (DarkIsland.tsx).
//
//   <Spotlight story="WBS 14, Approval queue" eyebrow="Overview" title="6 requests wait for a decision"
//     text="The oldest has waited 2 days." action={<Button type="primary" size="large">Review the oldest</Button>}
//     asideTitle="Decisions per week" asideNote="Last 12 weeks"
//     aside={<TimeChart ... series={[{ key: 'n', label: 'Decisions', tone: 'primary' }]} />} />

type SpotlightBase = {
  /** The item of the scope document behind this block: "WBS 14, Approval queue". For the code and the review only. */
  story: string;
  /** The page's name: "Overview". */
  eyebrow?: ReactNode;
  /** What waits, as a sentence with its number: "6 requests wait for a decision". */
  title: ReactNode;
  /** One line that makes it concrete: the oldest, the largest, the next. */
  text?: ReactNode;
  /** The button that starts the work (primary, size="large"); at most one default button after it. */
  action?: ReactNode;
};
type SpotlightFact = { label: ReactNode; value: ReactNode; note?: ReactNode };
type SpotlightFilling =
  | { aside?: ReactNode; asideTitle?: ReactNode; asideNote?: ReactNode; facts?: never; picture?: never }
  | { facts: readonly SpotlightFact[]; aside?: never; asideTitle?: never; asideNote?: never; picture?: never }
  | { picture: { src: string; alt: string; /** CSS object-position: which part stays in view. */ position?: string }; aside?: never; asideTitle?: never; asideNote?: never; facts?: never };

export default function Spotlight(props: SpotlightBase & SpotlightFilling) {
  const { eyebrow, title, text, action, aside, asideTitle, asideNote, facts, picture } = props;
  const { island, darkBlocks, spotInverse } = useDesign();
  const filling = aside ? 'has-aside' : picture ? 'has-picture' : 'is-plain';
  const block = (
    <DarkIsland>
      <Card
        className={['spotlight', filling, darkBlocks ? 'is-dark' : '', spotInverse ? 'is-inverse-action' : '', island?.className].filter(Boolean).join(' ')}
        variant="borderless"
      >
        <header className="spotlight-main">
          {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
          <h1 className="spotlight-title">{title}</h1>
          {text ? <p className="spotlight-text">{text}</p> : null}
        </header>
        {action ? <div className="spotlight-action">{action}</div> : null}
        {aside ? (
          <div className="spotlight-aside">
            {asideTitle ? (
              <div className="spotlight-aside-head">
                <h2 className="spotlight-aside-title">{asideTitle}</h2>
                {asideNote ? <span className="spotlight-aside-note">{asideNote}</span> : null}
              </div>
            ) : null}
            {aside}
          </div>
        ) : null}
        {picture ? <img className="spotlight-picture" src={picture.src} alt={picture.alt} style={picture.position ? { objectPosition: picture.position } : undefined} /> : null}
      </Card>
    </DarkIsland>
  );
  if (!facts?.length) return block;
  return (
    <div className={`spotlight-row${facts.length < 3 ? ' is-beside' : ''}`}>
      {block}
      <div className="spotlight-numbers">
        {facts.map((f, i) => <MetricCard key={i} label={f.label} value={f.value} sub={f.note} />)}
      </div>
    </div>
  );
}
