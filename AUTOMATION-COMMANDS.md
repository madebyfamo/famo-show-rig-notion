# Automation Commands Guide

**Version 0.3.0** - Five fully-automated commands for hands-off Notion management.

## Overview

These commands enable complete automation of your Content Piece workflow, from creation to baseline seeding. All commands are:
- **Add-only**: Never overwrites existing data
- **Idempotent**: Safe to run multiple times
- **DRY_RUN compatible**: Test before executing with `DRY_RUN=1`
- **Dependency-free**: No schema mutations, only uses existing properties

## Commands

### 1. `piece:new` - Create Single Content Piece

Create a new Content Piece with full two-column body structure and properties.

**Usage:**
```bash
npm run piece:new -- --title "Episode Title" --date 2025-10-15 --sponsor "None"
```

**Options:**
- `--title` or `--name`: Page title (default: "Untitled Content Piece")
- `--date` or `--publish`: Publish date in YYYY-MM-DD format
- `--sponsor`: Sponsor name (default: "None")
- `--capsule`: Season Capsule relation ID (optional)

**Example:**
```bash
npm run piece:new -- --title "Mic Drop Monday" --date 2025-10-15 --sponsor "BrandXYZ"
```

**Creates:**
- Left column: Switchboard section, Notes toggle, Shot Checklist
- Right column: Metrics callout, Sponsor slots, DoD gate, Publish log
- Properties: Status=Draft, Sponsor, Publish Date, Show

---

### 2. `pieces:batch` - Bulk Create Content Pieces

Automatically generate multiple pieces on a schedule with motion cadence rotation.

**Usage:**
```bash
npm run pieces:batch -- --start 2025-10-16 --days 14 --cadence "Lateral,Push/Pull,Static+Inserts,Hybrid"
```

**Options:**
- `--start` or `--begin`: Start date (default: today)
- `--days`: Number of days to generate (default: 7)
- `--cadence`: Comma-separated motion types (default: "Lateral,Push/Pull,Static+Inserts,Hybrid")
- `--sponsor`: Default sponsor for all pieces (default: "None")

**Example - Two weeks with custom cadence:**
```bash
npm run pieces:batch -- --start 2025-10-16 --days 14 --cadence "Lateral,Push/Pull,Static+Inserts,Hybrid" --sponsor "None"
```

**Behavior:**
- Titles: "YYYY-MM-DD — Motion Type"
- Cycles through cadence array
- All pieces created with full body structure
- Sets Motion Language property if it exists in schema

---

### 3. `baseline:seed` - Fill Baseline Percentages

Safely populate empty baseline percentage fields across all Content Pieces.

**Usage:**
```bash
npm run baseline:seed -- --hook 0.40 --hold 0.30 --completion 0.25 --ctr 0.08
```

**Options:**
- `--hook`: Hook 3s baseline % (default: 0.40 = 40%)
- `--hold`: Hold 8-10s baseline % (default: 0.30 = 30%)
- `--completion`: Completion baseline % (default: 0.25 = 25%)
- `--ctr`: Cover CTR baseline % (default: 0.08 = 8%)

**Example:**
```bash
npm run baseline:seed -- --hook 0.40 --hold 0.30 --completion 0.25 --ctr 0.08
```

**Safety:**
- Only fills **empty** fields (never overwrites existing values)
- Scans entire Content Pieces database
- Reports: "X pages updated (scanned Y)"

---

### 4. `capsule:seed` - Create Season Capsule

Generate a new Season Capsule with visual guidance blocks.

**Usage:**
```bash
npm run capsule:seed -- --title "Season Name" --palette "Gold, Ice" --lighting "2:1" --motion "Lateral"
```

**Options:**
- `--title` or `--name`: Capsule title (default: "New Season Capsule")
- `--palette`: Color palette description
- `--lighting`: Lighting ratio (default: "2:1")
- `--motion`: Motion language (default: "Lateral")

**Example:**
```bash
npm run capsule:seed -- --title "Noir Neon" --palette "Gold, Ice" --lighting "2:1" --motion "Lateral"
```

**Creates:**
- Capsule page with properties: Palette, Lighting, Motion Language, Status=Active
- Guidance callout with season parameters
- Default creative direction bullets

---

### 5. `qa:share` - Check Integration Access

Verify your Notion integration has access to all configured resources.

**Usage:**
```bash
npm run qa:share
```

**Checks:**
- Hub page access
- Overview page access
- Metrics page access
- Film Study page access
- Playbook DB access
- Content Pieces DB access
- Season Capsules DB access

**Output:**
```
— QA: Notion access —
✅ Hub page: ok
✅ Content Pieces DB: ok
❌ Metrics page: object_not_found (check sharing)
```

**Troubleshooting:**
- `object_not_found`: Page/DB not shared with integration
- `validation_error`: Check ID format in .env
- Fix: In Notion, click "Share" → invite integration with "Full access"

---

## DRY_RUN Mode

Test any command safely without making changes:

```bash
DRY_RUN=1 npm run piece:new -- --title "Test"
DRY_RUN=1 npm run pieces:batch -- --days 7
DRY_RUN=1 npm run baseline:seed
```

Shows full API payloads without executing.

---

## Integration Examples

### Weekly Planning Workflow
```bash
# 1. Check access
npm run qa:share

# 2. Create season capsule
npm run capsule:seed -- --title "Q4 2025" --palette "Warm, Muted" --lighting "2:1"

# 3. Generate week of content
npm run pieces:batch -- --start 2025-10-20 --days 7 --cadence "Lateral,Push/Pull,Static+Inserts"

# 4. Seed baselines
npm run baseline:seed -- --hook 0.40 --hold 0.30 --completion 0.25 --ctr 0.08
```

### Daily Production
```bash
# Create single piece with all metadata
npm run piece:new -- --title "Friday Feature" --date 2025-10-18 --sponsor "BrandName"
```

### Baseline Management
```bash
# Fill empties with defaults
npm run baseline:seed

# Or custom targets
npm run baseline:seed -- --hook 0.45 --hold 0.35 --completion 0.28 --ctr 0.10
```

---

## Safety Features

1. **Add-only operations**: Commands never delete or overwrite existing content
2. **Property detection**: Only sets properties that exist in your database schema
3. **Null handling**: Gracefully skips properties that don't exist
4. **DRY_RUN support**: All commands respect `DRY_RUN=1` flag
5. **Idempotent**: Safe to re-run (e.g., baseline:seed only fills empties)

---

## Technical Notes

### Property Mapping

The `propIf()` helper automatically handles property types:
- `select`: Single choice
- `multi_select`: Multiple choices (comma-separated)
- `date`: ISO date strings (YYYY-MM-DD)
- `checkbox`: Boolean values
- `number`: Numeric values
- `relation`: Page ID references
- `title`/`rich_text`: Text content

### Motion Language Cadence

Default cadence: `["Lateral", "Push/Pull", "Static+Inserts", "Hybrid"]`

Customize with your own rotation:
```bash
npm run pieces:batch -- --cadence "Dolly,Crane,Handheld,Static"
```

### Season Capsule Relations

If your Content Pieces have a "Season Capsule" relation property:
```bash
npm run piece:new -- --title "Test" --capsule <capsule-page-id>
```

---

## Validation

All commands are validated with:
```bash
npm run validate
```

Current: **81/81 checks passing** ✅

---

## Future Enhancements

Potential additions for v0.4.0:
- `pieces:archive` - Bulk archive old pieces
- `metrics:sync` - Pull metrics from analytics API
- `template:clone` - Clone existing piece as template
- `dod:check` - Validate DoD completion before publish

---

*For implementation details, see `index.js` lines 613-1044 (automation section)*
