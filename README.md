# Crown English demo

A clickable demo of the Phase 1 screens. All data is sample data. `npm run dev` starts it, `npm run build` writes one
self-contained file to `dist/index.html`.

The design layer in `src/design/` comes from `global-demo-app-creation-skill` (Flat 2.0, round 8). Do not edit it here:
re-run the skill's install script to update it.

## Pictures

Every photo is CC0 (public domain): no credit is required, the sources are listed for the record. All were cropped and
resized. None of them shows Crown English staff or customers.

| File in `src/assets/` | Photo | Photographer |
|---|---|---|
| `signin.jpg`, `lessons/default.jpg` | [Crayons beside child coloring](https://commons.wikimedia.org/wiki/File:Crayons_beside_child_coloring_(Unsplash).jpg) | Aaron Burden |
| `lessons/zoo.jpg` | [Giraffe Head](https://commons.wikimedia.org/wiki/File:Giraffe_Head_(Unsplash).jpg) | Gary Bendig |
| `lessons/food.jpg` | [Strawberries](https://commons.wikimedia.org/wiki/File:Strawberries_(Unsplash).jpg) | Hans Vivek |
| `lessons/weather.jpg` | [Clear Umbrella Rain Liverpool](https://commons.wikimedia.org/wiki/File:Clear_Umbrella_Rain_Liverpool_(Unsplash).jpg) | freddie marriage |
| `lessons/town.jpg` | [Bus near Houses of Parliament](https://commons.wikimedia.org/wiki/File:Bus_near_Houses_of_Parliament_(Unsplash).jpg) | David Dibert |
| `lessons/holiday.jpg` | [Seaside At Sunrise](https://commons.wikimedia.org/wiki/File:Seaside_At_Sunrise_(Unsplash).jpg) | Good Free Photos |
| `lessons/jobs.jpg` | [Clark Young 2016](https://commons.wikimedia.org/wiki/File:Clark_Young_2016_(Unsplash).jpg) | Clark Young |
| `lessons/planet.jpg` | [Ocean wave on beach](https://commons.wikimedia.org/wiki/File:Ocean_wave_on_beach_(Unsplash).jpg) | Israel Sundseth |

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
