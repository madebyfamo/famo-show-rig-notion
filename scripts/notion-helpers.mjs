import 'dotenv/config';
import { Client, APIErrorCode, isNotionClientError } from '@notionhq/client';

export const notion = new Client({ auth: process.env.NOTION_TOKEN });
export const HUB = process.env.HUB_PAGE_ID;

if (!HUB) throw new Error('Set HUB_PAGE_ID in .env');

const wait = (ms)=>new Promise(r=>setTimeout(r,ms));
const JITTER = ()=> 50 + Math.floor(Math.random()*75);

// Rate limit tracker (429 prevention)
let lastCall = 0;
const MIN_INTERVAL = 350; // Notion recommends 3 requests/sec = 333ms, we use 350ms to be safe

async function rateLimit() {
  const now = Date.now();
  const elapsed = now - lastCall;
  if (elapsed < MIN_INTERVAL) {
    await wait(MIN_INTERVAL - elapsed + JITTER());
  }
  lastCall = Date.now();
}

export async function paged(method, args) {
  const out = [];
  let cursor;
  let retries = 0;
  const MAX_RETRIES = 5;
  
  do {
    try {
      await rateLimit();
      const res = await method({ ...args, start_cursor: cursor, page_size: 100 });
      out.push(...(res.results ?? []));
      cursor = res.next_cursor;
      retries = 0; // Reset on success
    } catch (error) {
      if (isNotionClientError(error)) {
        if (error.code === APIErrorCode.RateLimited && retries < MAX_RETRIES) {
          const backoff = Math.min(1000 * Math.pow(2, retries), 10000);
          console.warn(`⏳ Rate limited, waiting ${backoff}ms (attempt ${retries + 1}/${MAX_RETRIES})`);
          await wait(backoff + JITTER());
          retries++;
          continue;
        }
        if (error.code === APIErrorCode.ObjectNotFound) {
          console.error('❌ Object not found:', args.block_id || args.database_id);
          throw error;
        }
      }
      throw error;
    }
  } while (cursor);
  return out;
}

export async function listChildren(block_id) {
  const results = await paged(notion.blocks.children.list, { block_id });
  // Filter out archived blocks to prevent counting duplicates in archive toggles
  return results.filter(b => !b.archived);
}

export function skinny(b) {
  if (!b || !b.type) {
    console.warn('⚠️  Invalid block object:', b);
    return {
      id: b?.id || 'unknown',
      type: b?.type || 'unknown',
      archived: false,
      has_children: false,
      text: '',
      raw: b
    };
  }
  
  const t = b[b.type];
  let text = '';
  
  try {
    // Try to extract text from various block types
    const richTextArray = t?.rich_text || t?.title || t?.text || [];
    if (Array.isArray(richTextArray)) {
      text = richTextArray
        .map(r => r?.plain_text || r?.text?.content || '')
        .join('')
        .trim();
    } else if (typeof richTextArray === 'string') {
      text = richTextArray;
    }
  } catch (err) {
    console.warn(`⚠️  Could not extract text from ${b.type}:`, err.message);
  }
  
  return {
    id: b.id,
    type: b.type,
    archived: !!b.archived,
    has_children: !!b.has_children,
    text,
    raw: b
  };
}

export function findFirstByText(blocks, type, textExact) {
  return blocks.find(b => b.type===type && skinny(b).text === textExact);
}

export function findAllByText(blocks, type, textExact) {
  return blocks.filter(b => b.type===type && skinny(b).text === textExact);
}

export async function ensureHeading(parentId, type, text) {
  const kids = await listChildren(parentId);
  const hit = kids.find(k => k.type === type && skinny(k).text === text);
  if (hit) return hit;
  
  await rateLimit();
  const created = await notion.blocks.children.append({
    block_id: parentId,
    children: [{ 
      type, 
      [type]: { 
        rich_text: [{ type: 'text', text: { content: text }}],
        color: 'default'
      } 
    }]
  });
  return created.results[0];
}

export async function ensureToggle(parentId, title) {
  const kids = await listChildren(parentId);
  const hit = kids.find(k => k.type === 'toggle' && skinny(k).text === title);
  if (hit) return hit;
  
  await rateLimit();
  const created = await notion.blocks.children.append({
    block_id: parentId,
    children: [{
      type: 'toggle',
      toggle: { 
        rich_text: [{ type: 'text', text: { content: title }}], 
        color: 'default' 
      }
    }]
  });
  return created.results[0];
}

export async function appendBlocks(parentId, children) {
  // Notion API limit: max 100 blocks per request, we use 50 for safety
  const CHUNK_SIZE = 50;
  const MAX_RETRIES = 5;
  
  for (let i = 0; i < children.length; i += CHUNK_SIZE) {
    const chunk = children.slice(i, i + CHUNK_SIZE);
    let retries = 0;
    
    while (true) {
      try {
        await rateLimit();
        await notion.blocks.children.append({ 
          block_id: parentId, 
          children: chunk 
        });
        break;
      } catch (error) {
        if (isNotionClientError(error)) {
          if (error.code === APIErrorCode.RateLimited && retries < MAX_RETRIES) {
            const backoff = Math.min(1000 * Math.pow(2, retries), 10000);
            console.warn(`⏳ Rate limited on append, waiting ${backoff}ms (attempt ${retries + 1}/${MAX_RETRIES})`);
            await wait(backoff + JITTER());
            retries++;
            continue;
          }
          if (error.code === APIErrorCode.ValidationError) {
            console.error('❌ Validation error appending blocks:', error.message);
            throw error;
          }
        }
        throw error;
      }
    }
  }
}

export async function archiveBlock(id) {
  const MAX_RETRIES = 3;
  let retries = 0;
  
  while (true) {
    try {
      await rateLimit();
      await notion.blocks.update({ block_id: id, archived: true });
      return;
    } catch (error) {
      if (isNotionClientError(error)) {
        if (error.code === APIErrorCode.RateLimited && retries < MAX_RETRIES) {
          const backoff = Math.min(500 * Math.pow(2, retries), 5000);
          await wait(backoff + JITTER());
          retries++;
          continue;
        }
        if (error.code === APIErrorCode.ObjectNotFound) {
          console.warn(`⚠️ Block ${id} not found (may already be archived)`);
          return;
        }
      }
      throw error;
    }
  }
}

export async function cloneTo(parentId, block) {
  // minimal set of clonable safe blocks
  const t = block.type;
  const content = block[t];
  const rt = content?.rich_text ?? content?.title ?? [];
  if (['heading_2','heading_3','paragraph','toggle','callout','quote','divider'].includes(t)) {
    return appendBlocks(parentId, [{ type:t, [t]: { ...content, rich_text: rt } }]);
  }
  if (t==='link_to_page') {
    return appendBlocks(parentId, [{ type:'link_to_page', link_to_page: block.link_to_page }]);
  }
  if (t==='link_to_database') {
    return appendBlocks(parentId, [{ type:'link_to_database', link_to_database: block.link_to_database }]);
  }
  // fallback
  return appendBlocks(parentId, [{
    type:'paragraph',
    paragraph:{ rich_text:[{type:'text', text:{content:`[unclonable ${t}]`}}]}
  }]);
}

export async function childrenSkinny(block_id) {
  const kids = await listChildren(block_id);
  return kids.map(skinny);
}

// convenience: get H2 by exact text; throws if missing
export async function requireH2(parentId, text) {
  const kids = await listChildren(parentId);
  const hit = kids.find(k => k.type==='heading_2' && skinny(k).text === text);
  if (!hit) throw new Error(`Missing H2 "${text}" under ${parentId}`);
  return hit;
}
