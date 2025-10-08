# GitHub Copilot & AI Assistant Instructions

## Project Context

This is **FAMO Show Rig — Notion**, a production automation toolkit for managing The FAMO Show Hub in Notion. All code must be:

1. ✅ **Deterministic** - Same input = same output
2. ✅ **Add-only** - Never delete existing content
3. ✅ **Idempotent** - Safe to run multiple times
4. ✅ **Fail-safe** - Warn instead of crash when possible

## Quick Start for AI

```bash
# Key files to understand
AI-CONTEXT.md      # Architecture & patterns
AI-PROMPTS.md      # Common task templates
types.d.ts         # Type definitions
workspace-schema.json  # Data structure

# Main entry point
index.js           # All commands live here
```

## When Writing Code

### Always Do
- ✅ Use `try-catch` for all Notion API calls
- ✅ Use optional chaining (`?.`) for property access
- ✅ Include emojis in console output (🚀 ✅ ⚠️ ❌)
- ✅ Add JSDoc comments for functions
- ✅ Test with missing/invalid .env values
- ✅ Follow existing patterns (see similar functions)

### Never Do
- ❌ Delete existing properties or pages
- ❌ Throw errors - use warnings instead
- ❌ Hard-code IDs - use process.env
- ❌ Skip error handling
- ❌ Assume data exists - validate first

## Common Patterns

### Safe Property Access
```javascript
const title = page.properties?.Name?.title?.[0]?.plain_text || 'Untitled';
```

### Environment Variables
```javascript
const id = assertEnv('VARIABLE_NAME'); // Throws if missing
const id = process.env.VARIABLE_NAME?.trim(); // Returns undefined if missing
```

### Error Handling
```javascript
try {
  await notion.pages.update({...});
  console.log('✅ Success');
} catch (e) {
  console.warn('⚠️ Warning:', e.message);
  // Continue - don't throw
}
```

## File Organization

```
index.js           # All commands (keep everything here)
open-hub.js        # Browser opener utility
types.d.ts         # TypeScript definitions
workspace-schema.json  # Schema documentation
AI-*.md            # Documentation for AI
COMMANDS.md        # User quick reference
.env               # Configuration (not in git)
.env.template      # Configuration template
```

## Adding New Features

1. **Check AI-PROMPTS.md** for templates
2. **Add function** to index.js with JSDoc
3. **Add to run()** switch statement
4. **Update package.json** scripts
5. **Update help text** in run()
6. **Document** in README.md
7. **Test** with various scenarios

## Notion API Gotchas

- ❌ Cannot create formulas via API (user must add manually)
- ❌ Cannot create inline database views (manual only)
- ✅ Page IDs work with or without dashes
- ✅ Properties are additive (won't duplicate)
- ✅ Can query max 100 items per call (use pagination)

## Code Style

- Use async/await (not promises)
- Use ES modules (import/export)
- Console output: emoji + space + message
- Function names: descriptive verbs (e.g., `addQuickLinks`)
- Constants: UPPER_CASE for env vars

## Testing Commands

```bash
npm run audit    # Check configuration
npm run stats    # Test database queries
npm run help     # Verify command list
npm run open     # Test browser integration
```

## Debugging Tips

1. Run `npm run audit` first (shows config status)
2. Check if .env has all required variables
3. Verify Notion integration has page access
4. Check if items are archived
5. Look at `e.body` for Notion API error details

## AI-Specific Guidance

When a user asks you to:

### "Add a new property"
→ Update `addContentPieceProps()` function
→ Test with `npm run props`
→ Note if it requires manual formula

### "Create a new command"
→ Use AI-PROMPTS.md template
→ Follow existing command patterns
→ Add to all necessary places (function, run(), package.json, help)

### "Query the database"
→ Use `notion.databases.query()`
→ Handle pagination if needed
→ Extract properties safely with `?.`

### "Debug an issue"
→ Check .env configuration first
→ Run audit command
→ Look for archived items
→ Verify integration access

### "Refactor code"
→ Don't break .env compatibility
→ Keep command names stable
→ Document any changes
→ Test all commands still work

## Example: Adding a New Command

```javascript
/**
 * 📝 Utility Command: Export workspace structure
 * Creates a JSON file with complete workspace hierarchy
 * @async
 */
async function exportStructure() {
  const hubId = assertEnv('HUB_PAGE_ID');
  console.log('📝 Exporting workspace structure...\n');
  
  const hub = await getPageInfo(hubId);
  const structure = {
    hub,
    pages: {},
    databases: {}
  };
  
  // ... build structure ...
  
  console.log('✅ Export complete!');
}

// In run() function:
if (cmd === 'export') return exportStructure();

// In help text:
console.log('  export      Export workspace structure to JSON');
```

## Resources

- [Notion API Docs](https://developers.notion.com)
- [Project README](README.md)
- [AI Context](AI-CONTEXT.md)
- [AI Prompts](AI-PROMPTS.md)

---

**Remember**: This toolkit is for production use. Quality > speed. Test thoroughly. Document clearly. Fail gracefully.
