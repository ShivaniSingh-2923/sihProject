# SafeHaven Support Platform

A trauma-informed, anonymous support platform. This is the refactored,
production-style frontend — same UI, same behavior, same copy as the
original single-file `index.html` prototype, now split into a proper
React + Vite + Tailwind project.

## Getting started

```bash
npm install
npm run dev
```

Open the URL Vite prints (defaults to `http://localhost:5173`).

```bash
npm run build     # production build to /dist
npm run preview   # preview the production build locally
```

## Persistent onboarding backend

Run the frontend and API in separate terminals:

```bash
npm run server     # http://localhost:4000
npm run dev        # http://localhost:5173
```

The API creates `data/safehaven.sqlite` on first start and stores uploaded
credential files under `data/uploads/`. These paths are outside the public Vite
assets. Set `PORT`, `CLIENT_ORIGIN`, `DATA_DIR`, or `UPLOAD_DIR` to change the
defaults.

## Project structure

```
src/
  components/       Small reusable pieces
    icons.jsx        LeafLogo, ShieldIcon (inline SVG icons)
    TopBar.jsx        Sticky top navigation/header bar
    GlobalFooter.jsx  Shared footer
    EmergencySOS.jsx  Floating "Emergency SOS" button
    SOSModal.jsx      Crisis helpline + breathing-exercise modal
  layouts/          Page shells that wrap a section's pages
    VictimLayout.jsx  Sidebar + shell for all /victim/* pages
    DoctorLayout.jsx  Sidebar + shell for all /doctor/* pages
  pages/            One file per route/screen
    LandingPage.jsx, RoleSelectionPage.jsx,
    VictimLoginPage.jsx, VictimOnboardingPage.jsx, VictimHomePage.jsx,
    SaarthiChatPage.jsx, VictimResourcesPage.jsx, VictimJournalPage.jsx,
    DoctorLoginPage.jsx, DoctorVerifyPage.jsx, DoctorPendingPage.jsx,
    DoctorHomePage.jsx, DoctorSessionsPage.jsx, DoctorResourcesPage.jsx
  styles/
    tailwind.css      Tailwind directives
    global.css        Fonts, custom scrollbar, "paper-torn" effect, etc.
  assets/           Place images/icons here as the project grows
  App.jsx           Route table (React Router) + top-level app state
  main.jsx          Entry point, mounts <App /> into #root
index.html          Vite's HTML entry (loads /src/main.jsx)
tailwind.config.js  Original color palette, radii, shadows, fonts
vite.config.js      Vite + @vitejs/plugin-react
postcss.config.js   Tailwind/autoprefixer pipeline
```

## What changed vs. the original file, and what didn't

- **Design, copy, colors, spacing, and all interaction logic are
  unchanged.** Every component's JSX and Tailwind classes were moved
  as-is out of the monolithic `<script type="text/babel">` block.
- **Navigation** used to be a hand-rolled `currentPath` state variable
  with a `switch` statement. It's now real client-side routing via
  `react-router-dom` (`<BrowserRouter>` / `<Routes>` / `<Route>`), so
  the same paths (`/victim/home`, `/doctor/verify`, etc.) work, and you
  additionally get working browser Back/Forward and shareable/
  refreshable URLs, which the original didn't have.
- **Tailwind** now runs through the standard PostCSS build (with your
  original theme extension — `terracotta`, `sand`, `sage`, `charcoal`
  colors, `card`/`pill`/`input` radii, and the three custom shadows)
  instead of the `cdn.tailwindcss.com` script tag.
- **React/Babel CDN `<script>` tags are gone** — this is now a normal
  bundled app (`react`, `react-dom` as npm deps, compiled by Vite),
  which is what makes `npm run build` produce an optimized, deployable
  `dist/` folder.

## Saarthi AI chat (Gemini) — API key

`src/pages/SaarthiChatPage.jsx` calls the Gemini API directly from the
browser, exactly like the original prototype did. The only change is
that the (previously hardcoded, empty) API key now reads from an
environment variable so you can supply one without editing source:

```bash
cp .env.example .env
# then edit .env and set VITE_GEMINI_API_KEY=your-key-here
```

For a real deployment you'll want to move this call behind a small
backend/serverless proxy instead of calling Gemini from the client
with an exposed key — the component is already isolated in one file
(`SaarthiChatPage.jsx`), so swapping the `fetch` call for a call to
your own `/api/chat` endpoint is a self-contained change.

## Onboarding persistence

Victim signup/login uses an opaque session token, a stable anonymous ID, and a
unique baseline assessment. Submitting the existing assessment twice is
idempotent. Doctor signup/login stores professional details and accepts PDF,
JPG, or PNG credentials up to 5 MB; new documents remain `PENDING`.

The API surface is available at `/api/auth/signup`, `/api/auth/login`,
`/api/profile`, `/api/onboarding/status`, `/api/onboarding/victim`,
`/api/victim/profile`, `/api/doctor/documents`, and
`/api/doctor/verification-status`.
