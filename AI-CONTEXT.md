# AI Context & Implementation Guide

## Project Overview

**FAMO Show Rig — Notion** is a deterministic automation toolkit for managing The FAMO Show Hub in Notion. It uses the Notion API to wire up pages, databases, and content structure without relying on flaky AI agents.

## Core Architecture

### Main Components
- `index.js` - Main automation script with all commands
- `open-hub.js` - Browser launcher utility
- `.env` - Configuration (IDs, tokens, URLs)

### Command Categories
1. **Setup Commands** (one-time): quicklinks, toc, reparent, props
2. **Utility Commands** (ongoing): audit, stats, clean, open, help

## Key Design Principles

1. **Deterministic & Add-Only**: Never delete existing content, only append
2. **Idempotent**: Safe to run commands multiple times
3. **Fail-Safe**: Warnings instead of errors when possible
4. **Human-Readable Output**: Emojis + clear status messages

## Important Constraints

### Notion API Limitations
- ❌ Cannot create inline database views (must be done manually)
- ❌ Cannot create formulas programmatically (add manually after)
- ❌ Cannot modify synced blocks
- ✅ Can create properties, pages, databases
- ✅ Can query and update existing items

### Environment Variables Required
```
NOTION_TOKEN          # Integration token
HUB_PAGE_ID          # Main hub page
OVERVIEW_PAGE_ID     # Overview page
METRICS_PAGE_ID      # Metrics dashboard
FILM_STUDY_PAGE_ID   # Film study page
PLAYBOOK_DB_ID       # Playbook database
CONTENT_DB_ID        # Content pieces database
CAPSULES_DB_ID       # Season capsules database
```

## Common Implementation Patterns

### Adding a New Command

```javascript
// 1. Create the async function
async function myNewCommand() {
  const hubId = assertEnv('HUB_PAGE_ID');
  console.log('🚀 Starting my command...');
  
  // Your logic here
  
  console.log('✅ Command complete!');
}

// 2. Add to run() switch
if (cmd === 'mycommand') return myNewCommand();

// 3. Add to package.json scripts
"mycommand": "node index.js mycommand"

// 4. Add to help text
console.log('  mycommand   Description of what it does');
```

### Safe Database Updates

```javascript
// Always use try-catch for database operations
try {
  await notion.databases.update({
    database_id: dbId,
    properties: {
      "New Property": { checkbox: {} }
    }
  });
  console.log('✅ Property added');
} catch (e) {
  console.warn('⚠️ Could not add property:', e.message);
  // Don't throw - let script continue
}
```

### Fetching with Error Handling

```javascript
// Use the helper functions
const info = await getPageInfo(pageId);
if (!info) {
  console.warn('⚠️ Page not found, skipping...');
  return;
}
// info has: { id, title, url, archived }
```

## Testing Checklist

When implementing new features:
- [ ] Test with missing .env variables
- [ ] Test with invalid page/database IDs
- [ ] Test when items are archived
- [ ] Ensure idempotent (safe to run twice)
- [ ] Add helpful console output with emojis
- [ ] Update help text
- [ ] Add to README/COMMANDS.md

## AI Implementation Guidelines

### When Adding Features
1. **Check existing patterns** - Look at similar commands first
2. **Reuse helpers** - Use `getPageInfo()`, `getDatabaseInfo()`, `assertEnv()`
3. **Fail gracefully** - Warn, don't crash
4. **Be verbose** - Users appreciate detailed output
5. **Document constraints** - Note any manual steps needed

### When Debugging
1. **Check .env first** - Most issues are configuration
2. **Use `npm run audit`** - Verify workspace health
3. **Enable API errors** - The `if (e.body)` pattern shows Notion's error details
4. **Test incrementally** - One command at a time

### When Refactoring
- Don't break existing .env variables (backward compatible)
- Keep command names stable (users may have scripts)
- Add new features, don't remove old ones
- Document breaking changes clearly

## Common Issues & Solutions

### "Missing X in .env"
- Check .env.template for required format
- Ensure no extra spaces in IDs
- Use the trim() pattern everywhere

### "Could not fetch page/database"
- Verify the integration has access
- Check if item is archived
- Confirm ID format (with or without dashes both work)

### "Property already exists"
- This is OK! Database updates are additive
- Properties won't be duplicated
- Safe to run props command multiple times

## Future Enhancement Ideas

- [ ] Add MCP Memory integration for knowledge graph
- [ ] GitHub Actions for scheduled audits
- [ ] Automated backup/restore of .env
- [ ] Content piece templates
- [ ] Bulk operations on database items
- [ ] Export workspace structure to JSON
- [ ] Import/sync from external sources
- [ ] Custom formula generators (when API supports)
- [ ] Automated QC checklist workflows
- [ ] Metrics visualization dashboard
- [ ] Integration with other tools (Slack, Discord)

## Quick Reference for AI

```javascript
// Get Notion client
const notion = new Client({ auth: process.env.NOTION_TOKEN });

// Fetch page metadata
const page = await notion.pages.retrieve({ page_id: id });

// Fetch database metadata
const db = await notion.databases.retrieve({ database_id: id });

// Query database pages
const response = await notion.databases.query({ database_id: id });

// Add blocks to page
await notion.blocks.children.append({
  block_id: pageId,
  children: [/* block objects */]
});

// Update database properties
await notion.databases.update({
  database_id: id,
  properties: {/* property definitions */}
});

// Update page properties
await notion.pages.update({
  page_id: id,
  properties: {/* property values */}
});
```

## Error Codes to Watch For

- `object_not_found` - ID is wrong or integration lacks access
- `validation_error` - Property format is incorrect
- `conflict_error` - Resource is locked or archived
- `rate_limited` - Too many requests (rare with this codebase)

---

**For AI Assistants**: This file contains everything you need to confidently modify and extend this codebase. Always maintain the deterministic, fail-safe philosophy.
