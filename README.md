# Crown English demo

A clickable demo of the Phase 1 screens. All data is sample data. `npm run dev` starts it, `npm run build` writes one
self-contained file to `dist/index.html`.

The design layer in `src/design/` comes from `global-demo-app-creation-skill` (Flat 2.0, round 11). Do not edit it here:
re-run the skill's install script to update it.

## Pictures

- The home of a parent and a student shows the live lesson: a child's desk with the teacher of that lesson on the laptop.
  The desk is drawn in `src/lessonScene.ts`; the teacher on the screen is the photo below.
- `src/assets/signin.jpg` (sign-in and sign-up) is
  [Crayons beside child coloring](https://commons.wikimedia.org/wiki/File:Crayons_beside_child_coloring_(Unsplash).jpg)
  by Aaron Burden, CC0, cropped and resized. It does not show a Crown English customer.
- `src/assets/teachers/` holds the teacher photos. **These are stock photos; the people shown are not teachers of Crown
  English and do not endorse it.** All are from Unsplash under the [Unsplash License](https://unsplash.com/license) (free,
  also for commercial use, no credit required), cropped and resized.

  | File | Shown as | Photo | Photographer |
  |---|---|---|---|
  | `t1.jpg` | Emily Carter | [NpyF7rjqmq4](https://unsplash.com/photos/NpyF7rjqmq4) | [LinkedIn Sales Solutions](https://unsplash.com/@linkedinsalesnavigator) |
  | `t2.jpg` | James Whitfield | [HIik8xvKkcI](https://unsplash.com/photos/HIik8xvKkcI) | [Daria Trofimova](https://unsplash.com/@da161) |
  | `t3.jpg` | Charlotte Hughes | [1Ie0-EdPyi0](https://unsplash.com/photos/1Ie0-EdPyi0) | [Vitaly Gariev](https://unsplash.com/@silverkblack) |
  | `t4.jpg` | Oliver Bennett | [DItYlc26zVI](https://unsplash.com/photos/DItYlc26zVI) | [Christian Buehner](https://unsplash.com/@christianbuehner) |
  | `t5.jpg` | Sophie Marshall | [50TkCaP8M3A](https://unsplash.com/photos/50TkCaP8M3A) | [Christina @ wocintechchat.com](https://unsplash.com/@wocintechchat) |
  | `t6.jpg` | Daniel Foster | [BtCk6obtxyc](https://unsplash.com/photos/BtCk6obtxyc) | [Abdulrahman Samy](https://unsplash.com/@abdulrahman_samy1996) |
  | `sample.jpg` | The sample photo of the teacher sign-up | [xSEFkIAopxA](https://unsplash.com/photos/xSEFkIAopxA) | [Brooke Balentine](https://unsplash.com/@brookebalentine) |

---

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
