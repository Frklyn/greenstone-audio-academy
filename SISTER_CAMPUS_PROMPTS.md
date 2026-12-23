# Greenstone Audio Academy — Prompt History & Sister Campus Playbook

> **Live Reference Site:** https://frklyn.github.io/greenstone-audio-academy/  
> **GitHub Repository:** https://github.com/Frklyn/greenstone-audio-academy  
> **Notion Curriculum Database:** https://app.notion.com/p/43dbe85856cb81c4875ecee910422cba

This document summarizes every prompt and iteration used to build **Greenstone Audio Academy** from scratch, followed by a single copy-paste **Master Prompt** your sister campus can use to spin up their own customized version.

---

## Part 1: Chronological Summary of Prompts Used

### Phase 1 — Foundation, Data Integrity & Core LMS
1. **Initial Architecture & Data Prompt** *(attached `PATCHFLOW.pdf` and `GREENSTONE CHANNEL LIST.pdf`)*
   - Built a React + Vite + Tailwind CSS + Framer Motion + Lucide + Recharts single-page LMS ("Greenstone Audio Academy").
   - Set strict **Critical Data Handling Rules**:
     - Treat `GREENSTONE CHANNEL LIST.pdf` as the verbatim source of truth (inputs, outputs, TIE lines, direct outs, sockets, `+48V`, Dante, and PDF color coding).
     - Treat `PATCHFLOW.pdf` as a draft only — never invent missing rows; flag incomplete items as *"Draft — pending admin update"*.
   - Added **Equipment Profile Switcher** (so multiple consoles/rigs can be swapped dynamically without hardcoding answers) and configurable **AI Model Switcher** (no hardcoded model names).
   - Built Volunteer login (Name/Email), Admin Dashboard (progress heatmap, weak areas, per-question failure rates, CSV export), 80% quiz pass mark, adaptive remedial review gating, and interactive labs (Virtual Patch Bay, Signal Flow Puzzle, Console Surface Diagram, Rack Pack Visualizer, Dante Network Simulator, Click/Mix-Minus Routing).

### Phase 2 — Live Preview & Campus-Specific Gear / Access Rules
2. **Live Preview Request:** *"Open the preview I want to watch you building."*
   - Started live Vite dev server (`localhost:5173`) and verified layout in the browser preview.
3. **Invite-Only Tracks, Real Campus Rig & System Setup / Troubleshooting:**
   - Marked **The Console (dLive C3500)**, **Dante Audio Networking**, and **Tracks & Ableton** as **Invite-Only** specialist modules (unlockable via invite codes or Admin approval without blocking regular modules).
   - Added dedicated **Audio System Setup** (Golden Power-Up/Down order, rack hookup, line check) and **Live Troubleshooting** modules + interactive simulators.
   - Updated the stage rig to Greenstone's exact hardware: **Roland VAD716** (Direct/Phones outs for Kick through Ride + 4 Toms on Ch 1–8; Cymbals via Master Out to Ch 9–10 OH L/R), **Nord Stage 3** on Primary Keys (`PIANO`, Ch 17–18, Passive DI, 48V OFF), and **Roland Juno** on Second Keys (`Keys`, Ch 19–20, Active DI, 48V ON).

### Phase 3 — Brand Redesign & Mixing Fundamentals
4. **Brand Alignment & Always-Dark Editorial Theme:**
   - *"Use the design language and theme used on `https://rhemamerch.co.za` ... redesign to match the brand ... Dark theme always."*
   - Adopted the gallery-grade monochrome aesthetic (`#000000` canvas, `#0a0a0a` cards, `1px` `white/15` hairline borders, `0px` sharp corners, `Poppins` body/display + `Cormorant` italic serif accents, high-contrast white/black buttons).
5. **Mixing, EQ, Compression & Inserts + Reading a Patch Sheet:**
   - *"Add specific lessons on gain structure and its importance, fader mix with panning, purpose of EQ and compression, high-pass and low-pass, what an insert is and how to use it (e.g. dLive Dyn8 and De-Esser FX) ... also in troubleshooting and patching, teach them how to read a patch sheet."*

### Phase 4 — Official Manuals, Physics Crash Course, Glossary & Anti-Cramming Quizzes
6. **Official User Guides, Ear/Physics Module 1 & Glossary/Flashcards** *(attached `V71_reference_eng05_W.pdf`, `dLive C Class Getting Started Guide`, `C3500 Technical Datasheet`, `ME-1 Getting Started Guide`)*:
   - Added **Module 01: The Ear, Sound Physics, Phase & Time Alignment** (crash course on hearing, decibels, wavelengths, out-of-phase cancellation, comb filtering, and time alignment + interactive Phase & Speaker Delay Lab).
   - Added **Allen & Heath ME-1 Personal Mixers** (used by the band AND Vox 1 & Vox 2 IEMs) with custom front/rear panel illustrations, plus dLive C3500 system architecture and VAD716 stage diagrams.
   - Added an always-available **Glossary & Interactive Flashcard Self-Test** in the top navigation bar.
7. **Anti-Cramming Randomized Quizzes:**
   - *"The quiz should be totally random, and no two should be the same so that we are not testing the ability to cram, but that they actually know the stuff."*
   - Upgraded the quiz engine to use cryptographic randomness, parametric physics/mixing generators, and unseen-question prioritization so no two attempts repeat the same quiz.

### Phase 5 — Universal Fundamentals, 6-Week Program & Optional Wiring Deep-Dive
8. **Universal Audio Engineering Fundamentals & 6-Week Structure:**
   - *"Make the lessons more interactive and detailed on the concepts and fundamentals behind audio as a whole — different mic types, why they pick up the way they do, passive & active DIs, passive & active speakers and where to use what — structured as a 6-week process."*
   - Restructured the Core Curriculum into **Weeks 01–06**, added dedicated **Microphones & Polar Pattern Physics** and **Speakers & Amplifiers (Passive vs Active)** modules, and embedded interactive inline widgets (`Decibel Scale`, `Mic Polar Patterns`, `Balanced Cable Hum Rejection`, `Passive vs Active DI`, `Passive vs Active Speakers`, `7-Band EQ Explorer`, `Compressor Transfer Curve`) + inline **Quick Checks**.
9. **Cleanup & Optional Cable Wiring Module:**
   - Clarified that the *"What Not To Do"* video was build guidance (not a volunteer module) and removed it from the curriculum.
   - Added **Optional Technical Deep-Dive: Cable Wiring, Connectors & Turnarounds** with pinout diagrams for **3-Pin XLR (AES14)**, **TS/TRS Jacks**, **speakON NL4 & NL8**, **Turnarounds / Polarity Barrels / Y-Cables**, and **Cat5e/Cat6 STP & EtherCon (T568B)**.
   - Removed excess eyebrow subtitles on headers/week bars for a cleaner editorial look.

### Phase 6 — Publishing, Admin Portal Controls & Notion Sync
10. **Deployment & Security:**
    - Published live to **GitHub Pages** (`https://frklyn.github.io/greenstone-audio-academy/`).
    - Updated the Admin Password and removed any password hint from the public login screen.
11. **Expanded Admin Portal:**
    - *"On the admin portal, I should be able to see who has logged in, when, and what their progress is, assign new admins, and allow people to do modules they haven't reached yet."*
    - Built **Admin → Users, Logins & Access** with login timestamps, login activity log, overall progress bars, one-click Admin promotion/demotion, and per-user module unlock overrides.
12. **Notion Curriculum Database:**
    - Created a structured Notion database containing all 14 modules, tracks, weeks, status, labs, and editable engineer note sections.

### Phase 7 — Deep Audio Research, Real Web Audio Labs & Multitrack Mixing Desk
13. **Practical Ear-Training & FOH Drills (`/teamwork`):**
    - *"Do deep research on audio and turn the site not just into theory learning but also practical exercises."*
    - Added **4 real interactive labs**:
      - **Ear Training & Audible Phase Lab** (real Web Audio API frequency/pink-noise recognition + audible 180° phase cancellation)
      - **Live Feedback Hunter & HPF/Compressor Sandbox** (real Web Audio 6-band EQ feedback-killing drill + live 100 Hz HPF & Compressor toggle)
      - **Stage Mic, DI & Speaker Deployment Lab**
      - **Interactive Pin-Out & Continuity Cable Tester Bench**
14. **Real 11-Channel Multitrack Mixing Exercise** *(attached Mike Senior's `Mystery` multitrack WAV stems)*:
    - Converted all 11 stems to lightweight web MP3s and built a synchronized **11-Channel Web Audio Mixing Console** (Faders, Pan, Mute, Solo, Loop, Scrubber, Master Meter, HPF, 3-Band EQ, Compressor + Gain Reduction meter) with a graded **"Check My Mix"** validator.

---

## Part 2: What Your Sister Campus Should Prepare First

Before running the Master Prompt below, gather these 5 items for your campus:
1. **Campus Channel List PDF** (Inputs, Outputs, Direct Outs/ME, TIE Lines, `+48V`, signal types, and color coding).
2. **Rack / Patchflow PDF** (if available — even a draft is fine).
3. **Exact Stage Gear List** (Console model + Stagebox/MixRack, Drum kit & how outputs are split, Primary & Secondary Keyboards, Personal Mixer system like ME-1/Aviom/P16, Wireless Mics & IEM models, Amplifiers/Speakers).
4. **Brand Reference** (website URL or color/font guidelines + preferred dark/light mode).
5. **Optional Multitrack Stems** (e.g., an educational excerpt from `cambridge-mt.com` or a 45-second worship rehearsal recording for the live mixing desk).

---

## Part 3: Copy-Paste Master Prompt for Your Sister Campus

> Replace the `[BRACKETED]` sections with your sister campus's details, attach your Channel List PDF (and optional Rack PDF / multitrack stems), and paste into Google Antigravity:

```text
Role: You are an expert Full-Stack Developer and Live Audio Instructional Designer.

Goal: Build a comprehensive, interactive single-page web application titled "[CAMPUS NAME] Audio Academy" to train church audio volunteers on both universal audio engineering fundamentals AND our campus's real equipment over a structured 6-week program.

Tech Stack: React + Vite, Tailwind CSS, Framer Motion, Lucide React, Recharts, and native Web Audio API for real audible ear-training and mixing labs. Mobile-responsive.

Design Language:
- Match our brand aesthetic: [e.g., Always-dark gallery monochrome inspired by rhemamerch.co.za — #000000 canvas, #0a0a0a cards, 1px white/15 hairline borders, 0px sharp corners, Poppins body/display + Cormorant italic serif accents, clean headers without cluttered eyebrow subtitles].

Critical Data Rules:
- Use our attached Channel List PDF as the exact source of truth for inputs, outputs, sockets, phantom power (+48V), direct outs, and Dante/recording tie lines. Keep its color legend.
- Treat any incomplete Patchflow / Rack PDF as a draft only — never invent missing rows; flag incomplete items as "Draft — pending admin update."
- All quizzes must be cryptographically randomized and prioritize unseen questions so no two attempts are the same (anti-cramming, 80% pass mark, explanations referencing our real channel list).

Our Campus Equipment Profile:
- Console & Stagebox: [e.g., Allen & Heath dLive C3500 + CDM64]
- Drums: [e.g., Roland VAD716 — Direct/Phones outs Ch 1–8, Cymbals via Master Out Ch 9–10]
- Keys: [e.g., Nord Stage 3 (Passive DI, 48V OFF) & Roland Juno (Active DI, 48V ON)]
- Personal Mixers / IEMs / RF: [e.g., Allen & Heath ME-1 for Band + Vox 1 & 2, Shure ULXD4Q & PSM900]
- Amps & PA: [e.g., Martin Audio iK42 via NL8 to Passive Line Array & Subs]

Curriculum Structure:
- 6-Week Core Curriculum:
  - Week 1: The Ear, Sound Physics, Decibels, Phase & Time Alignment (Haas effect, LR24 sub alignment) + Web Audio Ear Training & Phase Lab.
  - Week 2: Microphones (Dynamic/Condenser/Ribbon & polar pattern physics, NOM, Inverse Square Law), Signal Levels/Cables/Passive vs Active DIs, and Speakers & Amplifiers (Passive vs Active & where to use each) + Interactive Deployment Lab & Signal Flow Puzzle.
  - Week 3: Mixing, Gain Structure, Fader/Panning, HPF/LPF, 7-Band EQ, Compression & Inserts (Dyn8 / De-Esser FX) + Live Web Audio Feedback Hunter/HPF/Comp Lab + Synchronized Multitrack Mixing Console (using attached stems).
  - Week 4: Audio System Setup (Golden Power-Up/Down order) + Patching & How to Read a Patch Sheet + Virtual Patch Bay.
  - Week 5: RF, IEMs, Wedges & Personal Mixers + Drums & Keys Rig (with custom SVG hardware diagrams).
  - Week 6: Live Troubleshooting (Half-Split method, patch-sheet fault tracing, Swap & Isolate cable protocol) + Interactive Troubleshooting Simulator.
- Optional Technical Deep-Dive (Always Unlocked):
  - Cable Wiring, Connectors & Turnarounds (XLR AES14, TS/TRS Jacks, speakON NL4/NL8, Turnarounds/Polarity Barrels/Y-Cables, Cat5e/Cat6 STP T568B) with SVG pinout diagrams + Interactive Cable Tester Bench.
- Invite-Only Specialist Modules (Admin approval or invite code):
  - The Console, Dante Audio Networking (with Dante Simulator), and Tracks & Ableton (with Click Mix-Minus Routing Lab).
- Always-Available Navigation:
  - Searchable Audio Glossary + Interactive Flashcard Self-Test in the top header.

Admin Portal & Auth:
- Volunteer login (Name + Email) and Admin login (Password: [YOUR_ADMIN_PASSWORD], no password hint shown on login).
- Admin Dashboard with:
  1. Analytics & Module Mastery Heatmap + Per-Question Failure Rates + CSV Export.
  2. Users, Logins & Access: See who logged in, last login timestamp, login history log, progress bars, assign/remove Admins by email, and per-user module unlock overrides (allow volunteers to access future/invite-only modules early).
  3. Equipment Profile Switcher & JSON Editor (so additional consoles/rooms can be added without code changes).
  4. Configurable AI Model Switcher & Invite Codes.
- Structure storage cleanly in `src/lib/storage.js` for easy Firebase/Supabase upgrade later.

Deployment:
- Build and publish to GitHub Pages (or Netlify) and give me the live shareable link.
```
