import 'dotenv/config';
import { Client } from '@notionhq/client';

const notion = new Client({ auth: process.env.NOTION_TOKEN });
const HUB_PAGE_ID = process.env.HUB_PAGE_ID?.trim();

function assertEnv(name) {
  const v = process.env[name];
  if (!v || !v.trim()) throw new Error(`Missing ${name} in .env`);
  return v.trim();
}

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

async function run() {
  const cmd = process.argv[2];
  if (!HUB_PAGE_ID) throw new Error('Set HUB_PAGE_ID in .env');

  if (cmd === 'quicklinks') return addQuickLinks();
  if (cmd === 'toc') return addTOC();
  if (cmd === 'reparent') return reparentPages();
  if (cmd === 'props') return addContentPieceProps();
  if (cmd === 'run-all') {
    await addQuickLinks();
    await addTOC();
    await reparentPages();
    try { await addContentPieceProps(); } catch (e) { console.warn('props step skipped:', e.message); }
    return;
  }
  console.log('Usage: node index.js [quicklinks|toc|reparent|props|run-all]');
}

run().catch(err => {
  console.error('❌ Error:', err.message);
  if (err.body) console.error(JSON.stringify(err.body, null, 2));
});
