# IntelliGuard Smart Asset Manager — Standalone Showcase Website Design

**Date:** 2026-11-26
**Branch:** `main`
**Size:** Project (standalone multi-section static product showcase with live HTML product UI, pulsing architecture diagram, interactive `Live now` / `Coming soon` tabs, and full multi-viewport browser verification gate)

---

## 1. Intent & Why

IntelliGuard needs a public showcase website for outsiders (judges, recruiters, prospective pilot teams, and stakeholders) who want to see every shipped capability of **IntelliGuard Smart Asset Manager (SAM)** alongside what is coming next on the roadmap.

The showcase is a **standalone static website** completely separate from the live Expo + .NET 10 + FastAPI + PostgreSQL 18 application container. Keeping it isolated in `website/` ensures the live app served at `/` in `Dockerfile` and `backend/IntelliGuard.API/Program.cs` stays untouched while giving visitors a fast, self-contained product tour and roadmap overview.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Showcase all real `main` capabilities using live HTML product UI (never generic placeholder dashboards):
  - **AI Invoice OCR intake:** Phone photo upload auto-fills vendor name, invoice date, +1-year default warranty, and serial/model regex fields (`58/60` on the controlled 20-image degraded benchmark, including `12/12` on 7-degree rotated invoices).
  - **QR asset & employee tracking:** Built-in QR generation per serial number, mobile camera scan lookup, asset/employee CRUD, department filters, and timestamped audit trails.
  - **5-second persistent Windows lockdown:** Single-tap `Report Stolen` queues a `Lock` command; the .NET 10 Windows Service disconnects the console session every 5 seconds and writes fail-closed ACL-protected local state (`%ProgramData%\IntelliGuard\Agent\lockdown.state`) that persists across reboots and offline states until restored to `Active`.
  - **Unified stack:** One Expo/React Native codebase (iOS, Android, Web) backed by a single-container Docker Compose stack (.NET 10 Minimal API, FastAPI + Tesseract OCR, PostgreSQL 18).
- Provide an interactive click-only **`Live now` / `Coming soon`** tab switcher (`tabs-tour`) so outsiders can clearly separate shipped features from upcoming work.
- Deliver a minimalist, flat-surface aesthetic paired with high-craft non-gradient animation.
- Pass all `design-taste-frontend` checks (`copy-lint.mjs`, `consistency.mjs`, `assets/layout/check.mjs`, `perf.mjs`, and `gate.mjs` -> `GATE: PASS`).

### Non-Goals
- No backend API calls, authentication, or database writes from the showcase site.
- Zero modifications to `Dockerfile`, `docker-compose.yml`, `backend/`, `mobile/`, `ai-service/`, or `windows-agent/`.
- No JavaScript build tooling or frontend framework (React, Next.js, Vite, Tailwind); per `ponytail`, the site is a zero-build static folder (`website/`).

### Anti-Goals
- **No AI-slop gradients:** No mesh, aurora, iridescent, glowing-orb, glassmorphism, or CSS gradient grounds/panels (`gradient-mesh`, `grain-gradient`, `aurora-curtains`, `fluted-glass`, `silk-folds`, `orb-sphere`, `god-rays`, `caustics`, `backdrop-filter`, or violet/lavender hues).
- **No generic scroll fade-ins:** No card/row fade-in or stagger on scroll, no scroll-jacking, and no parallax on text.
- **No fabricated proof or overclaiming:** No invented testimonials, customer logos, or review counts; never present the `58/60` controlled degraded-image benchmark as production-wide accuracy; never claim `WipeCommand` (currently a safety-gated stub), PDF OCR, or live battery/GPS telemetry (heartbeat is currently static) are shipped.

---

## 3. Approaches Considered

| Approach | Summary | Tradeoffs | Verdict |
|---|---|---|---|
| **A. Single-page static site with clickable `Live now / Coming soon` tabs (`website/`)** | Zero-build static HTML/CSS/JS using `design-taste-frontend` `software` kit and native `tabs-tour` click switcher. | Single file to host anywhere; native tab component for roadmap; full single-page verification gate support; slightly taller scroll than splitting pages. | **Selected** |
| **B. Two-page static site (`index.html` + `coming-soon.html`)** | Separate pages linked from the top nav bar. | Dedicated URL for Coming Soon, but doubles markup maintenance and browser gate passes. | Rejected |
| **C. Compact single-page site without tabs** | Static section list with no interactive switcher. | Smallest possible diff, but loses the interactive Coming Soon tab experience the user requested. | Rejected |

**Why Approach A fits:** It keeps deployment zero-build (`ponytail`), leaves the production Docker image untouched, provides the requested interactive **Coming Soon** tab without page reloads, and aligns directly with `design-taste-frontend`'s `software` workflow and verification gate.

---

## 4. Visual & Motion Direction (Minimalist + High-Craft Animation, Zero AI Gradients)

- **Classification (`design-taste-frontend`):** `page-type="software"`, `site-kind="software"`, `kind="software"`. Output lives in `website/index.html` and `website/assets/`.
- **Palette & Grounds (Builder Calls):**
  - 90–95% neutral flat surfaces (`--g-main`, `--g-alt`, `--g-dark`), crisp 1px hairlines, and one non-violet accent dealt via `start.mjs deal --page software --trade security` (or `it-management`). If any dealt palette returns violet/lavender or relies on gradient washes, re-deal until clean flat neutrals + crisp single accent are obtained.
  - **Brand mark & assets *(our call)*:** Use IntelliGuard's existing `mobile/assets/images/favicon.png` / `icon.png` for the page icon/share metadata and pair the `IntelliGuard` wordmark in the nav/footer with the dealt software mark (or clean geometric shield), keeping the showcase neutral and minimalist rather than forcing the dark MD3 mobile theme.
  - Strictly avoid gradient shaders (`gradient-mesh`, `grain-gradient`, `aurora-curtains`, `fluted-glass`, `silk-folds`, `orb-sphere`, `god-rays`, `caustics`) and CSS gradients on grounds or buttons.
- **Motion & Non-Gradient Effect Budget *(our call)*:**
  1. **Hero entrance (`data-enter`):** Word-mask line-by-line `h1` rise (~700ms per line, 80ms stagger), followed by lead text, buttons, and a crisp UI frame settle (~1.1s total on initial load).
  2. **One non-gradient geometric effect (`effects.mjs`):** To satisfy `design-taste-frontend`'s single `software` effect rule with zero AI gradients, deal strictly from clean geometric/line effects (`grid-pulse`, `ruled-grounds`, `dot-terrain`, or `contour-lines`) inside the one framed `[data-visual]` band (or subtle hero background), excluding all gradient/glow/blob/fog shaders.
  3. **Dealt signature moment(s) (`moments.mjs pick --page software`):** 1–2 non-gradient scroll-driven or typographic/chapter moments in their own dedicated sections (excluding any liquid, wash, or gradient-heavy shader effects).
  4. **Live diagram pulses (`assets/diagrams`):** Animated signal pulses travelling cleanly across the 4-subsystem architecture lanes.
  5. **One live card UI loop (`data-ui-loop`, 2.5–4s cycle):** Crisp state transition inside a single feature card (e.g., invoice photo scan extracting vendor/date/serial, or laptop flagged `Stolen` -> `5s Lock` enforced).
  6. **Interactive tab indicator & micro-interactions (`motion.css` / `motion.js`):** Click-only sliding pill tab indicator for `Live now` / `Coming soon` (fixed panel height, 240ms transform travel), 2px card hover lift, 1px button hover/press step, and animated link underlines.
  7. **Accessibility & Control:** Respect `prefers-reduced-motion: reduce` across all animations and include a pause toggle for any continuous loop lasting past 5 seconds.

---

## 5. Information Architecture & Section Plan

Every section sits inside `main > section` with one `.wrap`, `h2` first, and `--h: 1` or `2` (one or two screens tall at 1440×900).

1. **Navigation (`header.nav`)**
   - Left: IntelliGuard mark + `IntelliGuard` name (`#top`).
   - Links (5 one-word anchors): `Features` (`#features`), `Lockdown` (`#lockdown`), `Architecture` (`#architecture`), `Roadmap` (`#roadmap`), `FAQ` (`#faq`).
   - Primary CTA button *(builder call for `copy.md` verb + object)*: `Try live app` linking to `https://www.intelli-guard.me`.
2. **Hero**
   - Category-first `h1` naming IntelliGuard Smart Asset Manager for small and mid-sized teams.
   - Screen-1 hard fact: **5-second offline Windows lockdown** (`480m` JWT sessions / `5s` polling cycle).
   - Sub-line (15–30 words) explaining receipt-to-inventory intake, QR tracking, and anti-theft enforcement.
   - Actions (max 2): Primary `Try live app` (`https://www.intelli-guard.me`), secondary `See roadmap` (`#roadmap`).
   - Visual: Live HTML UI preview settling on load.
3. **App Frame (`#features`)**
   - Full-width `.app-frame` rendering IntelliGuard's real asset workflow:
     - Left/table view: Seeded hardware records (`SN-2024-001` HP EliteBook 8 G1i — `Active`, `SN-2024-002` Dell XPS 15 — `Stolen / Locked`).
     - Right/detail pane: Assigned employee, warranty expiry, QR tag preview, audit trail entries, and `Report Stolen` / `Mark Active` status controls.
4. **Core Capabilities (Live HTML UI Fragments)**
   - **AI Invoice OCR Intake:** Shows photo upload -> up to 12° automatic deskew + 3-pass Tesseract + blur/total recovery -> populated vendor, invoice date, +1-year default warranty, and serial/model fields (`58/60` on controlled 20-image degraded benchmark).
   - **QR Tag & Employee Tracking:** Per-serial QR code generation, mobile camera scan lookup (`qr`, `code128`, `code39`, `ean13`, `ean8`), employee assignment, and department filters.
   - **5-Second Persistent Windows Lockdown (`#lockdown`):** Tapping `Report Stolen` queues `Lock`; the .NET 10 Windows Service disconnects the active console session every 5s and persists fail-closed ACL-protected state in `%ProgramData%\IntelliGuard\Agent\lockdown.state` across reboots and Wi-Fi loss until marked `Active`. Includes the single `data-ui-loop` state transition.
5. **Signature Moment Section**
   - Dedicated 1–2 screen section hosting the dealt non-gradient moment (stepping cleanly through the theft-to-lockdown lifecycle or high-contrast typographic statement reveal).
6. **System Architecture (`#architecture`)**
   - Pulsing diagram card (`assets/diagrams`) mapping the real 4 subsystems:
     - `Expo Client (iOS / Android / Web)` -> `.NET 10 Minimal API (:8080)` -> `FastAPI + Tesseract OCR (127.0.0.1:5001)`, `PostgreSQL 18`, and `.NET 10 Windows Service (5s poll)`.
   - Real third-party stack/platform icons fetched locally via `icons.mjs` (never redrawn or recoloured).
7. **Interactive Feature & Roadmap Tabs (`#roadmap`, `tabs-tour`)**
   - Fixed-height panels switched by click-only tabs (`Live now` | `Coming soon`):
     - **`Live now` tab:** AI Invoice OCR (`JPEG`, `PNG`, `WEBP`, `TIFF`, `BMP` up to 10 MB), QR generation & camera lookup, Asset & Employee CRUD with JWT & Admin role guards, Timestamped audit log, 5-second offline Windows lockdown, Single-container Docker Compose deployment.
     - **`Coming soon` tab (honestly scoped from codebase + roadmap):**
       - *Near term:* PDF invoice OCR support, EV code-signing for the Windows agent, privacy & security review.
       - *Platform expansion:* Confirmed remote data wipe (`WipeCommand` is currently an unimplemented safety stub), live GPS & battery health alerts (heartbeat telemetry is currently static), native macOS security agent, Microsoft 365 & Google SSO.
       - *Scale:* Linux endpoint agent, multi-client MSP partner portal, automated audit exports.
8. **FAQ (`#faq`, open answers)**
   - Calm section before the close answering:
     - How Windows lockdown stays active without Wi-Fi or after a reboot.
     - Why remote data wipe is listed under Coming Soon (intentionally safety-gated in the current release).
     - What the `58/60` (`96.7%`) OCR benchmark actually measures (4 invoices × 5 degraded variants = 60 fields, controlled test set).
     - How teams deploy IntelliGuard locally or via Docker Compose.
9. **Close & Footer (`footer.closing`)**
   - Dealt close repeating the single primary CTA `Try live app` (`https://www.intelli-guard.me`).
   - Anchor navigation links, trademark attribution line if third-party icons are displayed, and no invented contact addresses, phone numbers, or corporate registration details.

---

## 6. Verification & Acceptance Criteria

- Run `copy-lint.mjs` -> **0 FAILs** (any kept WARN documented with reason).
- Run `consistency.mjs` across `1440`, `1024`, `820`, `768`, `390` -> **0 FAILs**.
- Run `assets/layout/check.mjs` across desktop, tablet, and phone viewports -> **0 findings**.
- Run `perf.mjs` -> **0 FAIL rows**.
- Run `gate.mjs` -> **`GATE: PASS`**.
- Inspect rendered screenshots across viewports (`1440x900`, `1024x768`, `820x1180`, `768x1024`, `390x844`) to verify:
  - Zero AI-style gradients, purple tints, or clipped UI.
  - Smooth hero entrance, live diagram pulses, card loop, and clickable `Live now` / `Coming soon` tab switching.
  - Clean `prefers-reduced-motion` static fallback.

---

## 7. What Is Left to the Builder

1. Copy the `design-taste-frontend` kit assets into `website/assets/` and run the mandatory deal commands (`deal.mjs`, `start.mjs deal/css`, `effects.mjs pick` restricted to non-gradient geometric/line effects such as `grid-pulse`, `ruled-grounds`, `dot-terrain`, or `contour-lines`, `moments.mjs pick` excluding gradient/liquid effects, and structural deals), re-dealing if any violet palette or gradient shader is returned.
2. Author the final copy following `copy.md` / `copy-voice.md` (including voice card, word budget 60–80 words/screen outside UI mocks, and strict sentence case).
3. Fetch real third-party stack icons using `icons.mjs scan`.
4. Build `website/index.html` (and minimal page CSS only where allowed by `SKILL.md` / references).
5. Run the `design-taste-frontend` check suite (`copy-lint.mjs`, `consistency.mjs`, `check.mjs`, `shoot.mjs`, `perf.mjs`, `gate.mjs`) and iterate until `GATE: PASS`.
