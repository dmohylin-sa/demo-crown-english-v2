import { useState, type CSSProperties, type ReactNode } from 'react';

// People and things have a face (references/ux-layout.md UX41).
// PersonAvatar: the small mark of a person in a row, a card head or a conversation list: a photo when there is one,
// otherwise the initials on a tint picked from the name, so neighbours differ and one person keeps one colour.
// Picture: the large image of a person or a product on a card or a profile (photo on top, then the name): the photo
// at a fixed ratio, or the same tinted initials at that size while there is none. Never an empty grey box.
// Initials are for people. A thing (a product, a device, a file, a place) shows its picture, and until there is one
// an `icon` that names the kind of thing on the same tint, never two letters: letters read as a person.
//
//   <PersonAvatar name="Dana Ruiz" src={adviser.photo} />
//   <EntityCard cover={<Picture name={t.name} src={t.photo} ratio="4 / 3" />} ...>
//   <PersonAvatar name={product.name} src={product.image} icon={<AudioOutlined />} />   a product in a row

// Words that start with a letter or a digit only: "Cedar & Co" is CC, not C&.
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[\p{L}\p{N}]/u.test(w))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

/** A stable slot 1-6 of the categorical palette for a name. */
const slotOf = (name: string) => {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return (h % 6) + 1;
};

const tintOf = (name: string): CSSProperties => ({ ['--avatar-color' as string]: `var(--ds-cat-${slotOf(name)}, var(--ant-color-primary))` });

type PersonAvatarProps = {
  name: string;
  /** Photo URL (a local file of the app: the build opens offline). */
  src?: string;
  /** Size in px (default 38; 32 in a dense row, 56 in a page head). */
  size?: number;
  /** `neutral` keeps the grey chip (a system or an unknown sender). */
  tone?: 'auto' | 'neutral';
  /** For a thing, not a person: the icon shown in place of initials while there is no picture. */
  icon?: ReactNode;
  className?: string;
};

export default function PersonAvatar({ name, src, size, tone = 'auto', icon, className }: PersonAvatarProps) {
  const [failed, setFailed] = useState(false);
  const box: CSSProperties = size ? { width: size, height: size, fontSize: Math.max(12, Math.round(size * 0.34)) } : {};
  const cls = ['avatar-initials', 'person-avatar', tone === 'auto' ? 'is-toned' : '', icon ? 'has-icon' : '', className].filter(Boolean).join(' ');
  if (src && !failed) {
    return (
      <span className={`${cls} has-photo`} style={box}>
        <img src={src} alt="" onError={() => setFailed(true)} />
      </span>
    );
  }
  return (
    <span className={cls} style={{ ...box, ...(tone === 'auto' ? tintOf(name) : {}) }} aria-hidden="true">
      {icon ?? initialsOf(name)}
    </span>
  );
}

type PictureProps = {
  /** The person or thing shown: the alt text, and the initials while there is no photo. */
  name: string;
  src?: string;
  /** CSS aspect ratio (default "4 / 3"; "1 / 1" for a portrait tile, "16 / 9" for a place). */
  ratio?: string;
  /** For a thing, not a person: the icon shown in place of initials while there is no picture. */
  icon?: ReactNode;
  className?: string;
};

export function Picture({ name, src, ratio = '4 / 3', icon, className }: PictureProps) {
  const [failed, setFailed] = useState(false);
  const cls = ['picture', className].filter(Boolean).join(' ');
  if (src && !failed) {
    return (
      <span className={cls} style={{ aspectRatio: ratio }}>
        <img src={src} alt={name} onError={() => setFailed(true)} />
      </span>
    );
  }
  return (
    <span className={`${cls} is-empty`} style={{ aspectRatio: ratio, ...tintOf(name) }} role="img" aria-label={name}>
      <span className={icon ? 'picture-initials picture-icon' : 'picture-initials'} aria-hidden="true">
        {icon ?? initialsOf(name)}
      </span>
    </span>
  );
}
