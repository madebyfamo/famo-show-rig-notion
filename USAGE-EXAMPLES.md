# Usage Examples - Automation Commands

Quick-start examples for the five new automation commands in v0.3.0.

## 🚀 Quick Start

```bash
# 1. Verify integration access first
npm run qa:share

# 2. Create your first automated piece
npm run piece:new -- --title "Monday Mic Drop" --date 2025-10-20 --sponsor "None"

# 3. Generate a week of content
npm run pieces:batch -- --start 2025-10-20 --days 7

# 4. Seed baseline percentages
npm run baseline:seed
```

---

## 📅 Weekly Planning Workflow

**Goal:** Set up an entire week of content pieces in seconds

```bash
# 1. Create season capsule for the quarter
npm run capsule:seed -- \
  --title "Q4 2025 - Noir Neon" \
  --palette "Gold, Ice Blue, Deep Black" \
  --lighting "2:1" \
  --motion "Lateral"

# 2. Generate Monday-Friday pieces with motion cadence
npm run pieces:batch -- \
  --start 2025-10-20 \
  --days 5 \
  --cadence "Lateral,Push/Pull,Static+Inserts,Hybrid,Lateral" \
  --sponsor "None"

# 3. Fill baseline percentages for comparison
npm run baseline:seed -- \
  --hook 0.40 \
  --hold 0.30 \
  --completion 0.25 \
  --ctr 0.08

# Result: 5 fully-structured pieces ready for production 🎬
```

---

## 🎯 Single Piece - Full Control

**Goal:** Create one piece with all metadata and structure

```bash
npm run piece:new -- \
  --title "Friday Feature - Epic Drone Shot" \
  --date 2025-10-24 \
  --sponsor "DJI"

# Creates:
# ✅ Page title set
# ✅ Status = Draft
# ✅ Publish Date = 2025-10-24
# ✅ Sponsor = DJI
# ✅ Full two-column body with toggles, checklists, callouts
```

---

## 📊 Baseline Management

**Goal:** Standardize performance targets across all pieces

```bash
# Use defaults (40% hook, 30% hold, 25% completion, 8% CTR)
npm run baseline:seed

# Or customize targets
npm run baseline:seed -- \
  --hook 0.45 \
  --hold 0.35 \
  --completion 0.28 \
  --ctr 0.10

# Safety: only fills EMPTY fields, never overwrites existing data
```

---

## 🎨 Season Capsule Creation

**Goal:** Define visual guidelines for an entire season

```bash
npm run capsule:seed -- \
  --title "Winter 2025 - Frost & Fire" \
  --palette "Ice Blue, Warm Orange, Deep Charcoal" \
  --lighting "3:1 dramatic" \
  --motion "Push/Pull with macro inserts"

# Creates capsule with:
# ✅ Palette, Lighting, Motion Language properties
# ✅ Status = Active
# ✅ Guidance callout with season parameters
# ✅ Creative direction bullets
```

---

## 🔍 Testing & Dry Run

**Goal:** Test commands safely before execution

```bash
# Test piece creation
DRY_RUN=1 npm run piece:new -- --title "Test Piece"

# Test batch generation (shows all payloads)
DRY_RUN=1 npm run pieces:batch -- --days 3

# Test baseline seeding
DRY_RUN=1 npm run baseline:seed

# Result: full API payloads logged, zero writes to Notion
```

---

## ⚙️ Advanced Workflows

### Monthly Content Planning

```bash
# Generate entire month with custom cadence
npm run pieces:batch -- \
  --start 2025-11-01 \
  --days 30 \
  --cadence "Lateral,Dolly,Crane,Static+Inserts" \
  --sponsor "None"
```

### Multi-Sponsor Campaign

```bash
# Week 1: BrandA
npm run pieces:batch -- \
  --start 2025-11-01 \
  --days 7 \
  --sponsor "BrandA"

# Week 2: BrandB
npm run pieces:batch -- \
  --start 2025-11-08 \
  --days 7 \
  --sponsor "BrandB"
```

### Custom Motion Cadence

```bash
# Cinematic rotation
npm run pieces:batch -- \
  --cadence "Dolly,Crane,Handheld,Gimbal,Static" \
  --days 10
```

---

## 🛡️ Safety Checks

```bash
# Before running automation, verify integration access
npm run qa:share

# Expected output:
# — QA: Notion access —
# ✅ Hub page: ok
# ✅ Content Pieces DB: ok
# ✅ Season Capsules DB: ok
```

---

## 📝 Validation

```bash
# Run after any code changes
npm run validate

# Should show: ✅ Passed: 81, ⚠️ Warnings: 0, ❌ Errors: 0
```

---

## 🔄 Combining Commands

### Complete Setup Pipeline

```bash
#!/bin/bash
# setup-season.sh - Complete season initialization

# 1. Verify access
npm run qa:share

# 2. Create season capsule
npm run capsule:seed -- \
  --title "Q4 2025" \
  --palette "Warm Autumn" \
  --lighting "2:1"

# 3. Generate content pipeline
npm run pieces:batch -- \
  --start 2025-10-01 \
  --days 90 \
  --cadence "Lateral,Push/Pull,Static+Inserts,Hybrid"

# 4. Seed baselines
npm run baseline:seed

echo "🎉 Season setup complete!"
```

---

## 🎓 Best Practices

1. **Always run `qa:share` first** - Verify integration access
2. **Use DRY_RUN for testing** - See payloads before execution
3. **Set baselines early** - Easier to compare performance
4. **Use consistent cadence** - Helps audience recognize patterns
5. **Name capsules clearly** - Include season/quarter in title
6. **Validate after changes** - Run `npm run validate`

---

## 📚 Related Documentation

- Full command reference: `AUTOMATION-COMMANDS.md`
- Production hardening: `PRODUCTION-HARDENING.md`
- All commands: `COMMANDS.md`
- AI integration: `AI-CONTEXT.md`

---

## 💡 Pro Tips

### Rapid Prototyping
```bash
# Test entire workflow without writing to Notion
DRY_RUN=1 npm run pieces:batch -- --days 30
DRY_RUN=1 npm run baseline:seed
```

### Batch Operations
```bash
# Generate multiple weeks in parallel (different terminals)
npm run pieces:batch -- --start 2025-11-01 --days 7 &
npm run pieces:batch -- --start 2025-11-08 --days 7 &
npm run pieces:batch -- --start 2025-11-15 --days 7 &
wait
```

### Baseline Tuning
```bash
# Start conservative
npm run baseline:seed -- --hook 0.35 --hold 0.25

# Adjust after analyzing performance
npm run baseline:seed -- --hook 0.42 --hold 0.32
```

---

*Need help? Run `npm run help` to see all available commands.*
