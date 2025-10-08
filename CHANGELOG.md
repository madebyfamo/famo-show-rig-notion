# Changelog

All notable changes to FAMO Show Rig — Notion will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2025-10-07

### Added
- **DRY_RUN mode** - Simulate commands without writing to Notion
  - New `notionWrite()` wrapper function for all API writes
  - Scripts: `dry:qa`, `dry:intro`, `dry:seed`
  - Logs payloads in JSON format for inspection
- **Production hardening documentation**
  - `PRODUCTION-HARDENING.md` with QA checklist
  - Post-merge validation procedures
  - Product polish roadmap for future features
- **Enhanced logging standards**
  - Consistent emoji prefixes (✅ ⚠️ ❌ 🔍)
  - Request ID logging on errors
  - DRY_RUN mode indicators

### Changed
- **Hub intro improvements** (ChatGPT refinements)
  - Better production copy: "Central command for The FAMO Show"
  - Changed callout emoji from 🔄 to 🧭
  - Updated flow text: includes "Friday Film Room" and "Canonize or Retire"
  - Auto-inserts TOC block (no need for separate `npm run toc`)
  - Improved Adjustables description
- **Seed template optimization** (71% faster)
  - Reduced API calls from 7 to 2 using nested `column_list` structure
  - Updated shot checklist: technical production shots
  - Better sponsor slot naming: `[SPONSOR HERO] 3–5s • [SPONSOR LOWER-THIRD]`
  - Improved callout emojis and formatting
  - Cleaner publish log format
- **QA report enhancements**
  - Added checks for "Below Baseline?" and "DoD Complete" properties
  - Simplified console output
  - Better missing property reporting
- **Version bumped** from 0.1.0 → 0.2.0

### Documentation
- `CHATGPT-IMPROVEMENTS.md` - Complete changelog of ChatGPT refinements
- Updated `WHATS-NEW.md` with latest improvements
- Updated `README.md` validation count (59 checks)
- Added API efficiency analysis and best practices

### Technical
- Notion SDK best practices applied:
  - Nested block children for efficiency
  - Proper emoji type declarations
  - Empty paragraph placeholders in toggles
- Context7 documentation referenced for implementation
- All 59 validation checks passing

## [0.1.0] - 2025-10-07

### Added
- Initial AI specification integration
- Three new setup commands:
  - `hub:intro` - Add Hub intro + section headings
  - `seed:piece` - Create template Content Piece with 2-column layout
  - `qa` - QA report for Hub structure and Content Pieces schema
- `docs:open` command to access AI specification
- Comprehensive AI documentation suite:
  - `docs/AI_SPEC.md` - Authoritative implementation spec
  - `AI-CONTEXT.md` - Architecture & patterns
  - `AI-PROMPTS.md` - Task templates
  - `AI-ENHANCEMENTS.md` - AI features documentation
  - `types.d.ts` - TypeScript definitions
- Validation system with 49 automated checks (later expanded to 59)
- VSCode workspace integration with tasks
- Enhanced error handling and logging

### Changed
- Updated all existing commands with JSDoc comments
- Improved helper functions: `getPageInfo()`, `getDatabaseInfo()`
- Better console output with emojis and formatting

### Fixed
- Workspace configuration duplicate folder entries
- Removed temporary files and cleanup

## [0.0.1] - Initial Release

### Added
- Core automation commands:
  - `quicklinks` - Add Quick Links section
  - `toc` - Add Table of Contents
  - `reparent` - Organize pages under Hub
  - `props` - Add Content Pieces properties
  - `audit` - Workspace health check
  - `stats` - Content statistics
  - `clean` - Find archived items
- Basic documentation and setup guides
- Environment variable configuration
- Deterministic, add-only operations

---

## Future Roadmap

See `PRODUCTION-HARDENING.md` for detailed plans:

- **views:lab** - Add Lab Backlog / Workshop Staging views
- **metrics:baseline** - Set default baseline values safely
- **capsule:seed** - Create Season Capsule skeleton
- Enhanced logging with request IDs
- Husky pre-commit hooks for secrets hygiene

---

**Legend:**
- `Added` for new features
- `Changed` for changes in existing functionality
- `Deprecated` for soon-to-be removed features
- `Removed` for now removed features
- `Fixed` for any bug fixes
- `Security` for vulnerability fixes

[0.2.0]: https://github.com/madebyfamo/famo-show-rig-notion/releases/tag/v0.2.0
[0.1.0]: https://github.com/madebyfamo/famo-show-rig-notion/releases/tag/v0.1.0
