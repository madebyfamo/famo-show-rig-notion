# Development Prompts for AI Assistants

This file contains pre-written prompts to help AI assistants quickly implement common tasks.

## Adding a New Database Property

```
Add a new property called "[PROPERTY_NAME]" to the Content Pieces database.
Property type: [checkbox|number|select|text|date]
[If select: Options: option1, option2, option3]
[If number: Format: percent|dollar|number]

Update the addContentPieceProps() function in index.js.
Test by running: npm run props
```

## Creating a New Utility Command

```
Create a new utility command called "[COMMAND_NAME]" that does:
[Description of what it should do]

Requirements:
1. Add async function to index.js
2. Add to run() switch statement
3. Add to package.json scripts
4. Add to help text
5. Include error handling
6. Use emoji in console output
7. Follow existing patterns

Test by running: npm run [COMMAND_NAME]
```

## Querying Database Content

```
Write a function to query the [DATABASE_NAME] database and:
[What data to extract/analyze]

Use the pattern:
- Get database ID from process.env.[DB_ID_VAR]
- Use notion.databases.query()
- Handle pagination if needed (page_size: 100)
- Extract properties safely with optional chaining
- Return structured data
```

## Adding New Quick Links

```
Add a new quick link to the Hub for:
Title: [TITLE]
Type: [page|database|bookmark]
[If page/database: ENV_VAR for ID]
[If bookmark: URL]

Update the cards array in addQuickLinks() function.
```

## Enhancing Audit Command

```
Add a new check to the audit command that:
[What to check/validate]

Update the auditWorkspace() function to:
1. Fetch the necessary data
2. Display status with emoji (✅/⚠️/❌)
3. Show relevant URLs or details
4. Handle errors gracefully
```

## Creating a Report

```
Create a function that generates a report about:
[What data to report on]

Requirements:
- Query relevant databases
- Calculate statistics
- Format output with tables/emojis
- Save to file OR display in console
- Include summary at the end

Example output format:
[Show expected output format]
```

## Bulk Operations

```
Create a bulk operation to:
[What to do to multiple items]

Requirements:
1. Query to find target items
2. Filter based on criteria: [criteria]
3. Update each item
4. Show progress (processed X of Y)
5. Handle errors per-item (don't stop on failure)
6. Summary of successes/failures
```

## Integration with External API

```
Add integration with [SERVICE_NAME] to:
[What the integration should do]

Requirements:
1. Add new .env variables for API keys
2. Add to .env.template
3. Create helper function for API calls
4. Add error handling for API failures
5. Cache responses if appropriate
6. Add new command to trigger sync
7. Document in README
```

## Formula Builders

```
Create a helper function that generates the Notion formula for:
[What the formula should calculate]

Since formulas can't be set via API, the function should:
1. Generate the formula string
2. Display it in console with copy instructions
3. Show which property it should be added to
4. Include in documentation
```

## Validation Functions

```
Add validation for [WHAT_TO_VALIDATE] that checks:
- [Check 1]
- [Check 2]
- [Check 3]

Return:
- List of issues found
- Severity (error/warning)
- Suggestions for fixing

Use in audit command or as standalone function.
```

## Examples of Common Patterns

### Safe Property Access
```javascript
const title = page.properties?.Name?.title?.[0]?.plain_text || 'Untitled';
const status = page.properties?.Status?.select?.name;
const isChecked = page.properties?.['DoD Complete']?.checkbox || false;
```

### Iterating Database Pages
```javascript
const response = await notion.databases.query({ database_id: dbId });
for (const page of response.results) {
  if (page.archived) continue;
  // Process page
}
```

### Batch Updates with Error Handling
```javascript
for (const item of items) {
  try {
    await notion.pages.update({ page_id: item.id, properties: {...} });
    console.log(`✅ Updated ${item.title}`);
  } catch (e) {
    console.warn(`⚠️ Failed to update ${item.title}: ${e.message}`);
  }
}
```

### Creating Rich Text Content
```javascript
const richText = [
  { type: 'text', text: { content: 'Normal text ' } },
  { type: 'text', text: { content: 'bold text' }, annotations: { bold: true } },
  { type: 'text', text: { content: ' and ' } },
  { type: 'text', text: { content: 'https://example.com', link: { url: 'https://example.com' } } }
];
```

---

## AI Implementation Checklist

When implementing any feature, ensure:
- [ ] Follows existing code patterns
- [ ] Has proper error handling (try-catch, optional chaining)
- [ ] Uses helper functions (getPageInfo, assertEnv, etc.)
- [ ] Console output uses emojis and is human-readable
- [ ] Updates help text if adding commands
- [ ] Updates README/documentation
- [ ] Tested with various scenarios (missing data, errors, etc.)
- [ ] Idempotent (safe to run multiple times)
- [ ] Backward compatible with existing .env
- [ ] Comments explain non-obvious logic

---

**For AI: Copy relevant sections above as starting points for implementations.**
