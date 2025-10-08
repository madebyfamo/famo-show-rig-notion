# FAMO Show Rig — Notion [AI Implementation Spec]

> Purpose: deterministic, **add‑only** wiring of "FAMO Show Hub 🎬" using the Notion API, with strict, explicit goals per function and unambiguous behaviors so agents can cooperate without guessing.

---

## 0) System Constraints & Mode Guards

- **Add‑only**: never delete or convert existing blocks/databases. Only append new blocks, update database properties, and (optionally) change parents for known pages/databases.
- **Truth Anchor**: operate only against the page whose id == `HUB_PAGE_ID` (.env). Any function that targets the Hub must assert this is present.
- **Idempotency**: all functions MUST be safe to run multiple times. Re‑running cannot duplicate sections in a way that breaks the page or invalidate existing structures.
- **No inline linked views via API**: Notion API cannot create inline linked database views. Implementation MUST NOT attempt to. These are left for a manual pass.
- **Environment**: Node.js 18+ (v20 preferred). Notion SDK `@notionhq/client ^2.2.14`. `dotenv ^16.4.5`.
- **Secrets**: Secrets live ONLY in `.env`. `.env.template` MUST be token‑free to avoid leaks.

---

## 1) Environment Contract (.env)

Lines must be `KEY=VALUE` (no spaces around `=`, no quotes). Keys used:

- `NOTION_TOKEN` *(required)*: Notion internal integration token. Integration must be invited to every page/DB we touch with **Full access**.
- `HUB_PAGE_ID` *(required)*: 32‑char page id for "FAMO Show Hub 🎬".
- `PLAYBOOK_VIEW_URL` *(optional, preferred)*: "Copy link to view" URL for Playbook Canon **Gallery** view.
- `CONTENT_PIECES_VIEW_URL` *(optional, preferred)*: "Copy link to view" URL for Content Pieces **Kanban by Status** view.
- `SEASON_CAPSULES_VIEW_URL` *(optional, preferred)*: "Copy link to view" URL for Season Capsules **Calendar (Publish)** view.
- `OVERVIEW_PAGE_ID` *(optional)*: page id for "00 | The FAMO Show — Overview 🎬" (fallback if no view URL provided).
- `METRICS_PAGE_ID` *(optional)*: page id for "📊 Metrics Dashboard — The FAMO Show".
- `FILM_STUDY_PAGE_ID` *(optional)*: page id for "🎞️ Film Study — Weekly".
- `PLAYBOOK_DB_ID` *(optional)*: database id for "📚 Playbook Canon v2" (fallback if no view URL provided).
- `CONTENT_DB_ID` *(optional)*: database id for "🚀 Content Pieces".
- `CAPSULES_DB_ID` *(optional)*: database id for "🍂 Season Capsules".

**Parsing check** (agents may run before scripts):

```bash
node -e 'import("dotenv/config"); console.log({HUB:!!process.env.HUB_PAGE_ID, TOKEN:!!process.env.NOTION_TOKEN})'
# expected → { HUB: true, TOKEN: true }
```

---

## 2) Functions Overview (public CLI commands)

### 2.1 `quicklinks` → `addQuickLinks()`
**Goal**: Create the "📚 Canon & Documentation (the Books)" section with a two‑column layout and inject **Quick Links — Canon** cards in the **right** column. If columns can't be resolved, add links under the Hub as a single column (drag‑ready fallback).

**Inputs**: `HUB_PAGE_ID`, optional `PLAYBOOK_VIEW_URL`, `CONTENT_PIECES_VIEW_URL`, `SEASON_CAPSULES_VIEW_URL`, and/or their page/db ids.

**Behavior**:
1. Append a `heading_2` "📚 Canon & Documentation (the Books)" and a blank `column_list`.
2. Append **two** `column` blocks to that `column_list`.
3. Resolve `rightColId` by reading children of the `column_list` (fallback: place links under Hub if not resolvable).
4. Insert a `heading_3` "Quick Links — Canon" then six link blocks (prefer **bookmark** to view URL, else `link_to_page`):
   - Overview
   - Playbook Canon v2 (Gallery)
   - Content Pieces (Kanban by Status)
   - Season Capsules (Calendar (Publish))
   - Metrics Dashboard
   - Film Study — Weekly
5. **Idempotent**: running again should add at most one additional Canon block set; agent SHOULD check for an existing "Quick Links — Canon" heading and skip creation if already present (optional enhancement).

**Logs**:
- `✅ Quick Links — Canon added to the right column.`
- `✅ Quick Links — Canon added under Hub (fallback single-column).`
- On failure: throw explicit error with cause.

**Edge Cases**:
- Missing `HUB_PAGE_ID` → hard error.
- No view URLs and no page/db ids → error "Need viewUrl or pageId/dbId for …".
- Right column resolution fails → fallback under Hub (single column).

---

### 2.2 `toc` → `addTOC()`
**Goal**: Ensure a native **Table of contents** block exists on the Hub (near the top sections).

**Behavior**:
- Append `heading_3` "Table of Contents" and a `table_of_contents` block.
- **Idempotent** enhancement (optional): Detect existing TOC and skip duplicate.

**Logs**: `✅ Table of Contents block added.`

---

### 2.3 `reparent` → `reparentPages()`
**Goal**: Ensure key pages and databases are **children of the Hub** in the left sidebar (for clarity & permissions).

**Inputs**: Known page ids (`OVERVIEW_PAGE_ID`, etc.) and database ids (`PLAYBOOK_DB_ID`, `CONTENT_DB_ID`, `CAPSULES_DB_ID`).

**Behavior**:
- For each id provided:
  - If *page*: `pages.update({ parent: { page_id: HUB_PAGE_ID } })`.
  - If *database*: `databases.update({ parent: { page_id: HUB_PAGE_ID } })`.
- **Idempotent**: safe if already nested.

**Logs**: `↳ Nested page <id> under hub` / `↳ Nested database <id> under hub`, then `✅ Re-parent complete.`

**Edge Cases**:
- 403 / permission denied → warn with id, continue others.
- Invalid ids → warn, continue others.

---

### 2.4 `props` → `addContentPieceProps()`
**Goal**: Ensure **🚀 Content Pieces** has the QC checkboxes, metrics/baselines (Percent), and two formulas (**Below Baseline?**, **DoD Complete**) without API validation errors.

**Behavior** (two-phase to avoid type errors):
1. **Phase 1** — Create/ensure base properties:
   - Checkboxes: `QC — Hook<3s`, `QC — 8–10s beat`, `QC — Color pass`, `QC — Loudness`, `QC — Captions`, `QC — End-card`, `QC — Export preset`.
   - Numbers (Percent): `Metrics — Hook 3s (%)`, `Metrics — Hold 8–10s (%)`, `Metrics — Completion (%)`, `Metrics — Cover CTR (%)`.
   - Numbers (Percent): `Baseline — Hook 3s (%)`, `Baseline — Hold 8–10s (%)`, `Baseline — Completion (%)`, `Baseline — Cover CTR (%)`.
2. **Phase 2** — Add formulas with null guards:
   - **Below Baseline?**
     ```
     or(
       if(empty(prop("Metrics — Hook 3s (%)")) or empty(prop("Baseline — Hook 3s (%)")), false, prop("Metrics — Hook 3s (%)") < prop("Baseline — Hook 3s (%)") * 0.9),
       if(empty(prop("Metrics — Hold 8–10s (%)")) or empty(prop("Baseline — Hold 8–10s (%)")), false, prop("Metrics — Hold 8–10s (%)") < prop("Baseline — Hold 8–10s (%)") * 0.9),
       if(empty(prop("Metrics — Completion (%)")) or empty(prop("Baseline — Completion (%)")), false, prop("Metrics — Completion (%)") < prop("Baseline — Completion (%)") * 0.9),
       if(empty(prop("Metrics — Cover CTR (%)")) or empty(prop("Baseline — Cover CTR (%)")), false, prop("Metrics — Cover CTR (%)") < prop("Baseline — Cover CTR (%)") * 0.9)
     )
     ```
   - **DoD Complete**
     ```
     and(
       prop("QC — Hook<3s"),
       prop("QC — 8–10s beat"),
       prop("QC — Color pass"),
       prop("QC — Loudness"),
       prop("QC — Captions"),
       prop("QC — End-card"),
       prop("QC — Export preset")
     )
     ```

**Logs**: `✅ Content Pieces properties & formulas ensured.` or explicit validation error with `request_id`.

**Edge Cases**:
- `CONTENT_DB_ID` missing → hard error with instruction to set it.
- Pre‑existing properties with incompatible types → API may reject; agent SHOULD change types first (manual fallback documented below).

---

### 2.5 `hub:intro` → `addHubIntro()`
**Goal**: Add a polished **intro paragraph** and the top‑level **section headings** to the Hub so the page reads like a structured command center even before linked views are placed.

**Behavior**:
- Append, in order:
  - `heading_1`: "Welcome to The FAMO Show Hub 🎬"
  - `paragraph`: mission sentence
  - `callout`: compact flow summary (Idea → Content Piece → Publish → Metrics → Patch → Canonize/Retire)
  - `heading_2`: "📚 Canon & Documentation (the Books)"
  - `heading_2`: "Table of Contents" + TOC block
  - `heading_2`: "🎛 Adjustables Library (master list)" + explanatory paragraph
  - `heading_2`: "🍂 Season Capsules (curated monthly style packs)"
  - `heading_2`: "📈 Metrics & Feedback Loops"
  - `heading_2`: "🧭 Governance & Editions"

**Idempotency**: optional enhancement to detect existing headings before adding.

**Logs**: `✅ Hub intro + section headings added.`

---

### 2.6 `seed:piece` → `seedContentPiece()`
**Goal**: Create a "Template — Content Piece (Duplicate me)" page inside **🚀 Content Pieces** with the working 2‑column layout and guide blocks, so users duplicate this until Notion exposes default templates via API.

**Behavior**:
- Create page in `CONTENT_DB_ID` with `Name` "Template — Content Piece (Duplicate me)".
- Append `column_list` with:
  - **Left**: `h3` "Switchboard — Synced (paste here)"; toggle "Notes / Script & Beats"; toggle "Shot Checklist (optional)" with 5 bullets.
  - **Right**: 3 callouts (Metrics; Sponsor Slots; DoD/QC Gate) + "Publish Log" toggle with 3 bullets.

**Logs**: `✅ Seeded "Template — Content Piece (Duplicate me)" page in Content Pieces.`

**Edge Cases**: `CONTENT_DB_ID` missing → hard error.

---

### 2.7 `qa` → `qaReport()`
**Goal**: Emit a concise **terminal checklist** confirming Hub structure and Content Pieces schema completeness.

**Behavior**:
- List Hub children; report:
  - TOC present? (bool)
  - Canon heading present? (bool)
  - Column lists count (int)
  - Any "Quick Links‑like" blocks present? (bool via bookmark/link_to_page presence)
- Retrieve `CONTENT_DB_ID` schema and report missing properties among the required set.

**Sample Output**:
```
— QA: Hub —
TOC present: ✅
Canon heading present: ✅
Column lists on page: 2
Any Quick Links-like blocks found: ✅
— QA: Content Pieces —
Missing properties: none ✅
```

---

## 3) Execution Ordering (Runbook)

1. **Intro polish** (optional first‑run nicety): `npm run hub:intro`
2. **Canon + structure**: `npm run quicklinks` → `npm run toc` → `npm run reparent`
3. **Schema**: `npm run props`
4. **Template seed**: `npm run seed:piece`
5. **Checklist**: `npm run qa`

> Re‑run any step safely. Only the `quicklinks` section may duplicate if run repeatedly; agent SHOULD check for existing "Quick Links — Canon" heading before appending to avoid noise.

---

## 4) Manual Finalization (API gaps)

- **Inline linked views (6x)** under "🎛 Adjustables Library (master list)":
  - Accent Colors • Motion Language • Lighting Ratios • Type Behaviors • Signature Transitions • SFX Beds
  - Create **linked view of database** → Table (compact), show columns: Name / Status / Canonized / Color Hint / Notes / Show; sort Canonized ↓ then Status; optional filter `Show = The FAMO Show 🎬` and `Status ≠ Retired`.
- **Default page template** for Content Pieces: until API supports templates, duplicate the seeded page and (manually) set default via UI.
- **Formulas**: If API rejects formulas, paste the exact strings from §2.4 into Notion UI (types must be Percent for metrics/baselines).

---

## 5) Error Handling & Recovery

- **"Set HUB_PAGE_ID in .env"**: `.env` missing or mis‑parsed; ensure `.env` exists in project root and values are `KEY=VALUE` with no quotes/spaces. Use the parsing check snippet in §1.
- **`validation_error: Type error with formula`**: ensure metrics/baselines exist and are **Number (Percent)**, then apply the null‑guarded formula from §2.4.
- **`permission_error` / 403**: invite integration to each page/DB with **Full access**.
- **Right column resolution failure** in `quicklinks`: script falls back to adding links under Hub; human can drag into right column later.
- **Bad IDs**: copy the 32‑char id from the page URL; hyphenated ids are acceptable to the SDK.

---

## 6) Logging Conventions (for agents)

- Success lines are prefixed with `✅`.
- Soft issues/warnings with `⚠️` (script continues).
- Hard stops throw with a clear message and, if available, `{ code, request_id }` from Notion.

---

## 7) Acceptance Criteria (Definition of Done)

- **Hub** contains: H1 intro, Canon H2 + 2‑column section with **Quick Links — Canon** in the **right** column (or staged below Hub pending a drag), TOC block, headings for Adjustables / Season Capsules / Metrics / Governance.
- **Sidebar** shows Overview / Playbook Canon v2 / Content Pieces / Season Capsules / Metrics / Film Study nested under Hub.
- **🚀 Content Pieces** DB has:
  - 7 QC checkboxes.
  - 4 Metrics % and 4 Baseline % fields (type: Percent).
  - 2 formulas: **Below Baseline?** and **DoD Complete** evaluating correctly on a test row.
- A page named **"Template — Content Piece (Duplicate me)"** exists with the specified layout.

---

## 8) Pseudocode Summaries (for portability)

**addQuickLinks()**
```
require HUB_PAGE_ID
append [H2 Canon, column_list] to hub
find column_list id (from append response or last column_list on hub)
append two [column] children to column_list
resolve rightColId (2nd column) else set null
build header H3 + cards[] preferring bookmark(viewUrl) else link_to_page(id)
if rightColId: append to right column else append to hub (fallback)
log success
```

**addTOC()**
```
require HUB_PAGE_ID
append [H3 "Table of Contents", table_of_contents] to hub
log success
```

**reparentPages()**
```
for each known pageId: pages.update(parent=hub)
for each known dbId: databases.update(parent=hub)
warn and continue on 403/invalid
log complete
```

**addContentPieceProps()**
```
require CONTENT_DB_ID
update database: add/ensure checkboxes + percent numbers
update database: add formulas (null-guarded)
log success
```

**addHubIntro()**
```
append intro H1, paragraph, callout, then H2 sections (Canon, TOC+block, Adjustables, Capsules, Metrics, Governance)
log success
```

**seedContentPiece()**
```
require CONTENT_DB_ID
create page "Template — Content Piece (Duplicate me)" in DB
append column_list with left/right content as specified
log success
```

**qaReport()**
```
list hub children; print booleans/counters
retrieve content DB schema; list missing properties if any
log checklist
```

---

## 9) Security & Hygiene

- Never store tokens in `.env.template` or in source files.
- `.gitignore` MUST include `.env` and `.env.backups/`.
- Optional: keep timestamped backups of `.env` after you verify it works.

```bash
mkdir -p .env.backups && cp .env ".env.backups/.env.$(date +%Y%m%d-%H%M%S)"
```

---

## 10) Roadmap (optional next primitives)

- `views:lab`: add saved views for "Lab Backlog" / "Workshop Staging" in Content Pieces (read‑only, add‑only config).
- `capsule:seed`: seed a Season Capsule skeleton page with required properties and guidance.
- `metrics:baseline`: set default Baseline % values for a new season (safe only if fields empty).

---

**End of Spec**
