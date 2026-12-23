// A drawn picture in the brand's colours: quarter circles, discs and bars on one grid. It fills the picture side of
// the sign-in screen (SignInLayout) until the app has a real picture (references/ux-layout.md UX41), so the first
// screen never shows an empty box. Flat shapes only, so it belongs to every style; decoration, so it has no text and
// screen readers skip it. Not for a work page: there a picture shows a real thing (UX41).

type Tone = 'a' | 'b' | 'c' | 'd';
type Shape = 'q0' | 'q1' | 'q2' | 'q3' | 'disc' | 'ring' | 'bars' | 'tile';
const S = 100;
// column, row, shape, tone. q0-q3: a quarter circle whose corner is top left, top right, bottom right, bottom left.
const TILES: readonly (readonly [number, number, Shape, Tone])[] = [
  [0, 0, 'q2', 'b'], [1, 0, 'q3', 'a'], [3, 0, 'disc', 'c'], [4, 0, 'q3', 'b'],
  [0, 1, 'tile', 'a'], [1, 1, 'q0', 'd'], [2, 1, 'q2', 'a'], [3, 1, 'q3', 'a'],
  [1, 2, 'ring', 'c'], [2, 2, 'q1', 'a'], [3, 2, 'q0', 'a'], [4, 2, 'tile', 'b'],
  [0, 3, 'q1', 'b'], [2, 3, 'bars', 'c'], [3, 3, 'tile', 'd'], [4, 3, 'q0', 'a'],
  [0, 4, 'q3', 'a'], [1, 4, 'q2', 'b'], [2, 4, 'tile', 'b'], [3, 4, 'q1', 'c'], [4, 4, 'disc', 'a'],
  [0, 5, 'q0', 'a'], [1, 5, 'disc', 'd'], [3, 5, 'q2', 'b'], [4, 5, 'q3', 'b'],
];

function draw(shape: Shape) {
  switch (shape) {
    case 'q0': return <path d={`M0 0H${S}A${S} ${S} 0 0 1 0 ${S}Z`} />;
    case 'q1': return <path d={`M${S} 0V${S}A${S} ${S} 0 0 1 0 0Z`} />;
    case 'q2': return <path d={`M${S} ${S}H0A${S} ${S} 0 0 1 ${S} 0Z`} />;
    case 'q3': return <path d={`M0 ${S}V0A${S} ${S} 0 0 1 ${S} ${S}Z`} />;
    case 'disc': return <circle cx={S / 2} cy={S / 2} r={S / 2} />;
    case 'ring': return <path fillRule="evenodd" d="M50 0a50 50 0 1 0 0 100a50 50 0 1 0 0-100ZM50 28a22 22 0 1 1 0 44a22 22 0 1 1 0-44Z" />;
    case 'bars': return <path d="M0 60H20V100H0ZM27 36H47V100H27ZM54 48H74V100H54ZM80 8H100V100H80Z" />;
    default: return <rect width={S} height={S} />;
  }
}

export default function BrandArt() {
  return (
    <svg className="brand-art" viewBox="0 0 500 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {TILES.map(([x, y, shape, tone]) => (
        <g key={`${x}-${y}`} className={`is-${tone}`} transform={`translate(${x * S} ${y * S})`}>{draw(shape)}</g>
      ))}
    </svg>
  );
}
