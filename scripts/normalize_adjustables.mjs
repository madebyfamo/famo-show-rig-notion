import { HUB, listChildren, skinny, ensureHeading, ensureToggle } from './notion-helpers.mjs';
import fs from 'node:fs';

const manifest = JSON.parse(fs.readFileSync('hub.manifest.json', 'utf8'));
const APPLY = process.argv.includes('--apply');

const plan = [];

console.log(APPLY ? '🛠️  Normalizing Adjustables...\n' : '📋 Planning Adjustables normalization...\n');

try {
  const kids = await listChildren(HUB);
  let adj = kids.find(b => b.type === 'heading_2' && skinny(b).text === manifest.adjustables.h2);
  
  if (!adj) {
    plan.push({ op: 'create', what: 'Adjustables H2' });
    console.log('➕ Will create Adjustables H2');
    if (APPLY) {
      adj = await ensureHeading(HUB, 'heading_2', manifest.adjustables.h2);
      console.log('✅ Created Adjustables H2');
    }
  } else {
    console.log('✅ Adjustables H2 exists');
  }
  
  // Refresh to get latest
  const adjH2 = (await listChildren(HUB)).find(b => 
    b.type === 'heading_2' && skinny(b).text === manifest.adjustables.h2
  );
  
  if (!adjH2) {
    console.log('❌ Cannot proceed: Adjustables H2 not found');
    process.exit(2);
  }
  
  // Ensure Toggle
  const adjChildren = await listChildren(adjH2.id);
  let toggle = adjChildren.find(b => 
    b.type === 'toggle' && skinny(b).text === manifest.adjustables.toggle
  );
  
  if (!toggle) {
    plan.push({ op: 'create', what: `Toggle "${manifest.adjustables.toggle}"` });
    console.log(`➕ Will create Toggle: "${manifest.adjustables.toggle}"`);
    if (APPLY) {
      toggle = await ensureToggle(adjH2.id, manifest.adjustables.toggle);
      console.log('✅ Created Toggle');
    }
  } else {
    console.log('✅ Toggle exists');
  }
  
  // Ensure view placeholders (H3 labels)
  if (toggle) {
    const toggleKids = await listChildren(toggle.id);
    const existingH3 = new Map();
    for (const b of toggleKids) {
      if (b.type === 'heading_3') existingH3.set(skinny(b).text, b);
    }
    
    console.log(`\n📊 View placeholders: ${existingH3.size}/${manifest.adjustables.views.length}`);
    
    for (const viewName of manifest.adjustables.views) {
      if (!existingH3.has(viewName)) {
        plan.push({ op: 'create', what: `H3: ${viewName}` });
        console.log(`➕ Will create H3: "${viewName}"`);
        if (APPLY) {
          await ensureHeading(toggle.id, 'heading_3', viewName);
          console.log(`✅ Created H3: "${viewName}"`);
        }
      }
    }
  }
  
  console.log('\n' + '='.repeat(60));
  if (APPLY) {
    console.log('✅ Adjustables normalized successfully!');
    console.log(`   ${plan.length} changes applied`);
  } else {
    console.log('📋 Plan complete:');
    plan.forEach(p => console.log(`   • ${p.op}: ${p.what}`));
    if (plan.length) {
      console.log(`\n💡 Run with --apply to execute these changes`);
    } else {
      console.log('\n✅ No changes needed');
    }
  }
  console.log('='.repeat(60));
  
} catch (error) {
  console.error('\n❌ Normalize Adjustables failed:', error.message);
  if (error.code) console.error(`   Code: ${error.code}`);
  process.exit(1);
}
