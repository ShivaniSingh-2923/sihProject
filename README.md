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
defaults. Sign-in and signup are rate-limited per client IP to 10 and 5 attempts
per 15 minutes respectively; `AUTH_LOGIN_RATE_LIMIT` and
`AUTH_SIGNUP_RATE_LIMIT` can override those limits.
Authenticated sessions expire after 10 minutes without activity and are
extended by authenticated API requests. Set `SESSION_IDLE_TIMEOUT_MINUTES` to
change the idle timeout.

## Administrator bootstrap and verification

Create the first administrator locally with `npm run create-admin`. The command
prompts for an email and password; alternatively, provide `ADMIN_EMAIL` and
`ADMIN_PASSWORD` in the environment. The password is hashed with the same
scrypt format used by account login. Bootstrap refuses to create another
administrator if one already exists. Admins sign in at `/admin/login` to review
pending professional applications and their documents. Public signup does not
allow the ADMIN role. Support-case assignments must be created by an
administrator through `POST /api/admin/support-assignments`; support personnel
cannot assign themselves to victim accounts. New assignments remain pending
until the victim accepts them in `/victim/support-requests`; victims can decline
requests or withdraw consent later. Doctors only receive access while consent is
active. Existing active assignments are migrated to pending and require
re-consent.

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

## Saarthi AI chat (Groq) — API key

Saarthi chat calls the server-side `/api/saarthi/chat` endpoint. The server
forwards victim messages to Groq's chat-completions API using `GROQ_API_KEY`.
The key is not exposed to the browser.

```bash
cp .env.example .env
# then edit .env and set GROQ_API_KEY=your-key-here
```

The chat UI tells users before their first message that messages are sent to
Groq, an outside AI service. Saarthi is not a therapist or emergency service.
The server checks messages for direct safety phrases locally and uses a
separate Groq classification check for possible indirect risk. If that check
fails, local phrase detection remains active. AI-generated replies are filtered
for phone-like numbers; crisis contact numbers are supplied by the app only.
India crisis contacts are maintained centrally in
[`shared/crisisContacts.js`](./shared/crisisContacts.js) and appear as tappable
telephone links in the Emergency SOS modal and Saarthi chat.

## Onboarding persistence

Victim signup/login uses an opaque session token, a stable anonymous ID, and a
unique baseline assessment. Submitting the existing assessment twice is
idempotent. Doctor signup/login stores professional details and accepts PDF,
JPG, or PNG credentials up to 5 MB; new documents remain `PENDING`.

The API surface is available at `/api/auth/signup`, `/api/auth/login`,
`/api/profile`, `/api/onboarding/status`, `/api/onboarding/victim`,
`/api/victim/profile`, `/api/doctor/documents`, and
`/api/doctor/verification-status`.
