/**
 * FAMO Show Rig — Notion
 * Deterministic automation toolkit for The FAMO Show Hub
 * 
 * @fileoverview Main automation script with setup and utility commands
 * @version 0.2.0
 * @author FAMO Show Labs
 * 
 * Commands:
 * - Setup: quicklinks, toc, reparent, props, hub:intro, seed:piece, run-all
 * - Utility: qa, audit, stats, clean, open, help
 * 
 * @see AI-CONTEXT.md for implementation guidelines
 * @see AI-PROMPTS.md for common task templates
 * @see docs/AI_SPEC.md for authoritative implementation spec
 */

import 'dotenv/config';
import { Client } from '@notionhq/client';

const notion = new Client({ auth: process.env.NOTION_TOKEN });
const HUB_PAGE_ID = process.env.HUB_PAGE_ID?.trim();
const DRY_RUN = process.env.DRY_RUN === '1' || process.env.DRY_RUN === 'true';

/**
 * DRY_RUN wrapper for Notion API writes
 * Logs payloads in dry-run mode instead of executing
 * @param {string} operation - Operation name for logging
 * @param {Function} apiFn - Notion API function to call
 * @param {Object} payload - Payload to send
 * @returns {Promise<Object>} API response (or mock in DRY_RUN)
 */
async function notionWrite(operation, apiFn, payload) {
  if (DRY_RUN) {
    console.log(`🔍 DRY_RUN: ${operation}`);
    console.log(JSON.stringify(payload, null, 2));
    return { id: 'dry-run-mock-id', url: 'https://notion.so/dry-run' };
  }
  return apiFn(payload);
}

/**
 * Assert that an environment variable exists and return its trimmed value
 * @param {string} name - Environment variable name
 * @returns {string} Trimmed environment variable value
 * @throws {Error} If variable is missing or empty
 */
function assertEnv(name) {
  const v = process.env[name];
  if (!v || !v.trim()) throw new Error(`Missing ${name} in .env`);
  return v.trim();
}

/**
 * 🎯 Helper to safely get page metadata from Notion
 * @param {string} pageId - Notion page ID (with or without dashes)
 * @returns {Promise<{id: string, title: string, url: string, archived: boolean}|null>}
 */
async function getPageInfo(pageId) {
  try {
    const page = await notion.pages.retrieve({ page_id: pageId });
    const title = page.properties?.title?.title?.[0]?.plain_text || 
                  page.properties?.Name?.title?.[0]?.plain_text || 
                  'Untitled';
    return { id: page.id, title, url: page.url, archived: page.archived };
  } catch (e) {
    console.warn(`⚠️ Could not fetch page ${pageId}: ${e.message}`);
    return null;
  }
}

/**
 * Helper to safely get database metadata from Notion
 * @param {string} dbId - Notion database ID (with or without dashes)
 * @returns {Promise<{id: string, title: string, url: string, archived: boolean}|null>}
 */
async function getDatabaseInfo(dbId) {
  try {
    const db = await notion.databases.retrieve({ database_id: dbId });
    const title = db.title?.[0]?.plain_text || 'Untitled Database';
    return { id: db.id, title, url: db.url, archived: db.archived };
  } catch (e) {
    console.warn(`⚠️ Could not fetch database ${dbId}: ${e.message}`);
    return null;
  }
}

/**
 * Create a bookmark or link_to_page block for Quick Links section
 * @param {Object} options
 * @param {string} options.title - Display title for the link
 * @param {string} [options.viewUrl] - Full URL for bookmark (preferred)
 * @param {string} [options.pageId] - Page ID for link_to_page
 * @param {string} [options.dbId] - Database ID for link_to_page
 * @returns {Object} Notion block object
 * @throws {Error} If none of the ID/URL options provided
 */
function bookmarkOrLink({ title, viewUrl, pageId, dbId }) {
  if (viewUrl && viewUrl.trim()) {
    return {
      object: 'block',
      type: 'bookmark',
      bookmark: { url: viewUrl.trim(), caption: [{ type: 'text', text: { content: title } }] }
    };
  }
  if (pageId && pageId.trim()) {
    return { object: 'block', type: 'link_to_page', link_to_page: { page_id: pageId.trim() } };
  }
  if (dbId && dbId.trim()) {
    return { object: 'block', type: 'link_to_page', link_to_page: { database_id: dbId.trim() } };
  }
  throw new Error(`Need viewUrl or pageId/dbId for ${title}`);
}

/**
 * 📚 Setup Command: Add Quick Links section to Hub
 * Creates "Canon & Documentation" section with links to key pages and databases
 * @async
 * @throws {Error} If HUB_PAGE_ID not configured
 */
async function addQuickLinks() {
  const hubId = assertEnv('HUB_PAGE_ID');

  // Build all the content blocks first
  const header = {
    object: 'block',
    type: 'heading_3',
    heading_3: { rich_text: [{ type: 'text', text: { content: 'Quick Links — Canon' } }] }
  };
  
  const cards = [
    bookmarkOrLink({ title: '00 | The FAMO Show — Overview 🎬', pageId: process.env.OVERVIEW_PAGE_ID }),
    bookmarkOrLink({ title: '📚 Playbook Canon v2 (Gallery)', viewUrl: process.env.PLAYBOOK_VIEW_URL, dbId: process.env.PLAYBOOK_DB_ID }),
    bookmarkOrLink({ title: '🚀 Content Pieces (Kanban by Status)', viewUrl: process.env.CONTENT_PIECES_VIEW_URL, dbId: process.env.CONTENT_DB_ID }),
    bookmarkOrLink({ title: '🍂 Season Capsules (Calendar)', viewUrl: process.env.SEASON_CAPSULES_VIEW_URL, dbId: process.env.CAPSULES_DB_ID }),
    bookmarkOrLink({ title: '📊 Metrics Dashboard — The FAMO Show', pageId: process.env.METRICS_PAGE_ID }),
    bookmarkOrLink({ title: '🎞️ Film Study — Weekly', pageId: process.env.FILM_STUDY_PAGE_ID })
  ];

  // Simple approach: just append everything as blocks
  await notion.blocks.children.append({
    block_id: hubId,
    children: [
      {
        object: 'block',
        type: 'heading_2',
        heading_2: { rich_text: [{ type: 'text', text: { content: '📚 Canon & Documentation (the Books)' } }] }
      },
      {
        object: 'block',
        type: 'paragraph',
        paragraph: {
          rich_text: [
            { type: 'text', text: { content: 'These are reference-only pages that define the brand grammar and operational rules. Treat these as an encyclopedia, not a to-do list.' } }
          ]
        }
      },
      header,
      ...cards
    ]
  });

  console.log('✅ Quick Links — Canon added to Hub.');
}

/**
 * 📑 Setup Command: Add Table of Contents block to Hub
 * Automatically generates TOC based on page headings
 * @async
 * @throws {Error} If HUB_PAGE_ID not configured
 */
async function addTOC() {
  const hubId = assertEnv('HUB_PAGE_ID');
  await notion.blocks.children.append({
    block_id: hubId,
    children: [
      { object: 'block', type: 'heading_3', heading_3: { rich_text: [{ type: 'text', text: { content: 'Table of Contents' } }] } },
      { object: 'block', type: 'table_of_contents', table_of_contents: { color: 'default' } }
    ]
  });
  console.log('✅ Table of Contents block added.');
}

/**
 * 🏗️ Setup Command: Re-parent pages and databases under Hub
 * Moves all configured pages and databases to be children of Hub page
 * @async
 * @throws {Error} If HUB_PAGE_ID not configured
 */
async function reparentPages() {
  const hubId = assertEnv('HUB_PAGE_ID');
  const targets = [
    process.env.OVERVIEW_PAGE_ID && { id: process.env.OVERVIEW_PAGE_ID, type: 'page' },
    process.env.METRICS_PAGE_ID && { id: process.env.METRICS_PAGE_ID, type: 'page' },
    process.env.FILM_STUDY_PAGE_ID && { id: process.env.FILM_STUDY_PAGE_ID, type: 'page' },
    process.env.PLAYBOOK_DB_ID && { id: process.env.PLAYBOOK_DB_ID, type: 'database' },
    process.env.CONTENT_DB_ID && { id: process.env.CONTENT_DB_ID, type: 'database' },
    process.env.CAPSULES_DB_ID && { id: process.env.CAPSULES_DB_ID, type: 'database' }
  ].filter(Boolean);
  for (const t of targets) {
    try {
      if (t.type === 'page') {
        await notion.pages.update({ page_id: t.id, parent: { type: 'page_id', page_id: hubId } });
        console.log(`↳ Nested page ${t.id} under hub`);
      } else {
        await notion.databases.update({ database_id: t.id, parent: { type: 'page_id', page_id: hubId } });
        console.log(`↳ Nested database ${t.id} under hub`);
      }
    } catch (e) {
      console.warn('⚠️ Reparent warn:', t.id, e.message);
      if (e.body) console.warn(JSON.stringify(e.body, null, 2));
    }
  }
  console.log('✅ Re-parent complete.');
}

/**
 * ⚙️ Setup Command: Add properties to Content Pieces database
 * Creates QC checkboxes, Metrics (%), and Baseline (%) properties
 * Note: Formulas must be added manually in Notion (API limitation)
 * @async
 * @throws {Error} If CONTENT_DB_ID not configured
 */
async function addContentPieceProps() {
  const dbId = process.env.CONTENT_DB_ID?.trim();
  if (!dbId) throw new Error('Set CONTENT_DB_ID in .env first.');

  // Add all properties including formulas in one go
  await notion.databases.update({
    database_id: dbId,
    properties: {
      "QC — Hook<3s": { checkbox: {} },
      "QC — 8–10s beat": { checkbox: {} },
      "QC — Color pass": { checkbox: {} },
      "QC — Loudness": { checkbox: {} },
      "QC — Captions": { checkbox: {} },
      "QC — End-card": { checkbox: {} },
      "QC — Export preset": { checkbox: {} },

      "Metrics — Hook 3s (%)": { number: { format: 'percent' } },
      "Metrics — Hold 8–10s (%)": { number: { format: 'percent' } },
      "Metrics — Completion (%)": { number: { format: 'percent' } },
      "Metrics — Cover CTR (%)": { number: { format: 'percent' } },

      "Baseline — Hook 3s (%)": { number: { format: 'percent' } },
      "Baseline — Hold 8–10s (%)": { number: { format: 'percent' } },
      "Baseline — Completion (%)": { number: { format: 'percent' } },
      "Baseline — Cover CTR (%)": { number: { format: 'percent' } },

      "DoD Complete": {
        checkbox: {}
      }
    }
  });

  console.log('✅ Content Pieces properties ensured.');
  console.log('ℹ️  Note: Add formulas manually in Notion:');
  console.log('   • "DoD Complete" = and(all QC checkboxes)');
  console.log('   • "Below Baseline?" = compare metrics to baselines * 0.9');
}

/**
 * 🔍 Utility Command: Audit workspace configuration
 * Checks all pages and databases are accessible and displays their URLs
 * Run weekly to catch configuration issues early
 * @async
 */
async function auditWorkspace() {
  console.log('🔍 Auditing FAMO Show Workspace...\n');
  
  const hub = await getPageInfo(HUB_PAGE_ID);
  console.log(`📍 Hub: ${hub?.title || 'Not found'}`);
  console.log(`   URL: ${hub?.url || 'N/A'}\n`);

  const pages = [
    { name: 'Overview', id: process.env.OVERVIEW_PAGE_ID },
    { name: 'Metrics Dashboard', id: process.env.METRICS_PAGE_ID },
    { name: 'Film Study', id: process.env.FILM_STUDY_PAGE_ID }
  ];

  console.log('📄 Pages:');
  for (const p of pages) {
    if (!p.id) {
      console.log(`   ⚠️  ${p.name}: NOT CONFIGURED`);
      continue;
    }
    const info = await getPageInfo(p.id);
    if (info) {
      console.log(`   ✅ ${p.name}: ${info.title}${info.archived ? ' [ARCHIVED]' : ''}`);
      console.log(`      ${info.url}`);
    } else {
      console.log(`   ❌ ${p.name}: ERROR`);
    }
  }

  const databases = [
    { name: 'Playbook Canon', id: process.env.PLAYBOOK_DB_ID },
    { name: 'Content Pieces', id: process.env.CONTENT_DB_ID },
    { name: 'Season Capsules', id: process.env.CAPSULES_DB_ID }
  ];

  console.log('\n🗄️  Databases:');
  for (const d of databases) {
    if (!d.id) {
      console.log(`   ⚠️  ${d.name}: NOT CONFIGURED`);
      continue;
    }
    const info = await getDatabaseInfo(d.id);
    if (info) {
      console.log(`   ✅ ${d.name}: ${info.title}${info.archived ? ' [ARCHIVED]' : ''}`);
      console.log(`      ${info.url}`);
    } else {
      console.log(`   ❌ ${d.name}: ERROR`);
    }
  }
  
  console.log('\n✨ Audit complete!');
}

/**
 * 📊 Utility Command: Get Content Pieces statistics
 * Shows total count, DoD completion rate, and in-progress items
 * Perfect for standups and progress tracking
 * @async
 * @throws {Error} If CONTENT_DB_ID not configured
 */
async function getContentStats() {
  const dbId = process.env.CONTENT_DB_ID?.trim();
  if (!dbId) throw new Error('Set CONTENT_DB_ID in .env first.');

  console.log('📊 Fetching Content Pieces stats...\n');

  const response = await notion.databases.query({
    database_id: dbId,
    page_size: 100
  });

  const total = response.results.length;
  let doneCount = 0;
  let belowBaselineCount = 0;

  for (const page of response.results) {
    const props = page.properties;
    
    // Check if DoD Complete checkbox is checked
    if (props['DoD Complete']?.checkbox) {
      doneCount++;
    }
    
    // You can add more stat checks here based on your properties
  }

  console.log(`📈 Total Content Pieces: ${total}`);
  console.log(`✅ DoD Complete: ${doneCount} (${Math.round(doneCount/total*100)}%)`);
  console.log(`⏳ In Progress: ${total - doneCount} (${Math.round((total-doneCount)/total*100)}%)`);
  
  console.log('\n💡 Tip: Use "npm run audit" to check workspace health');
}

/**
 * 🧹 Utility Command: Check for archived items in Hub
 * Identifies archived blocks that may need cleanup
 * @async
 * @throws {Error} If HUB_PAGE_ID not configured
 */
async function cleanArchived() {
  console.log('🧹 Checking for archived items in Hub...\n');
  
  const hubId = assertEnv('HUB_PAGE_ID');
  const blocks = await notion.blocks.children.list({ block_id: hubId });
  
  let archivedCount = 0;
  
  for (const block of blocks.results) {
    if (block.archived) {
      archivedCount++;
      console.log(`   Found archived block: ${block.id}`);
    }
  }
  
  if (archivedCount === 0) {
    console.log('✨ No archived items found!');
  } else {
    console.log(`\n⚠️  Found ${archivedCount} archived items`);
    console.log('💡 Tip: Clean these up manually in Notion');
  }
}

/**
 * 🎬 Setup Command: Add Hub intro and section headings
 * Creates polished intro with H1, mission statement, and main section headers
 * @async
 * @throws {Error} If HUB_PAGE_ID not configured
 */
async function addHubIntro() {
  const hubId = assertEnv('HUB_PAGE_ID');
  
  console.log('🎬 Adding Hub intro + section headings...\n');

  await notion.blocks.children.append({
    block_id: hubId,
    children: [
      {
        object: 'block',
        type: 'heading_1',
        heading_1: { rich_text: [{ type: 'text', text: { content: 'Welcome to The FAMO Show Hub 🎬' } }] }
      },
      {
        object: 'block',
        type: 'paragraph',
        paragraph: {
          rich_text: [{
            type: 'text',
            text: { content: 'Central command for The FAMO Show — your high-craft, high-heart content creation system. This Hub houses the canon (fixed rules), the adjustables (rotating style packs), and the live pipeline.' }
          }]
        }
      },
      {
        object: 'block',
        type: 'callout',
        callout: {
          icon: { type: 'emoji', emoji: '🧭' },
          rich_text: [{
            type: 'text',
            text: { content: 'Flow: Idea → Content Piece → Publish → Metrics → Patch (Friday Film Room) → Canonize or Retire.' }
          }],
          color: 'default'
        }
      },
      {
        object: 'block',
        type: 'heading_2',
        heading_2: { rich_text: [{ type: 'text', text: { content: '📚 Canon & Documentation (the Books)' } }] }
      },
      {
        object: 'block',
        type: 'heading_2',
        heading_2: { rich_text: [{ type: 'text', text: { content: 'Table of Contents' } }] }
      },
      { object: 'block', type: 'table_of_contents', table_of_contents: { color: 'default' } },
      {
        object: 'block',
        type: 'heading_2',
        heading_2: { rich_text: [{ type: 'text', text: { content: '🎛 Adjustables Library (master list)' } }] }
      },
      {
        object: 'block',
        type: 'paragraph',
        paragraph: {
          rich_text: [{
            type: 'text',
            text: { content: 'Six rotating packs that keep the brand fresh but consistent: Accent Colors, Motion Language, Lighting Ratios, Type Behaviors, Signature Transitions, SFX Beds.' }
          }]
        }
      },
      {
        object: 'block',
        type: 'heading_2',
        heading_2: { rich_text: [{ type: 'text', text: { content: '🍂 Season Capsules (curated monthly style packs)' } }] }
      },
      {
        object: 'block',
        type: 'heading_2',
        heading_2: { rich_text: [{ type: 'text', text: { content: '📈 Metrics & Feedback Loops' } }] }
      },
      {
        object: 'block',
        type: 'heading_2',
        heading_2: { rich_text: [{ type: 'text', text: { content: '🧭 Governance & Editions' } }] }
      }
    ]
  });

  console.log('✅ Hub intro + section headings added.');
}

/**
 * 🌱 Setup Command: Seed template Content Piece
 * Creates a "Template — Content Piece (Duplicate me)" page with 2-column layout
 * @async
 * @throws {Error} If CONTENT_DB_ID not configured
 */
async function seedContentPiece() {
  const dbId = process.env.CONTENT_DB_ID?.trim();
  if (!dbId) throw new Error('Set CONTENT_DB_ID in .env first.');

  console.log('🌱 Seeding template Content Piece...\n');

  // Create the template page
  const page = await notion.pages.create({
    parent: { database_id: dbId },
    properties: {
      Name: {
        title: [{ type: 'text', text: { content: 'Template — Content Piece (Duplicate me)' } }]
      }
    }
  });

  // Build the two-column layout with nested children (more efficient)
  const children = [
    {
      object: 'block',
      type: 'column_list',
      column_list: {
        children: [
          {
            object: 'block',
            type: 'column',
            column: {
              children: [
                {
                  object: 'block',
                  type: 'heading_3',
                  heading_3: { rich_text: [{ type: 'text', text: { content: 'Switchboard — Synced (paste your synced block here)' } }] }
                },
                {
                  object: 'block',
                  type: 'toggle',
                  toggle: {
                    rich_text: [{ type: 'text', text: { content: 'Notes / Script & Beats' } }],
                    children: [{ object: 'block', type: 'paragraph', paragraph: { rich_text: [] } }]
                  }
                },
                {
                  object: 'block',
                  type: 'toggle',
                  toggle: {
                    rich_text: [{ type: 'text', text: { content: 'Shot Checklist (optional)' } }],
                    children: [
                      { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type: 'text', text: { content: 'Master static or virtual slider' } }] } },
                      { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type: 'text', text: { content: 'Push-in' } }] } },
                      { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type: 'text', text: { content: 'Lateral parallax' } }] } },
                      { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type: 'text', text: { content: 'Orbit 90°' } }] } },
                      { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type: 'text', text: { content: 'Macro insert' } }] } }
                    ]
                  }
                }
              ]
            }
          },
          {
            object: 'block',
            type: 'column',
            column: {
              children: [
                { object: 'block', type: 'callout', callout: { icon: { type: 'emoji', emoji: '📊' }, rich_text: [{ type: 'text', text: { content: 'Metrics (fill after publish): Hook 3s • Hold 8–10s • Completion • Cover CTR' } }], color: 'default' } },
                { object: 'block', type: 'callout', callout: { icon: { type: 'emoji', emoji: '🤝' }, rich_text: [{ type: 'text', text: { content: 'Sponsor Slots: [SPONSOR HERO] 3–5s • [SPONSOR LOWER-THIRD] • [SPONSOR CTA END]' } }], color: 'default' } },
                { object: 'block', type: 'callout', callout: { icon: { type: 'emoji', emoji: '✅' }, rich_text: [{ type: 'text', text: { content: 'DoD / QC Gate: check all 7 QC boxes before publish' } }], color: 'default' } },
                {
                  object: 'block',
                  type: 'toggle',
                  toggle: {
                    rich_text: [{ type: 'text', text: { content: 'Publish Log' } }],
                    children: [
                      { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type: 'text', text: { content: 'Publish Date:' } }] } },
                      { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type: 'text', text: { content: 'Links — Published:' } }] } },
                      { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type: 'text', text: { content: 'Notes:' } }] } }
                    ]
                  }
                }
              ]
            }
          }
        ]
      }
    }
  ];

  await notion.blocks.children.append({ block_id: page.id, children });
  console.log('✅ Seeded "Template — Content Piece (Duplicate me)" page in Content Pieces.');
}

/**
 * 🔎 Utility Command: QA Report
 * Generates a checklist of Hub structure and Content Pieces schema completeness
 * @async
 */
async function qaReport() {
  const hubId = assertEnv('HUB_PAGE_ID');
  const items = await notion.blocks.children.list({ block_id: hubId, page_size: 200 });

  const hasTOC = items.results.some(b => b.type === 'table_of_contents');
  const hasCanonHeading = items.results.some(b => b.type === 'heading_2' && b.heading_2?.rich_text?.[0]?.plain_text?.includes('Canon & Documentation'));
  const columnLists = items.results.filter(b => b.type === 'column_list');
  const quickLinksLikely = items.results.some(b => b.type === 'bookmark' || b.type === 'link_to_page');

  console.log('— QA: Hub —');
  console.log('TOC present:', hasTOC ? '✅' : '❌');
  console.log('Canon heading present:', hasCanonHeading ? '✅' : '❌');
  console.log('Column lists on page:', columnLists.length);
  console.log('Any Quick Links-like blocks found:', quickLinksLikely ? '✅' : '❌');

  const contentDb = process.env.CONTENT_DB_ID?.trim();
  if (contentDb) {
    const db = await notion.databases.retrieve({ database_id: contentDb });
    const keys = Object.keys(db.properties);
    const need = [
      'QC — Hook<3s','QC — 8–10s beat','QC — Color pass','QC — Loudness','QC — Captions','QC — End-card','QC — Export preset',
      'Metrics — Hook 3s (%)','Metrics — Hold 8–10s (%)','Metrics — Completion (%)','Metrics — Cover CTR (%)',
      'Baseline — Hook 3s (%)','Baseline — Hold 8–10s (%)','Baseline — Completion (%)','Baseline — Cover CTR (%)',
      'Below Baseline?','DoD Complete'
    ];
    const missing = need.filter(n => !keys.includes(n));
    console.log('— QA: Content Pieces —');
    console.log('Missing properties:', missing.length ? missing.join(', ') : 'none ✅');
  } else {
    console.log('— QA: Content Pieces — skipped (no CONTENT_DB_ID)');
  }
}

// ========== NEW AUTOMATION COMMANDS (v0.3.0) ==========

/**
 * Parse command-line arguments after the command
 * @returns {Object} Parsed arguments as key-value pairs
 */
function parseArgs() {
  const out = {};
  const args = process.argv.slice(3);
  for (let i = 0; i < args.length; i++) {
    let a = args[i];
    if (!a.startsWith('--')) continue;
    a = a.slice(2);
    const eq = a.indexOf('=');
    if (eq !== -1) {
      out[a.slice(0, eq)] = a.slice(eq + 1);
    } else {
      const next = args[i + 1];
      if (next && !next.startsWith('--')) { out[a] = next; i++; }
      else out[a] = 'true';
    }
  }
  return out;
}

/**
 * Get database properties schema
 * @param {string} dbId - Database ID
 * @returns {Promise<Object>} Database properties object
 */
async function getDbProps(dbId) {
  const db = await notion.databases.retrieve({ database_id: dbId });
  return db.properties || {};
}

/**
 * Check if property exists in schema
 * @param {Object} props - Database properties
 * @param {string} name - Property name
 * @returns {boolean}
 */
function hasProp(props, name) { 
  return Object.prototype.hasOwnProperty.call(props, name); 
}

/**
 * Create property update object if property exists in schema
 * @param {Object} dbProps - Database properties schema
 * @param {string} name - Property name
 * @param {*} value - Property value
 * @returns {Object|null} Property update object or null if doesn't exist
 */
function propIf(dbProps, name, value) {
  if (!hasProp(dbProps, name) || value === undefined || value === null) return null;
  
  const p = dbProps[name];
  if (p.type === 'select') return { [name]: { select: value ? { name: String(value) } : null } };
  if (p.type === 'multi_select') {
    const arr = Array.isArray(value) ? value : String(value).split(',').map(s=>s.trim()).filter(Boolean);
    return { [name]: { multi_select: arr.map(n => ({ name: n })) } };
  }
  if (p.type === 'date') return { [name]: { date: value ? { start: value } : null } };
  if (p.type === 'checkbox') return { [name]: { checkbox: !!value } };
  if (p.type === 'number') return { [name]: { number: Number(value) } };
  if (p.type === 'relation') {
    const arr = Array.isArray(value) ? value : [value];
    return { [name]: { relation: arr.filter(Boolean).map(id => ({ id })) } };
  }
  if (p.type === 'title') return { [name]: { title: [{ type: 'text', text: { content: String(value) } }] } };
  if (p.type === 'rich_text') return { [name]: { rich_text: [{ type: 'text', text: { content: String(value) } }] } };
  return null;
}

/**
 * Merge multiple property objects, filtering out nulls
 * @param {Array<Object>} objs - Array of property objects
 * @returns {Object} Merged properties
 */
function mergeProps(objs) {
  return objs.reduce((acc, o) => (o ? Object.assign(acc, o) : acc), {});
}

/**
 * Generate standard two-column Content Piece body blocks
 * @returns {Array<Object>} Block objects for page content
 */
function contentPieceBodyBlocks() {
  return [
    {
      object: 'block',
      type: 'column_list',
      column_list: {
        children: [
          {
            object: 'block',
            type: 'column',
            column: {
              children: [
                { object: 'block', type: 'heading_3',
                  heading_3: { rich_text: [{ type: 'text', text: { content: 'Switchboard — Synced (paste your synced block here)' } }] } },
                { object: 'block', type: 'toggle',
                  toggle: { rich_text: [{ type: 'text', text: { content: 'Notes / Script & Beats' } }], children: [{ object:'block', type:'paragraph', paragraph:{ rich_text: [] } }] } },
                { object: 'block', type: 'toggle',
                  toggle: {
                    rich_text: [{ type: 'text', text: { content: 'Shot Checklist (optional)' } }],
                    children: [
                      { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type:'text', text:{ content:'Master static or virtual slider' } }] } },
                      { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type:'text', text:{ content:'Push-in' } }] } },
                      { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type:'text', text:{ content:'Lateral parallax' } }] } },
                      { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type:'text', text:{ content:'Orbit 90°' } }] } },
                      { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type:'text', text:{ content:'Macro insert' } }] } }
                    ]
                  } }
              ]
            }
          },
          {
            object: 'block',
            type: 'column',
            column: {
              children: [
                { object: 'block', type: 'callout', callout: { icon:{type:'emoji',emoji:'📊'},
                    rich_text:[{ type:'text', text:{ content:'Metrics (fill after publish): Hook 3s • Hold 8–10s • Completion • Cover CTR' } }], color:'default' } },
                { object: 'block', type: 'callout', callout: { icon:{type:'emoji',emoji:'🤝'},
                    rich_text:[{ type:'text', text:{ content:'Sponsor Slots: [SPONSOR HERO] 3–5s • [SPONSOR LOWER-THIRD] • [SPONSOR CTA END]' } }], color:'default' } },
                { object: 'block', type: 'callout', callout: { icon:{type:'emoji',emoji:'✅'},
                    rich_text:[{ type:'text', text:{ content:'DoD / QC Gate: check all 7 QC boxes before publish' } }], color:'default' } },
                { object: 'block', type: 'toggle', toggle: { rich_text:[{ type:'text', text:{ content:'Publish Log' } }],
                    children: [
                      { object:'block', type:'bulleted_list_item', bulleted_list_item:{ rich_text:[{ type:'text', text:{ content:'Publish Date:' } }] } },
                      { object:'block', type:'bulleted_list_item', bulleted_list_item:{ rich_text:[{ type:'text', text:{ content:'Links — Published:' } }] } },
                      { object:'block', type:'bulleted_list_item', bulleted_list_item:{ rich_text:[{ type:'text', text:{ content:'Notes:' } }] } }
                    ] } }
              ]
            }
          }
        ]
      }
    }
  ];
}

/**
 * COMMAND: piece:new
 * Create a new Content Piece with full two-column body and properties
 * @async
 */
async function cmdPieceNew() {
  const dbId = assertEnv('CONTENT_DB_ID');
  const args = parseArgs();
  const title = args.title || args.name || 'Untitled Content Piece';
  const date = args.date || args.publish || null;
  const sponsor = args.sponsor || 'None';
  const capsule = args.capsule || null;

  const dbProps = await getDbProps(dbId);
  const props = {};

  Object.assign(props, propIf(dbProps, 'Name', title));
  Object.assign(props, propIf(dbProps, 'Status', 'Draft'));
  Object.assign(props, propIf(dbProps, 'Sponsor', sponsor));
  Object.assign(props, propIf(dbProps, 'Publish Date', date));
  Object.assign(props, propIf(dbProps, 'Show', 'The FAMO Show 🎬'));
  if (capsule) Object.assign(props, propIf(dbProps, 'Season Capsule', capsule));

  const page = await notionWrite('pages.create', 
    (p) => notion.pages.create(p),
    { parent: { database_id: dbId }, properties: props }
  );
  
  await notionWrite('blocks.children.append',
    (p) => notion.blocks.children.append(p),
    { block_id: page.id, children: contentPieceBodyBlocks() }
  );
  
  console.log(`✅ Created Content Piece: ${title}`);
}

/**
 * Parse cadence list from comma-separated string
 * @param {string} cadenceStr - Comma-separated cadence values
 * @returns {Array<string>} Array of cadence values
 */
function parseCadenceList(cadenceStr) {
  return cadenceStr.split(',').map(s => s.trim()).filter(Boolean);
}

/**
 * Convert date to ISO string (YYYY-MM-DD)
 * @param {Date|string} d - Date object or string
 * @returns {string} ISO date string
 */
function dateISO(d) { 
  return new Date(d).toISOString().slice(0,10); 
}

/**
 * COMMAND: pieces:batch
 * Create multiple Content Pieces on a schedule with motion cadence
 * @async
 */
async function cmdPiecesBatch() {
  const dbId = assertEnv('CONTENT_DB_ID');
  const args = parseArgs();
  const start = args.start || args.begin || dateISO(new Date());
  const days = Number(args.days || 7);
  const cadence = args.cadence ? parseCadenceList(args.cadence) : ['Lateral','Push/Pull','Static+Inserts','Hybrid'];
  const sponsor = args.sponsor || 'None';

  const dbProps = await getDbProps(dbId);
  let created = 0;

  for (let i = 0; i < days; i++) {
    const dt = new Date(start);
    dt.setDate(dt.getDate() + i);
    const iso = dateISO(dt);
    const motion = cadence[i % cadence.length];
    const title = `${iso} — ${motion}`;

    const props = {};
    Object.assign(props, propIf(dbProps, 'Name', title));
    Object.assign(props, propIf(dbProps, 'Status', 'Draft'));
    Object.assign(props, propIf(dbProps, 'Sponsor', sponsor));
    Object.assign(props, propIf(dbProps, 'Publish Date', iso));
    Object.assign(props, propIf(dbProps, 'Show', 'The FAMO Show 🎬'));
    Object.assign(props, propIf(dbProps, 'Motion Language', motion));

    const page = await notionWrite('pages.create',
      (p) => notion.pages.create(p),
      { parent: { database_id: dbId }, properties: props }
    );
    
    await notionWrite('blocks.children.append',
      (p) => notion.blocks.children.append(p),
      { block_id: page.id, children: contentPieceBodyBlocks() }
    );
    
    created++;
  }
  
  console.log(`✅ Created ${created} planned pieces starting ${start} (cadence=${cadence.join(' / ')})`);
}

/**
 * COMMAND: baseline:seed
 * Fill empty baseline percentage fields with default values
 * @async
 */
async function cmdBaselineSeed() {
  const dbId = assertEnv('CONTENT_DB_ID');
  const args = parseArgs();
  const defaults = {
    'Baseline — Hook 3s (%)': args.hook ? Number(args.hook) : 0.40,
    'Baseline — Hold 8–10s (%)': args.hold ? Number(args.hold) : 0.30,
    'Baseline — Completion (%)': args.completion ? Number(args.completion) : 0.25,
    'Baseline — Cover CTR (%)': args.ctr ? Number(args.ctr) : 0.08
  };
  
  const dbProps = await getDbProps(dbId);
  const want = Object.keys(defaults).filter(n => hasProp(dbProps, n));

  let cursor = undefined, touched = 0, scanned = 0;
  do {
    const res = await notion.databases.query({ database_id: dbId, start_cursor: cursor });
    for (const row of res.results) {
      scanned++;
      const updates = {};
      for (const name of want) {
        const v = row.properties[name];
        const empty = !v || v.type !== 'number' || v.number === null;
        if (empty) updates[name] = { number: defaults[name] };
      }
      if (Object.keys(updates).length) {
        await notionWrite('pages.update',
          (p) => notion.pages.update(p),
          { page_id: row.id, properties: updates }
        );
        touched++;
      }
    }
    cursor = res.has_more ? res.next_cursor : undefined;
  } while (cursor);

  console.log(`✅ Baselines seeded: ${touched} pages updated (scanned ${scanned}).`);
}

/**
 * COMMAND: capsule:seed
 * Create a new Season Capsule with guidance blocks
 * @async
 */
async function cmdCapsuleSeed() {
  const dbId = assertEnv('CAPSULES_DB_ID');
  const args = parseArgs();
  const title = args.title || args.name || 'New Season Capsule';
  const palette = args.palette || '';
  const lighting = args.lighting || '2:1';
  const motion = args.motion || 'Lateral';

  const dbProps = await getDbProps(dbId);
  const props = {};
  Object.assign(props, propIf(dbProps, 'Name', title));
  Object.assign(props, propIf(dbProps, 'Palette', palette));
  Object.assign(props, propIf(dbProps, 'Lighting', lighting));
  Object.assign(props, propIf(dbProps, 'Motion Language', motion));
  Object.assign(props, propIf(dbProps, 'Status', 'Active'));

  const page = await notionWrite('pages.create',
    (p) => notion.pages.create(p),
    { parent: { database_id: dbId }, properties: props }
  );

  const guidance = [
    { object:'block', type:'callout', callout:{ icon:{type:'emoji',emoji:'🧪'},
      rich_text:[{ type:'text', text:{ content:`Season guidance — Palette: ${palette} • Lighting: ${lighting} • Motion: ${motion}`}}], color:'default' } },
    { object:'block', type:'bulleted_list_item', bulleted_list_item:{ rich_text:[{ type:'text', text:{ content:'Motif: match-cut zoom monthly signature' } }] } },
    { object:'block', type:'bulleted_list_item', bulleted_list_item:{ rich_text:[{ type:'text', text:{ content:'SFX tag: low whoosh + vinyl crackle' } }] } },
    { object:'block', type:'bulleted_list_item', bulleted_list_item:{ rich_text:[{ type:'text', text:{ content:'Lighting ratio note: soften fill; 2:1 default' } }] } }
  ];
  
  await notionWrite('blocks.children.append',
    (p) => notion.blocks.children.append(p),
    { block_id: page.id, children: guidance }
  );

  console.log(`✅ Seeded Season Capsule: ${title}`);
}

/**
 * COMMAND: qa:share
 * Check integration access to all configured pages and databases
 * @async
 */
async function cmdQaShare() {
  const ids = [
    ['Hub page', process.env.HUB_PAGE_ID],
    ['Overview page', process.env.OVERVIEW_PAGE_ID],
    ['Metrics page', process.env.METRICS_PAGE_ID],
    ['Film Study page', process.env.FILM_STUDY_PAGE_ID],
    ['Playbook DB', process.env.PLAYBOOK_DB_ID],
    ['Content Pieces DB', process.env.CONTENT_DB_ID],
    ['Season Capsules DB', process.env.CAPSULES_DB_ID],
  ].filter(([,id]) => id);

  console.log('— QA: Notion access —');
  for (const [label, id] of ids) {
    try {
      try { 
        await notion.pages.retrieve({ page_id: id }); 
      } catch { 
        await notion.databases.retrieve({ database_id: id }); 
      }
      console.log(`✅ ${label}: ok`);
    } catch (e) {
      const code = e?.code || e?.status || 'error';
      console.log(`❌ ${label}: ${code} (check sharing: invite the integration with Full access)`);
    }
  }
}

// ========== FAMO CLEANUP + QA SUITE (ChatGPT + Context7) ==========
// Safe clone→archive deduplication with comprehensive QA checks
// Following Notion SDK best practices from /makenotion/notion-sdk-js

/**
 * Normalize text for comparison
 * @param {string} s - String to normalize
 * @returns {string} Normalized string
 */
function norm(s) { 
  return (s || '').toLowerCase().replace(/\s+/g, ' ').trim(); 
}

/**
 * Check if block is heading_2
 * @param {Object} b - Block object
 * @returns {boolean}
 */
function isH2(b) { 
  return b?.type === 'heading_2'; 
}

/**
 * Check if block is heading_3
 * @param {Object} b - Block object
 * @returns {boolean}
 */
function isH3(b) { 
  return b?.type === 'heading_3'; 
}

/**
 * Extract plain text from block
 * @param {Object} b - Block object
 * @returns {string} Plain text content
 */
function txt(b) { 
  const r = b?.[b.type]?.rich_text || []; 
  return r.map(x => x.plain_text || '').join('').trim(); 
}

/**
 * Check if block is a link (bookmark or link_to_page)
 * @param {Object} b - Block object
 * @returns {boolean}
 */
function isLinkish(b) { 
  return b?.type === 'bookmark' || b?.type === 'link_to_page'; 
}

/**
 * Check if block is table of contents
 * @param {Object} b - Block object
 * @returns {boolean}
 */
function isTOC(b) { 
  return b?.type === 'table_of_contents' || (isH3(b) && norm(txt(b)) === 'table of contents'); 
}

/**
 * Check if block looks like Adjustables Library heading
 * @param {Object} b - Block object
 * @returns {boolean}
 */
function looksLikeAdjustables(b) { 
  return isH2(b) && /adjustables library/i.test(txt(b)); 
}

/**
 * Get all top-level children of a block/page using pagination
 * Following Notion SDK best practices for paginated APIs
 * @param {string} id - Block or page ID
 * @returns {Promise<Array>} Array of child blocks
 */
async function topChildren(id) {
  const out = []; 
  let cursor;
  do {
    const res = await notion.blocks.children.list({ 
      block_id: id, 
      start_cursor: cursor, 
      page_size: 100 
    });
    // Filter out archived blocks
    out.push(...res.results.filter(b => !b.archived)); 
    cursor = res.has_more ? res.next_cursor : undefined;
  } while (cursor); 
  return out;
}

/**
 * Ensure Archive toggle exists on Hub page for storing duplicates
 * Creates it if missing, returns existing if found
 * @returns {Promise<string>} Archive toggle block ID
 */
async function ensureArchiveToggle() {
  const kids = await topChildren(HUB_PAGE_ID);
  const found = kids.find(b => b.type === 'toggle' && txt(b) === 'Archive — Duplicates (auto)');
  if (found) return found.id;
  
  const res = await notionWrite('blocks.children.append',
    (p) => notion.blocks.children.append(p),
    {
      block_id: HUB_PAGE_ID,
      children: [{ 
        object: 'block', 
        type: 'toggle',
        toggle: { rich_text: [{ type: 'text', text: { content: 'Archive — Duplicates (auto)' } }] } 
      }]
    }
  );
  return res.results[0].id;
}

/**
 * Clone a block (shallow copy) to new parent
 * Creates exact copy of block structure without children
 * @param {Object} block - Source block object
 * @param {string} newParentId - Destination parent block ID
 * @returns {Promise<string>} New block ID
 */
async function cloneShallow(block, newParentId) {
  const t = block.type; 
  const payload = { 
    object: 'block', 
    type: t, 
    [t]: JSON.parse(JSON.stringify(block[t] || {})) 
  };
  const res = await notionWrite('blocks.children.append',
    (p) => notion.blocks.children.append(p),
    { block_id: newParentId, children: [payload] }
  );
  return res.results[0]?.id;
}

/**
 * Archive a block (sets archived: true)
 * Preferred over deletion - maintains data integrity
 * @param {string} id - Block ID to archive
 */
async function archiveBlock(id) { 
  await notionWrite('blocks.update',
    (p) => notion.blocks.update(p),
    { block_id: id, archived: true }
  );
}

/**
 * Normalize Notion URL for comparison
 * Handles view query parameters for consistent matching
 * @param {string} url - Notion URL
 * @returns {string} Normalized URL
 */
function normNotionUrl(url) {
  try {
    const u = new URL(url); 
    const v = u.searchParams.get('v');
    return v ? `${u.origin}${u.pathname}?v=${v}` : `${u.origin}${u.pathname}`;
  } catch { 
    return (url || '').trim(); 
  }
}

/**
 * Scan blocks and group by type (canon, quick-links, toc)
 * @param {Array} blocks - Array of block objects
 * @returns {Array} Array of group objects with { key, start, end, links }
 */
function scanGroups(blocks) {
  const groups = []; 
  let i = 0;
  while (i < blocks.length) {
    const b = blocks[i];
    
    // Canon heading (matches "Canon & Documentation (the Books)" with or without emoji)
    const canonText = norm(txt(b));
    if (isH2(b) && (canonText === 'canon & documentation (the books)' || canonText === '📚 canon & documentation (the books)')) {
      groups.push({ key: 'canon', start: i, end: i + 1, links: 0 }); 
      i++; 
      continue;
    }
    
    // Quick Links section with link counting
    if (isH3(b) && norm(txt(b)) === 'quick links — canon') {
      let j = i + 1, links = 0;
      while (j < blocks.length && !isH2(blocks[j]) && !isH3(blocks[j])) { 
        if (isLinkish(blocks[j])) links++; 
        j++; 
      }
      groups.push({ key: 'ql', start: i, end: j, links }); 
      i = j; 
      continue;
    }
    
    // TOC (can be H3 + table_of_contents block, or just the block)
    if (isTOC(b)) {
      let j = i + 1; 
      if (isH3(b) && j < blocks.length && blocks[j].type === 'table_of_contents') j++;
      groups.push({ key: 'toc', start: i, end: j, links: 0 }); 
      i = j; 
      continue;
    }
    
    i++;
  }
  return groups;
}

/**
 * COMMAND: clean:plan
 * Read-only analysis of duplicates - shows what would be archived
 * @async
 */
async function cmdCleanPlan() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');
  
  const blocks = await topChildren(HUB_PAGE_ID);
  const groups = scanGroups(blocks);
  const canon = groups.filter(g => g.key === 'canon');
  const tocs = groups.filter(g => g.key === 'toc');
  const qls = groups.filter(g => g.key === 'ql');

  const keep = {}, archive = [];
  
  // Keep first canon, archive rest
  if (canon.length) { 
    keep.canon = canon[0]; 
    archive.push(...canon.slice(1)); 
  }
  
  // Keep first TOC, archive rest
  if (tocs.length) { 
    keep.toc = tocs[0]; 
    archive.push(...tocs.slice(1)); 
  }
  
  // Keep quick-links group with most links, archive rest
  if (qls.length) {
    let best = qls[0]; 
    for (const g of qls) if (g.links > best.links) best = g;
    keep.ql = best; 
    for (const g of qls) if (g !== best) archive.push(g);
  }

  // Quick-links inner duplicate analysis
  const qlReport = keep.ql ? (() => {
    const items = []; 
    for (let i = keep.ql.start + 1; i < keep.ql.end; i++) {
      const b = blocks[i];
      if (b.type === 'bookmark') items.push({ 
        i, 
        kind: 'bookmark', 
        id: b.id, 
        key: normNotionUrl(b.bookmark.url) 
      });
      if (b.type === 'link_to_page') items.push({ 
        i, 
        kind: 'link_to_page', 
        id: b.id, 
        key: b.link_to_page?.page_id || b.link_to_page?.database_id 
      });
    }
    const seen = new Set(), dups = []; 
    for (const it of items) { 
      const tag = `${it.kind}:${it.key}`; 
      if (seen.has(tag)) dups.push(it); 
      else seen.add(tag); 
    }
    return { total: items.length, duplicates: dups };
  })() : { total: 0, duplicates: [] };

  console.log(`# Cleanup Plan — FAMO Show Hub`);
  for (const [k, g] of Object.entries(keep)) { 
    if (g) console.log(`KEEP ${k.toUpperCase()}: [${g.start}..${g.end - 1}]`); 
  }
  if (archive.length) {
    console.log(`ARCHIVE GROUPS:`); 
    archive.forEach((g, idx) => console.log(`  grp${idx + 1} ${g.key} [${g.start}..${g.end - 1}] (links=${g.links})`));
  } else { 
    console.log('ARCHIVE GROUPS: none'); 
  }
  if (keep.ql) {
    console.log(`Quick Links kept group: ${qlReport.total} links; inner-duplicates=${qlReport.duplicates.length}`);
    qlReport.duplicates.forEach(d => console.log(`  dup idx ${d.i} ${d.kind} ${d.id} key=${d.key}`));
  }
  console.log('✅ Plan ready. To apply: npm run clean:apply');
}

/**
 * COMMAND: clean:apply
 * Execute cleanup: clone duplicates to Archive toggle, then archive originals
 * Safe, reversible, idempotent operation
 * @async
 */
async function cmdCleanApply() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');
  
  const blocks = await topChildren(HUB_PAGE_ID);
  const archiveId = await ensureArchiveToggle();

  const groups = scanGroups(blocks);
  const canon = groups.filter(g => g.key === 'canon');
  const tocs = groups.filter(g => g.key === 'toc');
  const qls = groups.filter(g => g.key === 'ql');

  const archiveGroups = [];
  if (canon.length > 1) archiveGroups.push(...canon.slice(1));
  if (tocs.length > 1) archiveGroups.push(...tocs.slice(1));
  if (qls.length) { 
    let best = qls[0]; 
    for (const g of qls) if (g.links > best.links) best = g; 
    for (const g of qls) if (g !== best) archiveGroups.push(g); 
  }

  let archived = 0, cloned = 0, qlInner = 0;
  
  // Archive duplicate groups
  for (const g of archiveGroups) {
    for (let i = g.start; i < g.end; i++) {
      const b = blocks[i]; 
      const cid = await cloneShallow(b, archiveId); 
      if (cid) cloned++; 
      await archiveBlock(b.id); 
      archived++;
    }
  }

  // Inner quick-links dedupe
  if (qls.length) {
    let best = qls[0]; 
    for (const g of qls) if (g.links > best.links) best = g;
    const seen = new Set();
    for (let i = best.start + 1; i < best.end; i++) {
      const b = blocks[i]; 
      let key = null, kind = null;
      if (b.type === 'bookmark') { 
        key = normNotionUrl(b.bookmark.url); 
        kind = 'bookmark'; 
      }
      if (b.type === 'link_to_page') { 
        key = b.link_to_page?.page_id || b.link_to_page?.database_id; 
        kind = 'link_to_page'; 
      }
      if (!key) continue;
      const tag = `${kind}:${key}`;
      if (seen.has(tag)) { 
        const cid = await cloneShallow(b, archiveId); 
        if (cid) cloned++; 
        await archiveBlock(b.id); 
        archived++; 
        qlInner++; 
      } else seen.add(tag);
    }
  }

  console.log(`✅ Archived ${archived} blocks (cloned ${cloned}). Quick Links inner de-dupes: ${qlInner}. Next: npm run qa:layout`);
}

/**
 * COMMAND: qa:layout
 * Verify and fix TOC placement (should be just before Adjustables Library)
 * @async
 */
async function cmdQaLayout() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');
  
  const blocks = await topChildren(HUB_PAGE_ID);
  const adjIdx = blocks.findIndex(looksLikeAdjustables);
  if (adjIdx === -1) { 
    console.log('⚠️  No "Adjustables Library" H2 found; skipping TOC placement.'); 
    return; 
  }

  const groups = scanGroups(blocks);
  const tocs = groups.filter(g => g.key === 'toc');
  if (!tocs.length) { 
    console.log('⚠️  No TOC found.'); 
    return; 
  }

  let keep = tocs[0];
  const before = tocs.filter(g => g.end <= adjIdx);
  if (before.length) keep = before.reduce((a, b) => (a.end > b.end ? a : b)); // last before Adjustables

  const correct = (keep.end === adjIdx);
  if (correct) { 
    console.log('✅ TOC is already just before Adjustables.'); 
    return; 
  }

  // Relocate via clone+archive (add-only approach)
  const toMove = blocks.slice(keep.start, keep.end).map(b => ({ 
    object: 'block', 
    type: b.type, 
    [b.type]: JSON.parse(JSON.stringify(b[b.type] || {})) 
  }));
  
  await notionWrite('blocks.children.append',
    (p) => notion.blocks.children.append(p),
    { block_id: HUB_PAGE_ID, children: toMove }
  );
  
  const archiveId = await ensureArchiveToggle();
  for (let i = keep.start; i < keep.end; i++) { 
    const b = blocks[i]; 
    await cloneShallow(b, archiveId); 
    await archiveBlock(b.id); 
  }
  console.log('✅ TOC relocated just before Adjustables (clone→archive).');
}

/**
 * COMMAND: qa:canon
 * Verify Canon structure: exactly one Canon H2, one Quick Links, one TOC
 * @async
 */
async function cmdQaCanon() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');
  
  // Shallow scan for Canon H2
  const blocks = await topChildren(HUB_PAGE_ID);
  const groups = scanGroups(blocks);
  const canon = groups.filter(g => g.key === 'canon').length;
  
  // Deep scan for Quick Links and TOC (they might be nested in columns)
  const { nodes } = await walkTree(HUB_PAGE_ID);
  const allQL = nodes.filter(n => {
    const b = n.block;
    return isH3(b) && norm(txt(b)) === 'quick links — canon';
  });
  const allTOC = nodes.filter(n => {
    const b = n.block;
    return isH3(b) && norm(txt(b)) === 'table of contents';
  });
  const ql = allQL.length;
  const toc = allTOC.length;

  const okCanon = canon === 1, okQL = ql === 1, okTOC = toc === 1;
  console.log(`Canon H2: ${canon} (${okCanon ? '✅' : '❌'})`);
  console.log(`Quick Links groups: ${ql} (${okQL ? '✅' : '❌'})`);
  console.log(`TOC groups: ${toc} (${okTOC ? '✅' : '❌'})`);
  if (okCanon && okQL && okTOC) console.log('✅ qa:canon pass');
  else console.log('⚠️  qa:canon FAILED — run clean:apply then qa:layout');
}

/**
 * COMMAND: qa:links
 * Check for duplicate links within Quick Links section
 * @async
 */
async function cmdQaLinks() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');
  
  // Use deep scan to find Quick Links (now nested in Canon column)
  const { nodes, parentToKids } = await walkTree(HUB_PAGE_ID);
  const qlHead = nodes.find(n => 
    isH3(n.block) && norm(txt(n.block)) === 'quick links — canon'
  );
  
  if (!qlHead) {
    console.log('⚠️  No Quick Links group found.');
    return;
  }
  
  // Get siblings under the same parent
  const sibs = parentToKids.get(qlHead.parent) || [];
  const qlIdx = sibs.findIndex(b => b.id === qlHead.id);
  
  // Collect links until next heading
  const items = [];
  for (let i = qlIdx + 1; i < sibs.length; i++) {
    const b = sibs[i];
    if (isH2(b) || isH3(b)) break; // Stop at next heading
    
    if (b.type === 'bookmark') {
      items.push({ kind: 'bookmark', key: normNotionUrl(b.bookmark.url) });
    }
    if (b.type === 'link_to_page') {
      items.push({ 
        kind: 'link_to_page', 
        key: b.link_to_page?.page_id || b.link_to_page?.database_id 
      });
    }
  }
  
  const seen = new Set(), dups = [];
  for (const it of items) {
    const t = `${it.kind}:${it.key}`;
    if (seen.has(t)) dups.push(it);
    else seen.add(t);
  }
  
  if (!dups.length) {
    console.log('✅ qa:links pass — no internal duplicates in Quick Links');
  } else {
    console.log(`⚠️  qa:links found ${dups.length} duplicates.`);
  }
}

/**
 * COMMAND: qa:props
 * Verify Content Pieces database schema - check for all required properties
 * @async
 */
async function cmdQaProps() {
  const dbId = (process.env.CONTENT_DB_ID || '').trim();
  if (!dbId) { 
    console.log('⚠️  Set CONTENT_DB_ID in .env'); 
    return; 
  }
  
  const db = await notion.databases.retrieve({ database_id: dbId });
  const props = db.properties || {};

  const need = [
    'Name', 'Status', 'Sponsor', 'Publish Date',
    'Baseline — Hook 3s (%)', 'Baseline — Hold 8–10s (%)', 'Baseline — Completion (%)', 'Baseline — Cover CTR (%)',
    'Metrics — Hook 3s (%)', 'Metrics — Hold 8–10s (%)', 'Metrics — Completion (%)', 'Metrics — Cover CTR (%)',
    'QC — Hook<3s', 'QC — 8–10s beat', 'QC — Color pass', 'QC — Loudness', 'QC — Captions', 'QC — End-card', 'QC — Export preset',
    'DoD Complete', 'Below Baseline?'
  ];

  const missing = need.filter(n => !props[n]);
  if (missing.length) { 
    console.log('❌ Missing properties:', missing.join(' | ')); 
  } else { 
    console.log('✅ All expected properties found.'); 
  }

  // Soft checks: types (informational)
  const info = ['Status', 'Sponsor', 'Publish Date'].map(n => `${n}=${props[n]?.type || '?'}`).join(' · ');
  console.log('ℹ️  types:', info);
}

/**
 * QA Headings - detect duplicate H2/H3 headings across the Hub
 * @async
 */
async function cmdQaHeadings() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');
  const blocks = await topChildren(HUB_PAGE_ID);
  const seen = new Map();
  
  blocks.forEach((b, idx) => {
    if (isH2(b) || isH3(b)) {
      const k = `${b.type}:${norm(txt(b))}`;
      if (!seen.has(k)) seen.set(k, []);
      seen.get(k).push(idx);
    }
  });
  
  const dups = [...seen.entries()].filter(([, arr]) => arr.length > 1);
  if (!dups.length) { 
    console.log('✅ qa:headings pass — no duplicate H2/H3 titles.'); 
    return; 
  }
  
  console.log('⚠️  Duplicate headings found:');
  for (const [k, arr] of dups) {
    console.log(`  ${k} -> top-level indexes ${arr.join(', ')}`);
  }
}

/**
 * Clean Headings - targeted removal of duplicate headings by key
 * Usage: npm run clean:headings -- --keys="heading a,heading b"
 * @async
 */
async function cmdCleanHeadings() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');
  
  // Parse command-line arguments
  const args = (() => {
    const out = {};
    const a = process.argv.slice(3);
    for (let i = 0; i < a.length; i++) {
      let t = a[i];
      if (!t.startsWith('--')) continue;
      t = t.slice(2);
      const eq = t.indexOf('=');
      if (eq !== -1) {
        out[t.slice(0, eq)] = t.slice(eq + 1);
      } else {
        const n = a[i + 1];
        if (n && !n.startsWith('--')) {
          out[t] = n;
          i++;
        } else {
          out[t] = 'true';
        }
      }
    }
    return out;
  })();
  
  const keys = (args.keys || '').split(',').map(s => norm(s)).filter(Boolean);
  if (!keys.length) {
    console.log('⚠️  Provide --keys="title a,title b"');
    return;
  }

  const blocks = await topChildren(HUB_PAGE_ID);
  const archiveId = await ensureArchiveToggle();

  let archived = 0, cloned = 0;
  for (const key of keys) {
    const idxs = blocks
      .map((b, i) => ({ b, i }))
      .filter(({ b }) => (isH2(b) || isH3(b)) && norm(txt(b)) === key)
      .map(({ i }) => i);
    
    if (idxs.length <= 1) continue;
    
    // Keep first occurrence, archive the rest
    for (let k = 1; k < idxs.length; k++) {
      const i = idxs[k];
      const b = blocks[i];
      const cid = await cloneShallow(b, archiveId);
      if (cid) cloned++;
      await archiveBlock(b.id);
      archived++;
    }
  }
  
  console.log(`✅ Cleaned specific headings: archived ${archived} (cloned ${cloned}).`);
}

/**
 * Canon Ensure - recreate Canon H2 + 2-column layout with Quick Links relocation
 * @async
 */
async function cmdCanonEnsure() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');
  const blocks = await topChildren(HUB_PAGE_ID);
  const groups = scanGroups(blocks);

  const hasCanon = groups.some(g => g.key === 'canon');
  if (hasCanon) {
    console.log('✅ Canon H2 already present — skipping create.');
  } else {
    // Find richest Quick Links group (we'll relocate it into right column)
    const qls = groups.filter(g => g.key === 'ql');
    let qlKeep = null;
    if (qls.length) {
      qlKeep = qls.reduce((a, b) => (a.links >= b.links ? a : b));
    }

    // Build Canon H2 + 2 columns
    const canonBlocks = [
      {
        object: 'block',
        type: 'heading_2',
        heading_2: {
          rich_text: [{ type: 'text', text: { content: '📚 Canon & Documentation (the Books)' } }]
        }
      },
      {
        object: 'block',
        type: 'column_list',
        column_list: {
          children: [
            {
              object: 'block',
              type: 'column',
              column: {
                children: [
                  {
                    object: 'block',
                    type: 'paragraph',
                    paragraph: {
                      rich_text: [
                        {
                          type: 'text',
                          text: {
                            content: 'Welcome to the central command for The FAMO Show — your high-craft, high-heart content creation system.'
                          }
                        }
                      ]
                    }
                  },
                  {
                    object: 'block',
                    type: 'callout',
                    callout: {
                      icon: { type: 'emoji', emoji: '🧭' },
                      rich_text: [
                        {
                          type: 'text',
                          text: {
                            content: 'Flow: Idea → Content Piece → Publish → Metrics → Patch (Friday Film Room) → Canonize or Retire'
                          }
                        }
                      ]
                    }
                  }
                ]
              }
            },
            {
              object: 'block',
              type: 'column',
              column: {
                children: [
                  {
                    object: 'block',
                    type: 'heading_3',
                    heading_3: {
                      rich_text: [{ type: 'text', text: { content: 'Quick Links — Canon' } }]
                    }
                  }
                ]
              }
            }
          ]
        }
      }
    ];
    
    await notion.blocks.children.append({ block_id: HUB_PAGE_ID, children: canonBlocks });
    console.log('✅ Canon H2 + 2-column Canon inserted.');
  }

  // Find the latest column_list we inserted and get its right column id
  const fresh = await topChildren(HUB_PAGE_ID);
  const lastColListIdx = fresh.map(b => b.type).lastIndexOf('column_list');
  const colList = lastColListIdx >= 0 ? fresh[lastColListIdx] : null;
  let rightColId = null;
  
  if (colList) {
    const colKids = await topChildren(colList.id);
    const rightCol = colKids[1] || colKids[colKids.length - 1];
    rightColId = rightCol?.id || null;
  }

  // Find richest Quick Links group again (post-insert)
  const blocks2 = await topChildren(HUB_PAGE_ID);
  const groups2 = scanGroups(blocks2);
  const qls2 = groups2.filter(g => g.key === 'ql');
  let qlKeep2 = null;
  if (qls2.length) {
    qlKeep2 = qls2.reduce((a, b) => (a.links >= b.links ? a : b));
  }

  if (rightColId && qlKeep2) {
    // Transplant links into Canon right column
    const srcLinks = [];
    for (let i = qlKeep2.start + 1; i < qlKeep2.end; i++) {
      const b = blocks2[i];
      if (isLinkish(b)) srcLinks.push({ b });
    }
    
    if (srcLinks.length) {
      const toInsert = srcLinks.map(({ b }) => {
        const t = b.type;
        return { object: 'block', type: t, [t]: JSON.parse(JSON.stringify(b[t] || {})) };
      });
      await notion.blocks.children.append({ block_id: rightColId, children: toInsert });

      const archiveId = await ensureArchiveToggle();
      for (let i = qlKeep2.start; i < qlKeep2.end; i++) {
        const b = blocks2[i];
        await cloneShallow(b, archiveId);
        await archiveBlock(b.id);
      }
      console.log(`✅ Relocated ${srcLinks.length} Quick Links into Canon right column (old group archived).`);
    }
  }
}

/**
 * Main entry point - routes commands to appropriate functions
 * @async
 */
async function run() {
  const cmd = process.argv[2];
  
  if (DRY_RUN) console.log('🔍 DRY_RUN mode enabled - no writes will be executed\n');
  
  if (!HUB_PAGE_ID && cmd !== 'help') throw new Error('Set HUB_PAGE_ID in .env');

  if (cmd === 'quicklinks') return addQuickLinks();
  if (cmd === 'toc') return addTOC();
  if (cmd === 'reparent') return reparentPages();
  if (cmd === 'props') return addContentPieceProps();
  if (cmd === 'hub:intro') return addHubIntro();
  if (cmd === 'seed:piece') return seedContentPiece();
  if (cmd === 'qa') return qaReport();
  if (cmd === 'audit') return auditWorkspace();
  if (cmd === 'stats') return getContentStats();
  if (cmd === 'clean') return cleanArchived();
  if (cmd === 'piece:new') return cmdPieceNew();
  if (cmd === 'pieces:batch') return cmdPiecesBatch();
  if (cmd === 'baseline:seed') return cmdBaselineSeed();
  if (cmd === 'capsule:seed') return cmdCapsuleSeed();
  if (cmd === 'qa:share') return cmdQaShare();
  if (cmd === 'qa:props') return cmdQaProps();
  if (cmd === 'qa:canon') return cmdQaCanon();
  if (cmd === 'qa:links') return cmdQaLinks();
  if (cmd === 'qa:layout') return cmdQaLayout();
  if (cmd === 'qa:headings') return cmdQaHeadings();
  if (cmd === 'qa:headings:deep') return cmdQaHeadingsDeep();
  if (cmd === 'clean:plan') return cmdCleanPlan();
  if (cmd === 'clean:apply') return cmdCleanApply();
  if (cmd === 'clean:headings') return cmdCleanHeadingsSafe();
  if (cmd === 'clean:headings:deep') return cmdCleanHeadingsDeep();
  if (cmd === 'clean:paragraphs') return cmdCleanParagraphs();
  if (cmd === 'canon:ensure') return cmdCanonEnsure();
  if (cmd === 'canon:dedupeQL') return cmdCanonDedupeQL();
  if (cmd === 'canon:restoreQL') return cmdCanonRestoreQL();
  if (cmd === 'canon:normalizeQL') return cmdCanonNormalizeQL();
  if (cmd === 'run-all') {
    await addQuickLinks();
    await addTOC();
    await reparentPages();
    try { await addContentPieceProps(); } catch (e) { console.warn('props step skipped:', e.message); }
    return;
  }
  
  // Help/usage
  console.log('🎬 FAMO Show Rig — Notion\n');
  console.log('Setup Commands:');
  console.log('  quicklinks  Add quick links section to Hub');
  console.log('  toc         Add table of contents');
  console.log('  reparent    Move pages/DBs under Hub');
  console.log('  props       Add Content Pieces properties');
  console.log('  hub:intro   Add Hub intro + section headings');
  console.log('  seed:piece  Create template Content Piece');
  console.log('  run-all     Run all setup commands\n');
  console.log('Automation Commands:');
  console.log('  piece:new      Create new Content Piece with full body');
  console.log('  pieces:batch   Create multiple pieces on schedule');
  console.log('  baseline:seed  Fill empty baseline % fields');
  console.log('  capsule:seed   Create new Season Capsule\n');
  console.log('Cleanup & QA Commands:');
  console.log('  clean:plan     Preview duplicate blocks (read-only)');
  console.log('  clean:apply    Archive duplicate blocks safely');
  console.log('  qa:layout      Check/fix TOC placement');
  console.log('  qa:canon       Verify Canon structure (1 Canon, 1 QL, 1 TOC)');
  console.log('  qa:links       Check Quick Links for duplicates');
  console.log('  qa:props       Verify Content Pieces schema');
  console.log('  qa:share       Check integration access\n');
  console.log('Utility Commands:');
  console.log('  qa          QA report (Hub + Content Pieces)');
  console.log('  audit       Audit workspace configuration');
  console.log('  stats       Get Content Pieces statistics');
  console.log('  clean       Check for archived items\n');
  console.log('Usage: node index.js <command> [--options]');
}

/* ==== FAMO — Deep QA + Targeted Cleaners for nested content ============== */

/**
 * List children with pagination (reusable)
 * @param {string} id - Block ID
 * @returns {Promise<Array>} Child blocks
 */
async function listChildren(id) {
  const out = [];
  let cursor;
  do {
    const res = await notion.blocks.children.list({ 
      block_id: id, 
      start_cursor: cursor, 
      page_size: 100 
    });
    // Filter out archived blocks
    out.push(...res.results.filter(b => !b.archived));
    cursor = res.has_more ? res.next_cursor : undefined;
  } while (cursor);
  return out;
}

/**
 * Walk full tree breadth-first using has_children to detect nesting
 * Returns nodes[] and parentToKids map for sibling operations
 * @param {string} rootId - Root block ID
 * @returns {Promise<Object>} { nodes, parentToKids }
 */
async function walkTree(rootId) {
  const parentToKids = new Map();
  const nodes = [];
  const q = [{ id: rootId, parent: null, depth: 0 }];

  while (q.length) {
    const { id, parent, depth } = q.shift();
    const kids = await listChildren(id);
    parentToKids.set(id, kids);
    
    for (const b of kids) {
      // Skip the archive toggle and its children to avoid counting archived blocks
      const isArchiveToggle = b.type === 'toggle' && 
        txt(b).toLowerCase().includes('archive') && 
        txt(b).toLowerCase().includes('duplicates');
      
      if (isArchiveToggle) {
        continue; // Don't add to nodes or traverse into it
      }
      
      nodes.push({ block: b, id: b.id, parent: id, depth });
      // Follow Context7 pattern: check has_children or known container types
      if (b.has_children || b.type === 'column_list' || b.type === 'column') {
        q.push({ id: b.id, parent: id, depth: depth + 1 });
      }
    }
  }
  return { nodes, parentToKids };
}

/**
 * QA: Deep duplicate headings (H2/H3 anywhere in tree)
 * @async
 */
async function cmdQaHeadingsDeep() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');
  const { nodes } = await walkTree(HUB_PAGE_ID);
  const seen = new Map();
  
  for (const n of nodes) {
    const b = n.block;
    if (isH2(b) || isH3(b)) {
      const key = `${b.type}:${norm(txt(b))}`;
      if (!seen.has(key)) seen.set(key, []);
      seen.get(key).push(n);
    }
  }
  
  const dups = [...seen.entries()].filter(([, arr]) => arr.length > 1);
  if (!dups.length) {
    console.log('✅ qa:headings:deep pass — no duplicate H2/H3 anywhere.');
    return;
  }
  
  console.log('⚠️  Duplicate headings detected (deep):');
  for (const [key, arr] of dups) {
    console.log(`  ${key} x${arr.length}`);
  }
}

/**
 * Canon: De-dupe "Quick Links — Canon" groups anywhere (keep richest by link count)
 * @async
 */
async function cmdCanonDedupeQL() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');
  const { nodes, parentToKids } = await walkTree(HUB_PAGE_ID);

  // Collect every H3 "Quick Links — Canon"
  const qlHeads = nodes.filter(n => 
    isH3(n.block) && norm(txt(n.block)) === 'quick links — canon'
  );
  
  if (qlHeads.length <= 1) {
    console.log('✅ canon:dedupeQL — 0 or 1 Quick Links group; nothing to do.');
    return;
  }

  // Helper: get siblings under same parent
  function siblingsUnderSameParent(head) {
    const sibs = parentToKids.get(head.parent) || [];
    const idx = sibs.findIndex(b => b.id === head.id);
    return { sibs, startIdx: idx };
  }
  
  // Count linkish siblings until next heading
  function linkGroupSize(head) {
    const { sibs, startIdx } = siblingsUnderSameParent(head);
    let links = 0;
    for (let i = startIdx + 1; i < sibs.length; i++) {
      const b = sibs[i];
      if (isH2(b) || isH3(b)) break;
      if (isLinkish(b)) links++;
    }
    return links;
  }

  const ranked = qlHeads
    .map(h => ({ h, score: linkGroupSize(h) }))
    .sort((a, b) => b.score - a.score);

  const keep = ranked[0]; // Keep the group with most links
  const archiveId = await ensureArchiveToggle();

  // Archive all other QL headings and their linkish blocks
  let archived = 0, cloned = 0, groups = 0;
  for (let r = 1; r < ranked.length; r++) {
    const head = ranked[r].h;
    const { sibs, startIdx } = siblingsUnderSameParent(head);
    
    // Clone+archive heading
    await cloneShallow(head.block, archiveId);
    await archiveBlock(head.id);
    archived++;
    cloned++;
    groups++;

    // Clone+archive following linkish siblings until next heading
    for (let i = startIdx + 1; i < sibs.length; i++) {
      const b = sibs[i];
      if (isH2(b) || isH3(b)) break;
      if (isLinkish(b)) {
        await cloneShallow(b, archiveId);
        await archiveBlock(b.id);
        archived++;
        cloned++;
      }
    }
  }
  
  console.log(`✅ canon:dedupeQL — kept best group (links=${keep.score}), archived ${groups} extra group(s), ${archived} block(s) total.`);
}

/**
 * De-dupe repeated paragraphs by exact text (keep first)
 * Usage: npm run clean:paragraphs -- --text="exact paragraph"
 * @async
 */
async function cmdCleanParagraphs() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');
  
  // Parse CLI args
  const args = (() => {
    const o = {};
    const a = process.argv.slice(3);
    for (let i = 0; i < a.length; i++) {
      let t = a[i];
      if (!t.startsWith('--')) continue;
      t = t.slice(2);
      const eq = t.indexOf('=');
      if (eq !== -1) {
        o[t.slice(0, eq)] = t.slice(eq + 1);
      } else {
        const nx = a[i + 1];
        if (nx && !nx.startsWith('--')) {
          o[t] = nx;
          i++;
        } else {
          o[t] = 'true';
        }
      }
    }
    return o;
  })();
  
  const needle = (args.text || '').trim();
  if (!needle) {
    console.log('⚠️  Provide --text="exact paragraph to match"');
    return;
  }

  const { nodes } = await walkTree(HUB_PAGE_ID);
  const matches = nodes.filter(n => 
    n.block.type === 'paragraph' && norm(txt(n.block)) === norm(needle)
  );
  
  if (matches.length <= 1) {
    console.log('✅ clean:paragraphs — 0/1 matches; nothing to do.');
    return;
  }

  const archiveId = await ensureArchiveToggle();
  let archived = 0, cloned = 0;
  
  // Keep first, archive the rest
  for (let i = 1; i < matches.length; i++) {
    const n = matches[i];
    await cloneShallow(n.block, archiveId);
    await archiveBlock(n.id);
    archived++;
    cloned++;
  }
  
  console.log(`✅ clean:paragraphs — kept first, archived ${archived} duplicates.`);
}

/**
 * Deep clean: Remove all duplicate headings found by qa:headings:deep
 * Keeps first occurrence of each heading (by normalized text), archives the rest
 * EXCEPT: Preserves the canonical Canon structure (1 Canon H2, 1 Quick Links H3, 1 TOC)
 * @async
 */
async function cmdCleanHeadingsDeep() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');
  const { nodes } = await walkTree(HUB_PAGE_ID);
  const seen = new Map();
  
  for (const n of nodes) {
    const b = n.block;
    if (isH2(b) || isH3(b)) {
      const key = `${b.type}:${norm(txt(b))}`;
      if (!seen.has(key)) seen.set(key, []);
      seen.get(key).push(n);
    }
  }
  
  const archiveId = await ensureArchiveToggle();
  let archived = 0, cloned = 0, groups = 0;
  
  // Special handling for Canon anchors: keep the one with the right structure
  const canonKey = 'heading_2:📚 canon & documentation (the books)';
  const qlKey = 'heading_3:quick links — canon';
  const tocKey = 'heading_3:table of contents';
  
  for (const [key, arr] of seen.entries()) {
    if (arr.length <= 1) continue; // No duplicates
    
    let keepIdx = 0; // Default: keep first
    
    // For Quick Links, find the one inside a column (Canon right column)
    if (key === qlKey) {
      const inColumn = arr.findIndex(n => {
        // Check if parent is a column by walking up
        return n.parent && parentIsColumn(n.parent, nodes);
      });
      if (inColumn >= 0) keepIdx = inColumn;
    }
    
    groups++;
    // Keep the chosen one, archive the rest
    for (let i = 0; i < arr.length; i++) {
      if (i === keepIdx) continue; // Skip the one we're keeping
      
      const n = arr[i];
      await cloneShallow(n.block, archiveId);
      await archiveBlock(n.id);
      archived++;
      cloned++;
    }
  }
  
  if (groups === 0) {
    console.log('✅ clean:headings:deep — no duplicates found.');
  } else {
    console.log(`✅ clean:headings:deep — archived ${archived} duplicates from ${groups} heading types.`);
  }
}

/**
 * Helper: Check if a parent ID corresponds to a column block
 * @param {string} parentId - Parent block ID
 * @param {Array} nodes - All nodes from walkTree
 * @returns {boolean}
 */
function parentIsColumn(parentId, nodes) {
  const parentNode = nodes.find(n => n.id === parentId);
  return parentNode && parentNode.block.type === 'column';
}

/* ===== FAMO — Quick Links restore + normalize + safer cleaner ============ */

/**
 * Find Canon right column ID for Quick Links operations
 * @returns {Promise<string|null>} Right column block ID or null
 */
async function findCanonRightColumnId() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');
  const kids = await topChildren(HUB_PAGE_ID);
  const canonIdx = kids.findIndex(
    b => isH2(b) && /canon & documentation \(the books\)/i.test(txt(b))
  );
  if (canonIdx === -1) return null;

  // Find the first column_list after Canon H2
  const colIdx = kids.findIndex((b, i) => i > canonIdx && b.type === 'column_list');
  if (colIdx === -1) return null;

  const cols = await topChildren(kids[colIdx].id);
  // Prefer the second column; fallback to last
  const right = cols[1] || cols[cols.length - 1];
  return right?.id || null;
}

/**
 * Get canonical resources from environment in proper order
 * @returns {Array<Object>} Resources with id and kind
 */
function envResources() {
  // Canonical order
  const items = [
    { id: process.env.OVERVIEW_PAGE_ID,   kind: 'page'     }, // 00 Overview
    { id: process.env.PLAYBOOK_DB_ID,     kind: 'database' }, // Playbook Canon v2
    { id: process.env.CONTENT_DB_ID,      kind: 'database' }, // Content Pieces
    { id: process.env.CAPSULES_DB_ID,     kind: 'database' }, // Season Capsules
    { id: process.env.METRICS_PAGE_ID,    kind: 'page'     }, // Metrics
    { id: process.env.FILM_STUDY_PAGE_ID, kind: 'page'     }  // Film Study
  ];
  return items.filter(x => (x.id || '').trim());
}

/**
 * Create link_to_page block for a resource
 * @param {Object} resource - Resource with id and kind
 * @returns {Object} Block object
 */
function makeLinkToPageBlock(resource) {
  if (resource.kind === 'database') {
    return { 
      object: 'block', 
      type: 'link_to_page',
      link_to_page: { database_id: resource.id } 
    };
  }
  return { 
    object: 'block', 
    type: 'link_to_page',
    link_to_page: { page_id: resource.id } 
  };
}

/**
 * Canon: Restore Quick Links — Canon header and repopulate links
 * @async
 */
async function cmdCanonRestoreQL() {
  const rightColId = await findCanonRightColumnId();
  if (!rightColId) {
    console.log('⚠️  canon:restoreQL — Canon columns not found. Run npm run canon:ensure first.');
    return;
  }

  const colChildren = await topChildren(rightColId);
  // Is H3 already there?
  let h3 = colChildren.find(b => isH3(b) && norm(txt(b)) === 'quick links — canon');

  // If missing, insert it at the end of right column
  if (!h3) {
    const ins = await notion.blocks.children.append({
      block_id: rightColId,
      children: [{
        object: 'block', 
        type: 'heading_3',
        heading_3: { 
          rich_text: [{ 
            type: 'text', 
            text: { content: 'Quick Links — Canon' } 
          }] 
        }
      }]
    });
    h3 = ins.results[0];
    console.log('✅ Recreated Quick Links — Canon heading in Canon right column.');
  }

  // Insert links right after the H3
  const resources = envResources();
  if (!resources.length) {
    console.log('⚠️  No IDs in .env to populate Quick Links.');
    return;
  }

  // Gather siblings in the same column to avoid duplicates
  const colKidsNow = await topChildren(rightColId);
  const idx = colKidsNow.findIndex(b => b.id === h3.id);
  const sibs = colKidsNow.slice(idx + 1);

  const existingKeys = new Set();
  for (const b of sibs) {
    if (b.type === 'link_to_page') {
      const key = b.link_to_page.page_id || b.link_to_page.database_id;
      if (key) existingKeys.add(key);
    }
  }

  const toAdd = resources
    .filter(r => !existingKeys.has(r.id))
    .map(r => makeLinkToPageBlock(r));

  if (toAdd.length) {
    await notion.blocks.children.append({ block_id: rightColId, children: toAdd });
    console.log(`✅ Added ${toAdd.length} Quick Links item(s).`);
  } else {
    console.log('✅ Quick Links already populated; nothing to add.');
  }
}

/**
 * Extract Notion ID from URL
 * @param {string} url - Notion URL
 * @returns {string|null} Extracted ID
 */
function extractIdFromNotionUrl(url) {
  const m = (url || '').match(/[0-9a-f]{32}/i);
  return m ? m[0] : null;
}

/**
 * Canon: Normalize Quick Links (convert bookmarks → link_to_page and de-dupe)
 * @async
 */
async function cmdCanonNormalizeQL() {
  const rightColId = await findCanonRightColumnId();
  if (!rightColId) { 
    console.log('⚠️  Canon columns not found.'); 
    return; 
  }

  const colKids = await topChildren(rightColId);
  const h3Idx = colKids.findIndex(b => isH3(b) && norm(txt(b)) === 'quick links — canon');
  if (h3Idx === -1) { 
    console.log('⚠️  Quick Links H3 not found; run canon:restoreQL.'); 
    return; 
  }

  const after = colKids.slice(h3Idx + 1);
  const archiveId = await ensureArchiveToggle();

  // Known IDs (so we only convert bookmarks that point to our resources)
  const known = new Set(envResources().map(r => r.id));
  const seen = new Set(); // De-dupe link_to_page by id

  let converted = 0, deduped = 0;

  for (const b of after) {
    if (b.type === 'link_to_page') {
      const key = b.link_to_page.page_id || b.link_to_page.database_id;
      if (key) {
        if (seen.has(key)) {
          await cloneShallow(b, archiveId);
          await archiveBlock(b.id);
          deduped++;
        } else {
          seen.add(key);
        }
      }
    }

    if (b.type === 'bookmark') {
      const id = extractIdFromNotionUrl(b.bookmark?.url);
      if (id && known.has(id)) {
        const kind = envResources().find(r => r.id === id)?.kind || 'page';
        const block = makeLinkToPageBlock({ id, kind });
        await notion.blocks.children.append({ block_id: rightColId, children: [block] });
        await cloneShallow(b, archiveId);
        await archiveBlock(b.id);
        converted++;
        seen.add(id);
      }
    }
  }

  console.log(`✅ canon:normalizeQL — converted ${converted} bookmark(s) → link_to_page, removed ${deduped} duplicate link(s).`);
}

/**
 * SAFER clean:headings - Never archives canonical Quick Links in Canon right column
 * @async
 */
async function cmdCleanHeadingsSafe() {
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');

  // Find the canonical Quick Links H3 id
  const rightColId = await findCanonRightColumnId();
  let canonicalQLId = null;
  if (rightColId) {
    const colKids = await topChildren(rightColId);
    const h3 = colKids.find(b => isH3(b) && norm(txt(b)) === 'quick links — canon');
    canonicalQLId = h3?.id || null;
  }

  // Parse args
  const args = (() => {
    const o = {};
    const a = process.argv.slice(3);
    for (let i = 0; i < a.length; i++) {
      let t = a[i];
      if (!t.startsWith('--')) continue;
      t = t.slice(2);
      const eq = t.indexOf('=');
      if (eq !== -1) {
        o[t.slice(0, eq)] = t.slice(eq + 1);
      } else {
        const nx = a[i + 1];
        if (nx && !nx.startsWith('--')) {
          o[t] = nx;
          i++;
        } else {
          o[t] = 'true';
        }
      }
    }
    return o;
  })();
  
  const keys = (args.keys || '').split(',').map(s => norm(s)).filter(Boolean);
  if (!keys.length) {
    console.log('⚠️  Provide --keys="title a,title b"');
    return;
  }

  // Deep walk
  async function walkDeep(rootId) {
    const out = [], q = [rootId];
    while (q.length) {
      const id = q.shift();
      const kids = await topChildren(id);
      for (const b of kids) {
        out.push({ id: b.id, block: b, parent: id });
        if (b.has_children || b.type === 'column' || b.type === 'column_list') {
          q.push(b.id);
        }
      }
    }
    return out;
  }

  const nodes = await walkDeep(HUB_PAGE_ID);
  const archiveId = await ensureArchiveToggle();

  let archived = 0, cloned = 0;
  for (const key of keys) {
    // Collect all matching H2/H3, but keep the first *and* always keep the canonical QL id
    const matches = nodes.filter(n => 
      (isH2(n.block) || isH3(n.block)) && norm(txt(n.block)) === key
    );
    if (matches.length <= 1) continue;

    // Keep the first
    for (let i = 1; i < matches.length; i++) {
      const n = matches[i];
      // Safety: never archive the canonical Quick Links heading
      if (key === 'quick links — canon' && canonicalQLId && n.id === canonicalQLId) {
        continue;
      }
      await cloneShallow(n.block, archiveId);
      await archiveBlock(n.id);
      archived++;
      cloned++;
    }
  }
  
  console.log(`✅ clean:headings (safe) — archived ${archived} (cloned ${cloned}).`);
}

run().catch(err => {
  console.error('❌ Error:', err.message);
  if (err.body) console.error(JSON.stringify(err.body, null, 2));
});
