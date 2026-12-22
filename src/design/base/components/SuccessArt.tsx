// The picture of a success moment (references/ux-behaviour.md B1), in the brand's colours: pass it as the `icon` of
// a `Result` for the end of a main task (a payment, a booking, a sent request), where antd's stock green check
// would look like any other app. One per screen; errors and warnings keep antd's status icons.
//
//   <Result icon={<SuccessArt />} title="Payment received" subTitle="..." extra={[...]} />

export default function SuccessArt({ size = 132, title = 'Done' }: { size?: number; title?: string }) {
  return (
    <svg className="success-art" width={size} height={size} viewBox="0 0 132 132" role="img" aria-label={title}>
      <circle className="success-art-halo" cx="66" cy="66" r="60" />
      <circle className="success-art-ring" cx="66" cy="66" r="44" />
      <circle className="success-art-disc" cx="66" cy="66" r="32" />
      <path className="success-art-check" d="M52 67.5 62 77.5 81 56.5" />
      <circle className="success-art-dot is-a" cx="18" cy="38" r="5" />
      <circle className="success-art-dot is-b" cx="112" cy="30" r="4" />
      <circle className="success-art-dot is-c" cx="116" cy="92" r="6" />
      <circle className="success-art-dot is-a" cx="24" cy="102" r="3.5" />
      <rect className="success-art-dot is-b" x="96" y="108" width="8" height="8" rx="2" transform="rotate(20 100 112)" />
      <rect className="success-art-dot is-c" x="36" y="14" width="7" height="7" rx="2" transform="rotate(-18 39.5 17.5)" />
    </svg>
  );
}
