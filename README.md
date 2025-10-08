# FAMO Show Rig — Notion

Deterministic, **add-only** scripts to wire the **FAMO Show Hub 🎬** without flaky agents.

## Quick start
```bash
cp .env.template .env
npm i

# Setup commands (run once)
npm run hub:intro      # Add Hub intro + section headings
npm run quicklinks     # Add quick links
npm run toc            # Add table of contents
npm run reparent       # Organize pages
npm run props          # Add database properties
npm run seed:piece     # Create template Content Piece

# Utility commands (run anytime)
npm run qa        # QA report (Hub + Content Pieces)
npm run audit     # Check workspace health
npm run stats     # Get Content Pieces statistics
npm run clean     # Check for archived items
```

## Commands

### Setup Commands (One-time)
- `hub:intro` - Add Hub intro + section headings
- `quicklinks` - Add Quick Links section to Hub
- `toc` - Add Table of Contents
- `reparent` - Move pages/databases under Hub
- `props` - Add Content Pieces properties
- `seed:piece` - Create template Content Piece
- `run:all` - Run all setup commands

### Utility Commands (Anytime)
- `qa` - QA report (Hub structure + Content Pieces schema)
- `audit` - Audit workspace configuration and URLs
- `stats` - Get Content Pieces statistics (DoD completion, etc.)
- `clean` - Check for archived items that need cleanup
- `help` - Show all available commands

### Documentation
- `docs:open` - Open AI implementation spec

## Notes
> Notion API cannot create inline linked database views yet; create those manually (or via a Synced source block).

> Formulas like "DoD Complete" and "Below Baseline?" must be set manually in Notion after running `props`.

## Workflow Tips

1. Run `npm run audit` regularly to check workspace health
2. Use `npm run stats` to track Content Pieces progress
3. The VSCode Notion extension is installed - browse pages directly in VS Code!
4. Use `Cmd+Shift+P` → "Notion: Open Page" to browse your workspace

## AI-Enhanced Development

This project is **optimized for AI implementation**! 🤖

### For AI Assistants

**Start here**: `docs/AI_SPEC.md` - The authoritative implementation specification

Then reference:

- `AI-CONTEXT.md` - Architecture & patterns
- `AI-PROMPTS.md` - Task templates  
- `.github/COPILOT_INSTRUCTIONS.md` - Quick reference

**After making changes**: Run `npm run validate` to verify code quality

**Current validation status**: ✅ 59/59 checks passing

See `AI-ENHANCEMENTS.md` for complete AI features documentation.


