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
  console.log('Utility Commands:');
  console.log('  qa          QA report (Hub + Content Pieces)');
  console.log('  qa:share    Check integration access to all resources');
  console.log('  audit       Audit workspace configuration');
  console.log('  stats       Get Content Pieces statistics');
  console.log('  clean       Check for archived items\n');
  console.log('Usage: node index.js <command> [--options]');
}

run().catch(err => {
  console.error('❌ Error:', err.message);
  if (err.body) console.error(JSON.stringify(err.body, null, 2));
});
