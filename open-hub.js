#!/usr/bin/env node
import 'dotenv/config';
import { exec } from 'child_process';

const hubUrl = `https://www.notion.so/${process.env.HUB_PAGE_ID?.replace(/-/g, '')}`;

console.log('🚀 Opening FAMO Show Hub in browser...');
console.log(`   ${hubUrl}`);

exec(`open "${hubUrl}"`, (error) => {
  if (error) {
    console.error('❌ Could not open browser. Copy this URL:');
    console.log(hubUrl);
  } else {
    console.log('✅ Browser opened!');
  }
});
