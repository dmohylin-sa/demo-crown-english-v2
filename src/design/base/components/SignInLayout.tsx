import type { ReactNode } from 'react';
import { Card } from 'antd';
import { useDesign } from './DesignProvider';
import BrandArt from './BrandArt';

// The sign-in screen, outside the app shell (references/ux-layout.md UX47): one card with the form on the left and a
// strong picture on the right. It is the first screen of most demos and nobody works on it, so it is the place for a
// picture. On a phone the form stands alone.
// - The product's logo and name come from the brand (UX8); the form is the children, its one submit is size="large"
//   and full width (UX22), its fields are FieldLabel fields (UX21, UX31).
// - Picture, in this order: the client's own material; a royalty-free photo of the client's world (note its source and
//   licence in the app's README); none, and BrandArt draws one in the brand's colours. Import it from src/assets/, not
//   from public/, so it stays inside the one-file build. No text in the picture, and never a stock face shown as if it
//   were the client's own staff or customer.
//
//   import photo from './assets/signin.jpg';
//   <SignInLayout title="Sign in" sub="Use your work email." picture={{ src: photo, position: '60% center' }}>
//     <Form layout="vertical" requiredMark={false}>...</Form>
//   </SignInLayout>

type SignInLayoutProps = {
  title: ReactNode;
  /** One line under the title. */
  sub?: ReactNode;
  /** `position` is the CSS object-position: the part that stays in view. */
  picture?: { src: string; position?: string };
  /** One quiet line under the form (who to ask for access). */
  note?: ReactNode;
  children: ReactNode;
};

export default function SignInLayout({ title, sub, picture, note, children }: SignInLayoutProps) {
  const { brand, darkBlocks, island } = useDesign();
  return (
    <main className="signin">
      <Card className="signin-card" variant="borderless">
        <div className="signin-main">
          <span className="brand">
            {brand.logo ? <img className="brand-logo" src={brand.logo} alt="" /> : <span className="brand-mark">{brand.mark}</span>}
            <span className="brand-name">{brand.name ?? 'Product'}</span>
          </span>
          <div className="signin-form">
            <h1 className="section-title page-head-title">{title}</h1>
            {sub ? <p className="section-desc">{sub}</p> : null}
            <div className="signin-fields">{children}</div>
            {note ? <p className="section-desc signin-note">{note}</p> : null}
          </div>
        </div>
        <div className={['signin-picture', darkBlocks ? 'is-dark' : '', island?.className].filter(Boolean).join(' ')} aria-hidden="true">
          {picture ? <img src={picture.src} alt="" style={picture.position ? { objectPosition: picture.position } : undefined} /> : <BrandArt />}
        </div>
      </Card>
    </main>
  );
}
