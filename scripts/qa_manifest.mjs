import fs from 'node:fs';
import { HUB, listChildren, skinny } from './notion-helpers.mjs';

const manifest = JSON.parse(fs.readFileSync('hub.manifest.json', 'utf8'));

function textOf(b) { return skinny(b).text; }

function assertOne(label, arr) {
  if (arr.length !== 1) return `${label}: expected 1, found ${arr.length}`;
  return null;
}

const errors = [];
const warns = [];

console.log('🔍 Running Manifest QA...\n');

try {
  const kids = await listChildren(HUB);
  console.log(`📄 Hub has ${kids.length} top-level blocks (excluding archived)\n`);

  // Canon H2
  const canonH2 = kids.filter(k => k.type === 'heading_2' && textOf(k) === manifest.canon.h2);
  let e = assertOne('Canon H2', canonH2);
  if (e) {
    errors.push(e);
    console.log(`❌ ${e}`);
  } else {
    console.log(`✅ Canon H2 found: "${manifest.canon.h2}"`);
  }
  const canon = canonH2[0];

  // Adjustables H2
  const adjH2 = kids.filter(k => k.type === 'heading_2' && textOf(k) === manifest.adjustables.h2);
  e = assertOne('Adjustables H2', adjH2);
  if (e) {
    errors.push(e);
    console.log(`❌ ${e}`);
  } else {
    console.log(`✅ Adjustables H2 found: "${manifest.adjustables.h2}"`);
  }

  // Governance H2
  const govH2 = kids.filter(k => k.type === 'heading_2' && textOf(k) === manifest.governance.h2);
  e = assertOne('Governance H2', govH2);
  if (e) {
    errors.push(e);
    console.log(`❌ ${e}`);
  } else {
    console.log(`✅ Governance H2 found: "${manifest.governance.h2}"`);
  }

  // Quick Links H3 under Canon (deep scan)
  async function deepScan(id, want) {
    const stack = [id];
    const hits = [];
    const visited = new Set();
    
    while (stack.length) {
      const cur = stack.pop();
      if (visited.has(cur)) continue;
      visited.add(cur);
      
      const cs = await listChildren(cur);
      for (const b of cs) {
        const blockText = textOf(b);
        // Skip archive toggles to avoid scanning archived content
        if (b.type === 'toggle' && blockText.toLowerCase().includes('archive')) {
          continue;
        }
        if (b.type === 'heading_3' && blockText === want) {
          hits.push(b);
        }
        if (b.has_children) {
          stack.push(b.id);
        }
      }
    }
    return hits;
  }

  if (!canon) {
    errors.push('Quick Links: Canon H2 missing; cannot verify');
    console.log('❌ Quick Links: Canon H2 missing; cannot verify');
  } else {
    console.log(`\n🔎 Deep scanning Canon for Quick Links H3...`);
    const qlH3s = await deepScan(canon.id, manifest.canon.quickLinksH3);
    if (qlH3s.length !== 1) {
      errors.push(`Quick Links H3 count = ${qlH3s.length} (expected 1)`);
      console.log(`❌ Quick Links H3 count = ${qlH3s.length} (expected 1)`);
    } else {
      console.log(`✅ Quick Links H3 found: "${manifest.canon.quickLinksH3}"`);
    }
  }

  // Report
  console.log('\n' + '='.repeat(60));
  if (errors.length) {
    console.log('❌ Manifest QA FAILED:');
    errors.forEach(x => console.log(`   • ${x}`));
    console.log('\n💡 TIP: Update hub.manifest.json to match your Hub structure');
    process.exit(2);
  }
  if (warns.length) {
    console.log('⚠️  Manifest QA warnings:');
    warns.forEach(x => console.log(`   • ${x}`));
  }
  console.log('✅ Manifest QA PASSED — Hub structure matches manifest');
  console.log('='.repeat(60));

} catch (error) {
  console.error('\n❌ Manifest QA ERROR:', error.message);
  if (error.code) console.error(`   Code: ${error.code}`);
  process.exit(1);
}
