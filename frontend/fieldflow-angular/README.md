# FieldFlow — Angular app

Standalone components, signals, lazy routes, Angular Material 3, Leaflet. See `../../README.md` for how to run everything and `../../docs/ARCHITECTURE.md` §5 for the structure.

```bash
npm install
npm start          # ng serve with the /api proxy (proxy.conf.json -> http://localhost:5080)
npx ng build       # production build into dist/
```
Who owns which folder: `../../docs/MODULE_RESPONSIBILITIES.md`. Look first at `src/app/app.routes.ts`, `core/api/*.api.ts`, `shared/components/`, `styles/_tokens.scss`.
