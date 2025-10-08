#!/usr/bin/env node
/**
 * Validation script for AI-generated changes
 * Run this after making code changes to verify correctness
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const checks = {
  passed: [],
  warnings: [],
  errors: []
};

function pass(msg) {
  checks.passed.push(msg);
  console.log(`✅ ${msg}`);
}

function warn(msg) {
  checks.warnings.push(msg);
  console.log(`⚠️  ${msg}`);
}

function error(msg) {
  checks.errors.push(msg);
  console.log(`❌ ${msg}`);
}

console.log('🔍 Validating FAMO Show Rig codebase...\n');

// Check 1: Required files exist
console.log('📁 Checking required files...');
const requiredFiles = [
  'index.js',
  'package.json',
  '.env.template',
  'README.md',
  'AI-CONTEXT.md',
  'AI-PROMPTS.md',
  'types.d.ts'
];

for (const file of requiredFiles) {
  try {
    readFileSync(join(__dirname, file));
    pass(`File exists: ${file}`);
  } catch {
    error(`Missing file: ${file}`);
  }
}

// Check 2: Package.json scripts
console.log('\n📦 Checking package.json scripts...');
const pkg = JSON.parse(readFileSync(join(__dirname, 'package.json'), 'utf8'));
const requiredScripts = [
  'quicklinks', 'toc', 'reparent', 'props', 'run:all',
  'hub:intro', 'seed:piece', 'qa',
  'piece:new', 'pieces:batch', 'baseline:seed', 'capsule:seed', 'qa:share',
  'audit', 'stats', 'clean', 'help', 'open', 'docs:open'
];

for (const script of requiredScripts) {
  if (pkg.scripts[script]) {
    pass(`Script exists: ${script}`);
  } else {
    error(`Missing script: ${script}`);
  }
}

// Check 3: Index.js structure
console.log('\n🔧 Checking index.js structure...');
const indexContent = readFileSync(join(__dirname, 'index.js'), 'utf8');

const requiredFunctions = [
  'assertEnv',
  'notionWrite',
  'getPageInfo',
  'getDatabaseInfo',
  'bookmarkOrLink',
  'addQuickLinks',
  'addTOC',
  'reparentPages',
  'addContentPieceProps',
  'addHubIntro',
  'seedContentPiece',
  'qaReport',
  'auditWorkspace',
  'getContentStats',
  'cleanArchived',
  'parseArgs',
  'getDbProps',
  'hasProp',
  'propIf',
  'mergeProps',
  'contentPieceBodyBlocks',
  'cmdPieceNew',
  'cmdPiecesBatch',
  'cmdBaselineSeed',
  'cmdCapsuleSeed',
  'cmdQaShare',
  'run'
];

for (const fn of requiredFunctions) {
  if (indexContent.includes(`function ${fn}`) || indexContent.includes(`async function ${fn}`)) {
    pass(`Function exists: ${fn}()`);
  } else {
    error(`Missing function: ${fn}()`);
  }
}

// Check 4: Command routing in run()
console.log('\n🔀 Checking command routing...');
const commands = [
  'quicklinks', 'toc', 'reparent', 'props', 'run-all',
  'hub:intro', 'seed:piece', 'qa',
  'piece:new', 'pieces:batch', 'baseline:seed', 'capsule:seed', 'qa:share',
  'audit', 'stats', 'clean'
];

for (const cmd of commands) {
  if (indexContent.includes(`cmd === '${cmd}'`)) {
    pass(`Command routed: ${cmd}`);
  } else {
    error(`Command not routed: ${cmd}`);
  }
}

// Check 5: Error handling patterns
console.log('\n🛡️  Checking error handling...');
if (indexContent.includes('try {') && indexContent.includes('catch')) {
  pass('Error handling present (try-catch)');
} else {
  warn('No try-catch blocks found - ensure error handling exists');
}

if (indexContent.includes('?.')) {
  pass('Optional chaining used');
} else {
  warn('No optional chaining found - consider adding for safety');
}

// Check 6: JSDoc comments
console.log('\n📝 Checking documentation...');
const jsdocCount = (indexContent.match(/\/\*\*/g) || []).length;
if (jsdocCount >= requiredFunctions.length) {
  pass(`JSDoc comments found: ${jsdocCount}`);
} else {
  warn(`Only ${jsdocCount} JSDoc comments (expected ${requiredFunctions.length}+)`);
}

// Check 7: Console output style
console.log('\n💬 Checking console output style...');
if (indexContent.match(/console\.log\(['"`].[✅🚀📊🔍🧹⚙️📚📑🏗️]/)) {
  pass('Emoji usage in console output');
} else {
  warn('Consider adding emojis to console output');
}

// Check 8: Environment variable usage
console.log('\n🔐 Checking environment variables...');
const envVars = [
  'NOTION_TOKEN',
  'HUB_PAGE_ID',
  'OVERVIEW_PAGE_ID',
  'METRICS_PAGE_ID',
  'FILM_STUDY_PAGE_ID',
  'PLAYBOOK_DB_ID',
  'CONTENT_DB_ID',
  'CAPSULES_DB_ID'
];

for (const envVar of envVars) {
  if (indexContent.includes(envVar)) {
    pass(`Environment variable used: ${envVar}`);
  } else {
    warn(`Environment variable not used: ${envVar}`);
  }
}

// Summary
console.log('\n' + '='.repeat(50));
console.log('📋 VALIDATION SUMMARY\n');
console.log(`✅ Passed: ${checks.passed.length}`);
console.log(`⚠️  Warnings: ${checks.warnings.length}`);
console.log(`❌ Errors: ${checks.errors.length}`);
console.log('='.repeat(50));

if (checks.errors.length > 0) {
  console.log('\n🚨 Fix errors before deploying!');
  process.exit(1);
} else if (checks.warnings.length > 0) {
  console.log('\n💡 Consider addressing warnings for better quality.');
  process.exit(0);
} else {
  console.log('\n🎉 All checks passed! Code looks good.');
  process.exit(0);
}
