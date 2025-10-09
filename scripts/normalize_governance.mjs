import fs from 'node:fs';
import { HUB, listChildren, skinny } from './notion-helpers.mjs';

const manifest = JSON.parse(fs.readFileSync('hub.manifest.json', 'utf8'));
const APPLY = process.argv.includes('--apply');

console.log(APPLY ? '🛠️  Normalizing Governance...\n' : '📋 Planning Governance normalization...\n');

try {
  const kids = await listChildren(HUB);
  const govH2 = kids.find(b => b.type === 'heading_2' && skinny(b).text === manifest.governance.h2);

  if (!govH2) {
    console.log('❌ Governance H2 missing; add it manually before normalizing');
    console.log(`   Expected: "${manifest.governance.h2}"`);
    process.exit(2);
  }
  
  console.log(`✅ Governance H2 found: "${manifest.governance.h2}"\n`);
  
  const govKids = await listChildren(govH2.id);
  console.log(`📄 Governance section has ${govKids.length} child blocks\n`);

  // Collect link_to_page blocks (bookmarks or link_to_page show different types; we check text too)
  const items = govKids.filter(b => 
    ['link_to_page', 'bookmark', 'paragraph'].includes(b.type)
  );
  const byText = new Map(items.map(b => [skinny(b).text, b]));

  const plan = [];
  const missing = [];
  
  console.log('🔍 Checking expected items...\n');
  for (const want of manifest.governance.order) {
    if (!byText.has(want)) {
      plan.push({ op: 'missing', item: want });
      missing.push(want);
      console.log(`❌ Missing: "${want}"`);
    } else {
      console.log(`✅ Found: "${want}"`);
    }
  }
  
  console.log('\n' + '='.repeat(60));
  if (plan.length) {
    console.log('📝 Governance plan (missing items):');
    missing.forEach((item, i) => console.log(`   ${i + 1}. ${item}`));
    
    if (APPLY) {
      console.log('\n⚠️  Not auto-creating Governance links (needs human to pick correct pages)');
      console.log('💡 TIP: Add these links manually in Notion, then re-run QA');
    } else {
      console.log(`\n💡 ${missing.length} item(s) need to be added manually`);
    }
  } else {
    console.log('✅ Governance contains all expected items');
    console.log('   (Order verification requires manual check in Notion)');
  }
  console.log('='.repeat(60));
  
  if (plan.length && !APPLY) {
    process.exit(0);
  }
  
} catch (error) {
  console.error('\n❌ Normalize Governance failed:', error.message);
  if (error.code) console.error(`   Code: ${error.code}`);
  process.exit(1);
}
