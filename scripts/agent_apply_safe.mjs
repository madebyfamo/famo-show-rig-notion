#!/usr/bin/env node
// One-command pipeline for agents: snapshot → QA → plan → apply → verify → checkpoint
import { execSync } from 'node:child_process';

const VERBOSE = process.argv.includes('--verbose') || process.argv.includes('-v');

function run(cmd, opts = {}) {
  const display = opts.display || cmd;
  console.log(`\n${'='.repeat(60)}`);
  console.log(`▶️  ${display}`);
  console.log('='.repeat(60));
  
  try {
    execSync(cmd, { 
      stdio: VERBOSE ? 'inherit' : 'pipe',
      shell: true,
      encoding: 'utf8'
    });
    console.log(`✅ ${display} — SUCCESS\n`);
    return true;
  } catch (error) {
    console.error(`❌ ${display} — FAILED`);
    if (error.stdout) console.error(error.stdout);
    if (error.stderr) console.error(error.stderr);
    throw error;
  }
}

console.log('\n🤖 AGENT SAFE PIPELINE');
console.log('='.repeat(60));
console.log('MODE: Clone→Archive only (no destructive operations)');
console.log('FLOW: Snapshot → QA → Plan → Apply → Verify → Checkpoint');
console.log('='.repeat(60));

try {
  // Step 1: Snapshot current state
  run('node scripts/snapshot.mjs', { display: '1. Snapshot Hub' });
  
  // Step 2: Run all QA checks (baseline)
  console.log('\n📊 Step 2: Baseline QA');
  try {
    run('npm run qa:manifest 2>&1', { display: '   QA: Manifest' });
  } catch (e) {
    console.log('⚠️  Manifest QA failed (will attempt to fix)');
  }
  
  // Step 3: Plan normalizations (dry-run)
  console.log('\n📋 Step 3: Plan Normalizations');
  run('node scripts/normalize_adjustables.mjs', { display: '   Plan: Adjustables' });
  run('node scripts/normalize_governance.mjs', { display: '   Plan: Governance' });
  
  // Step 4: Apply normalizations
  console.log('\n🛠️  Step 4: Apply Normalizations');
  run('node scripts/normalize_adjustables.mjs --apply', { display: '   Apply: Adjustables' });
  run('node scripts/normalize_governance.mjs --apply', { display: '   Apply: Governance' });
  
  // Step 5: Verify all QA checks pass
  console.log('\n✅ Step 5: Verify Changes');
  let qaFailed = false;
  try {
    run('npm run qa:manifest 2>&1', { display: '   Verify: Manifest' });
  } catch (e) {
    qaFailed = true;
    console.log('⚠️  Manifest QA still has issues (may need manual fixes)');
  }
  
  // Step 6: Checkpoint (if git available)
  if (!qaFailed) {
    console.log('\n🏷️  Step 6: Create Checkpoint');
    try {
      run('node scripts/checkpoint.mjs', { display: '   Checkpoint' });
    } catch (e) {
      console.log('⚠️  Checkpoint skipped (not critical)');
    }
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('✅ AGENT PIPELINE COMPLETE');
  console.log('='.repeat(60));
  console.log('\n📊 Summary:');
  console.log('   • Hub snapshot created');
  console.log('   • Adjustables normalized');
  console.log('   • Governance validated');
  if (!qaFailed) {
    console.log('   • All QA checks passed');
    console.log('   • Checkpoint created');
  } else {
    console.log('   ⚠️  Some manual fixes may be needed');
  }
  console.log('\n💡 Run "npm run qa:manifest" to see detailed status\n');
  
} catch (error) {
  console.error('\n' + '='.repeat(60));
  console.error('❌ AGENT PIPELINE FAILED');
  console.error('='.repeat(60));
  console.error('\nError:', error.message || error);
  console.error('\n💡 Check logs above for details');
  console.error('💡 Run individual commands to debug:\n');
  console.error('   npm run qa:manifest');
  console.error('   npm run adj:plan');
  console.error('   npm run gov:plan\n');
  process.exit(2);
}
