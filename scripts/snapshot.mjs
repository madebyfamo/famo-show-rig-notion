#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { HUB, listChildren, skinny } from './notion-helpers.mjs';

const SNAPSHOTS_DIR = 'snapshots';

// Create snapshots directory if it doesn't exist
if (!fs.existsSync(SNAPSHOTS_DIR)) {
  fs.mkdirSync(SNAPSHOTS_DIR, { recursive: true });
}

// Recursive snapshot of all blocks
async function snapshotBlock(blockId, depth = 0) {
  try {
    const children = await listChildren(blockId);
    const snapshot = [];
    
    for (const block of children) {
      const info = skinny(block);
      const node = {
        id: info.id,
        type: info.type,
        text: info.text,
        archived: info.archived,
        has_children: info.has_children,
        depth
      };
      
      // Recursively snapshot children if they exist
      if (block.has_children) {
        try {
          node.children = await snapshotBlock(block.id, depth + 1);
        } catch (err) {
          console.warn(`⚠️  Could not snapshot children of ${info.type} "${info.text}"`);
          node.children = [];
        }
      }
      
      snapshot.push(node);
    }
    
    return snapshot;
  } catch (error) {
    console.error(`❌ Error snapshotting block ${blockId}:`, error.message);
    return [];
  }
}

try {
  console.log('📸 Creating Hub snapshot...\n');
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const filename = `hub-snapshot-${timestamp}.json`;
  const filepath = path.join(SNAPSHOTS_DIR, filename);
  
  const snapshot = {
    timestamp: new Date().toISOString(),
    hubId: HUB,
    structure: await snapshotBlock(HUB)
  };
  
  fs.writeFileSync(filepath, JSON.stringify(snapshot, null, 2));
  
  const stats = {
    totalBlocks: 0,
    byType: {}
  };
  
  function countBlocks(nodes) {
    for (const node of nodes) {
      stats.totalBlocks++;
      stats.byType[node.type] = (stats.byType[node.type] || 0) + 1;
      if (node.children) countBlocks(node.children);
    }
  }
  countBlocks(snapshot.structure);
  
  console.log('✅ Snapshot created successfully!\n');
  console.log(`📁 File: ${filepath}`);
  console.log(`📊 Total blocks: ${stats.totalBlocks}`);
  console.log(`📋 Block types:`, stats.byType);
  console.log(`\nSNAPSHOT=${filepath}`);
  
} catch (error) {
  console.error('❌ Snapshot failed:', error.message);
  if (error.code) console.error(`   Code: ${error.code}`);
  process.exit(1);
}
