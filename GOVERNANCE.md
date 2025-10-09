# Governance System — Agent-Safe Notion Pipeline

**Version**: 1.0.0  
**Last Updated**: October 8, 2025

## 🎯 Overview

A bulletproof, agent-safe system for managing Notion Hub structure with:
- **Manifest-driven truth** (hub.manifest.json)
- **Clone→Archive only** (zero destructive operations)
- **Snapshot + Checkpoint** (full rewind capability)
- **Rate-limit protection** (exponential backoff, jitter)
- **Context7-compliant** (Notion SDK best practices)

## 🏗️ Architecture

```
scripts/
├── notion-helpers.mjs          # Shared utilities (rate-limited, error-handled)
├── qa_manifest.mjs             # Verify Hub vs manifest
├── normalize_adjustables.mjs   # Build/repair Adjustables section
├── normalize_governance.mjs    # Enforce Governance order/links
├── snapshot.mjs                # Full Hub JSON export
├── checkpoint.mjs              # Git commit + tag
└── agent_apply_safe.mjs        # One-command pipeline

hub.manifest.json                # Source of truth for structure
snapshots/                       # Hub state history (git-ignored)
```

## 📦 Key Files

### `hub.manifest.json`
The **single source of truth** for Hub structure. Update names here, not in code.

```json
{
  "canon": {
    "h2": "📚 Canon & Documentation (the Books)",
    "quickLinksH3": "Quick Links — Canon",
    "links": ["Overview", "Playbook", "Content", "Capsules", "Metrics", "Film Study"]
  },
  "adjustables": {
    "h2": "🎛 Adjustables Library (master list)",
    "views": ["Accent Colors", "Motion Language", ...]
  },
  "governance": {
    "order": ["Metrics", "Film Study", "Content", ...]
  }
}
```

### `scripts/notion-helpers.mjs`
Production-ready utilities with:
- **Rate limiting**: 350ms minimum between API calls (prevents 429s)
- **Exponential backoff**: Auto-retry on rate limits (max 5 attempts)
- **Error handling**: Typed errors with `isNotionClientError`
- **Archived filtering**: Never counts archived blocks as duplicates

### `scripts/qa_manifest.mjs`
Validates Hub structure against manifest:
```bash
npm run qa:manifest
```

**Checks**:
- ✅ Exactly 1 Canon H2
- ✅ Exactly 1 TOC H2
- ✅ Exactly 1 Adjustables H2
- ✅ Exactly 1 Governance H2
- ✅ Exactly 1 Quick Links H3 (deep scan in Canon)

### `scripts/normalize_adjustables.mjs`
Ensures Adjustables section exists with all view placeholders:
```bash
npm run adj:plan       # Dry-run (shows what will change)
npm run adj:normalize  # Apply changes
```

**Actions**:
- Creates Adjustables H2 if missing
- Creates "Linked views" toggle if missing
- Creates H3 placeholders for each view name (API can't set filters, so we use labels)

### `scripts/normalize_governance.mjs`
Validates Governance section has all expected links:
```bash
npm run gov:plan       # Check for missing links
npm run gov:normalize  # Validate (won't auto-create to avoid wrong targets)
```

**Safety**: Won't auto-create links (needs human to pick correct pages).

### `scripts/snapshot.mjs`
Creates full JSON snapshot of Hub structure:
```bash
npm run snapshot
```

**Output**: `snapshots/hub-snapshot-YYYY-MM-DD-HHmmss.json`
- Recursive tree of all blocks
- Block counts by type
- Depth tracking
- Archived status

### `scripts/checkpoint.mjs`
Git commit + annotated tag:
```bash
npm run checkpoint
```

**Creates**:
- Commit with timestamp
- Tag: `checkpoint-YYYY-MM-DD-{timestamp}`
- Links to latest snapshot

## 🤖 Agent Pipeline

**One command** to snapshot → QA → plan → apply → verify → checkpoint:

```bash
npm run agent:safe
```

**Flow**:
1. ✅ Snapshot Hub (rewind point)
2. ✅ Run baseline QA
3. ✅ Plan normalizations (dry-run)
4. ✅ Apply normalizations
5. ✅ Verify QA passes
6. ✅ Create checkpoint (git)

**Safety Features**:
- Stops on critical errors
- Shows plan before applying
- Never deletes (clone→archive only)
- Full rollback via snapshots

## 📋 Quick Commands

### QA Checks
```bash
npm run qa:manifest      # Verify Hub structure vs manifest
npm run qa:all           # Run all QA checks
```

### Normalization
```bash
npm run adj:plan         # Plan Adjustables changes
npm run adj:normalize    # Apply Adjustables changes
npm run gov:plan         # Check Governance completeness
```

### Snapshots & Checkpoints
```bash
npm run snapshot         # Create Hub JSON export
npm run checkpoint       # Git commit + tag
```

### Agent Commands
```bash
npm run agent:safe       # Full pipeline
npm run agent:safe --verbose  # Show all command output
```

## 🛡️ Safety Guardrails

### 1. Clone→Archive Only
**Never deletes blocks**. All removed blocks are cloned to "Archive — Duplicates (auto)" toggle first.

### 2. Manifest Truth
No more AI guessing. If it's not in `hub.manifest.json`, it's not canonical.

### 3. Plan → Apply
Agents must show plan output before making changes. Dry-run is default; use `--apply` flag to execute.

### 4. QA Gates
Changes are rejected if anchors drift. QA checks must pass before checkpoint.

### 5. Rate Limits
- 350ms minimum between API calls
- Exponential backoff on 429s (500ms → 1s → 2s → 4s → 8s)
- Random jitter (50-125ms) to prevent thundering herd

### 6. Error Handling
- Typed errors with `isNotionClientError`
- Specific handling for `ObjectNotFound`, `RateLimited`, `ValidationError`
- Graceful degradation (e.g., skip checkpoint if not in git repo)

## 🔧 Configuration

### Environment Variables
```bash
# .env
NOTION_TOKEN=ntn_...          # Integration token
HUB_PAGE_ID=d21006946383...   # Hub page UUID
```

### Manifest Customization
Edit `hub.manifest.json` to match your Hub:
1. Update heading names (exact match required)
2. Update Quick Links order
3. Update Adjustables view names
4. Update Governance link order

### Adding New Checks
Create new scripts in `scripts/` following the pattern:
```javascript
import { HUB, listChildren, skinny } from './notion-helpers.mjs';

// Your logic here
console.log('✅ Check passed');
// or
console.error('❌ Check failed');
process.exit(2);
```

## 📊 Context7 Compliance

All Notion SDK interactions follow [Context7 best practices](/makenotion/notion-sdk-js):

1. **Pagination**: Use `start_cursor` loops with `page_size: 100`
2. **Rate Limiting**: 3 requests/sec max (we use 2.86/sec = 350ms)
3. **Error Handling**: Use `isNotionClientError` type guard
4. **Type Safety**: Filter with `isFullBlock`, `isFullPage`, etc.
5. **Archived Blocks**: Always filter `!b.archived` to prevent counting duplicates

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.template .env
# Edit .env with your NOTION_TOKEN and HUB_PAGE_ID
```

### 3. Update Manifest
```bash
# Edit hub.manifest.json to match your Hub structure
```

### 4. Run QA
```bash
npm run qa:manifest
```

### 5. Run Agent Pipeline
```bash
npm run agent:safe
```

## 🐛 Troubleshooting

### "Manifest QA failed: TOC H2 expected 1, found 0"
**Solution**: Update `hub.manifest.json` with the exact heading text from your Hub.

### "Rate limited, waiting 1000ms"
**Expected behavior**: System is auto-handling rate limits. Will retry up to 5 times.

### "Object not found"
**Check**: Ensure `HUB_PAGE_ID` is correct and integration has access to the page.

### "Checkpoint skipped (not critical)"
**OK**: Not in a git repo. Checkpoint is optional for local dev.

## 📝 Development

### Adding New Normalizers
1. Create `scripts/normalize_xxx.mjs`
2. Follow pattern from `normalize_adjustables.mjs`
3. Add plan/apply modes
4. Add npm scripts to `package.json`
5. Wire into `agent_apply_safe.mjs`

### Testing
```bash
# Always plan first
npm run adj:plan

# Then apply
npm run adj:normalize

# Verify
npm run qa:manifest
```

### Debugging
```bash
# Verbose output
npm run agent:safe --verbose

# Individual steps
npm run snapshot
npm run qa:manifest
npm run adj:plan
```

## 📚 Resources

- [Notion SDK Documentation](https://github.com/makenotion/notion-sdk-js)
- [Context7 Trust Score](https://context7.com/makenotion/notion-sdk-js) (9.4/10)
- [Notion API Reference](https://developers.notion.com/reference)

## 📄 License

MIT © 2025 FAMO Show Labs

---

**Questions?** Check `hub.manifest.json` for structure or run `npm run qa:manifest` for validation.
