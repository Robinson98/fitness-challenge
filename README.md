# Mega Challenge App

A mobile-first web app for a 60-day Mega challenge. V1 covers Dashboard, My Progress, and My Profile, backed by Firebase Authentication and Cloud Firestore.

## Getting Started

**Requirements:** Node 20+ (pinned in `.nvmrc`), a Firebase project with Authentication (Email/Password) and Cloud Firestore enabled.

```bash
nvm use              # switch to the pinned Node version
npm install           # install dependencies
cp .env.example .env  # then fill in your Firebase project's config
npm run dev           # start the Vite dev server with HMR
```

Without a real `.env`, the app still boots (with a console warning) and pages fall back to bundled demo data, so UI work doesn't require a Firebase project on day one — but Login/Register need real Firebase config to do anything.

Other useful commands:

```bash
npm run build        # typecheck (tsc -b) then build for production
npm run preview      # serve the production build locally
npm run lint         # lint with oxlint
```

There is no test runner configured yet.

### Deploying

The app is already live at **https://fitness-challenge-4d8fd.web.app**, and `.firebaserc` is already pointed at that project (`fitness-challenge-4d8fd`) — so redeploying after a change is just:

```bash
npm run build
npx firebase-tools@latest deploy --only hosting,firestore   # Hosting + Firestore rules/indexes
```

(`--only hosting` alone is enough if you only changed app code, not `firestore.rules`/`firestore.indexes.json`.)

Use `npx firebase-tools@latest` rather than a bare `firebase` — a global CLI, if one's installed, may be an old version tied to a different Node install. First time logging in on a new machine: `npx firebase-tools@latest login`. To point this project at a *different* Firebase project instead, run `firebase use --add` (or edit `.firebaserc` directly).

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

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
