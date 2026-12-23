# Crown English demo

A clickable demo of the Phase 1 screens. All data is sample data. `npm run dev` starts it, `npm run build` writes one
self-contained file to `dist/index.html`.

The design layer in `src/design/` comes from `global-demo-app-creation-skill` (Flat 2.0, round 10). Do not edit it here:
re-run the skill's install script to update it.

## Pictures

- The home of a parent and a student shows the live lesson: a child's desk with the teacher of that lesson on the laptop.
  It is drawn in `src/lessonScene.ts`, like the teacher portraits in `src/data.ts`, so it needs no licence.
- `src/assets/signin.jpg` (sign-in and sign-up) is
  [Crayons beside child coloring](https://commons.wikimedia.org/wiki/File:Crayons_beside_child_coloring_(Unsplash).jpg)
  by Aaron Burden, CC0, cropped and resized. It does not show a Crown English customer.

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
