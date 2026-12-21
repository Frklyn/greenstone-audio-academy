# Greenstone Audio Academy

An interactive, dark-mode-first single-page learning platform (LMS) for training church audio volunteers on Greenstone's real equipment, channel lists, racks, and workflows.

## Tech Stack
- **React 18** + **Vite 5**
- **Tailwind CSS 3** (dark-mode-first, mobile responsive)
- **Framer Motion** (view & progress transitions)
- **Lucide React** (icons)
- **Recharts** (signal-flow gain staging chart & admin mastery analytics)

## Data Sources & Integrity Rules
- `src/data/greenstone-channel-list.json` — Transcribed verbatim from `GREENSTONE CHANNEL LIST.pdf` (Inputs, Outputs, MEu Direct Outs, TIE Lines, and draft Patch Sheet). Uses the PDF's color scheme (red drums, green guitars/bass, yellow keys, mauve tracks/Dante, blue vocals, cyan video/aux, gold PA matrices).
- `src/data/patchflow-rackpack.json` — Transcribed verbatim from `PATCHFLOW.pdf` ("My first show" Rack Pack: 20U *Amps and Racks* + 12U *Rack 2*). Marked **Draft — pending admin update** wherever connector genders, lengths, or patch rows are incomplete. Missing rows are **never invented** and are excluded from exercises and quizzes.
- **iCloud Video (Module 8)** — Never scraped or downloaded. Provides a safe external link to the iCloud album, optional embed URL, transcript/notes upload (`.txt`/`.md`), and a structured **"What Not To Do"** checklist editor. Module 8 quiz questions generate automatically from admin-entered rules.

> **Note on Console Model:** The supplied `PATCHFLOW.pdf` confirms the MixRack is an **Allen & Heath dLive CDM64** paired with the **dLive C3500** surface (not DiGiCo). The Equipment Profile Switcher lets admins add DiGiCo or any other console profiles without changing code.

## Running Locally
```bash
cd greenstone-audio-academy
npm install
npm run dev
```

Build for production:
```bash
npm run build
npm run preview
```

## Accessing the Admin Dashboard
1. On the login screen, switch to the **Admin** tab.
2. Enter your configured Admin Password (can be changed anytime under **Admin → AI & Quiz Settings**).
3. Inside Admin you can:
   - **Analytics & Heatmap:** View volunteer progress, module mastery heatmap, average mastery chart, per-question failure rates with recommended modules, and export CSV.
   - **Equipment Profiles:** Create, clone, edit, or upload updated JSON channel lists / patch sheets, configure the drummer's IEM bus, and inspect automated data-conflict warnings.
   - **Video & Rules (Mod 8):** Paste the iCloud URL, optional embed URL, upload/paste transcript & notes, and manage the "What Not To Do" checklist.
   - **AI & Quiz Settings:** Configure the AI Model Switcher (endpoint URL, Quick Hints model, Detailed Explanations model, and available model list — nothing hardcoded in UI), pass mark (default 80%), and sequential module gating.

## Deploying (Netlify / Vercel / Firebase Hosting)
This is a static Vite SPA (`dist/` output):
- **Netlify:** Build command `npm run build`, publish directory `dist`.
- **Vercel:** Framework preset `Vite`, output directory `dist`.
- **Firebase Hosting:** Point `public` to `dist` in `firebase.json` and run `firebase deploy`.

## Upgrading Storage to Firebase or Supabase
All persistence is isolated in `src/lib/storage.js` (`load`, `save`, `reset`). To move from `localStorage` to Firebase Firestore or Supabase:
1. Replace the `localAdapter` export in `src/lib/storage.js` with your Firestore/Supabase async adapter.
2. Replace the local PIN check in `src/lib/store.jsx` with Firebase Auth or Supabase Auth.
3. Deploy a serverless function for `src/lib/ai.js` (`POST { model, mode, prompt } → { text }`) so your Gemini API key stays server-side.
