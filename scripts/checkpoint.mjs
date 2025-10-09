#!/usr/bin/env node
import { execSync } from 'node:child_process';
import fs from 'node:fs';

try {
  // Check if we're in a git repo
  try {
    execSync('git rev-parse --git-dir', { stdio: 'ignore' });
  } catch {
    console.log('⚠️  Not a git repository, skipping checkpoint');
    process.exit(0);
  }
  
  // Check for uncommitted changes
  const status = execSync('git status --porcelain', { encoding: 'utf8' });
  
  if (!status.trim()) {
    console.log('✅ No changes to checkpoint');
    process.exit(0);
  }
  
  console.log('🏷️  Creating checkpoint...\n');
  
  // Get latest snapshot if exists
  let snapshotInfo = '';
  if (fs.existsSync('snapshots')) {
    const snapshots = fs.readdirSync('snapshots')
      .filter(f => f.startsWith('hub-snapshot-'))
      .sort()
      .reverse();
    if (snapshots.length > 0) {
      snapshotInfo = ` (snapshot: ${snapshots[0]})`;
    }
  }
  
  const timestamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const tag = `checkpoint-${new Date().toISOString().slice(0, 10)}-${Date.now()}`;
  
  // Stage all changes
  execSync('git add -A', { stdio: 'inherit' });
  
  // Commit with timestamp
  const message = `chore: Checkpoint ${timestamp}${snapshotInfo}`;
  execSync(`git commit -m "${message}"`, { stdio: 'inherit' });
  
  // Create annotated tag
  execSync(`git tag -a "${tag}" -m "Checkpoint: ${timestamp}"`, { stdio: 'inherit' });
  
  console.log(`\n✅ Checkpoint created: ${tag}`);
  console.log(`   Commit: ${message}`);
  
} catch (error) {
  console.error('❌ Checkpoint failed:', error.message);
  process.exit(1);
}
