#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get command line arguments
const args = process.argv.slice(2);
const newTitle = args[0];
const issue = args[1];

if (!newTitle || !issue) {
  console.log('Usage: node scripts/update-version.js "NEW_TITLE" "ISSUE_DESCRIPTION"');
  console.log('Example: node scripts/update-version.js "DEVELOPER-2708-1" "Fix authentication bug"');
  process.exit(1);
}

const versionFile = path.join(__dirname, '../src/config/version.ts');

// Read current content
let content = fs.readFileSync(versionFile, 'utf8');

// Update the title and issue
content = content.replace(
  /title: "[^"]*"/,
  `title: "${newTitle}"`
);

content = content.replace(
  /currentIssue: "[^"]*"/,
  `currentIssue: "${issue}"`
);

// Update the lastUpdated timestamp
content = content.replace(
  /lastUpdated: "[^"]*"/,
  `lastUpdated: "${new Date().toISOString()}"`
);

// Write back to file
fs.writeFileSync(versionFile, content);

console.log(`✅ Updated version config:`);
console.log(`   Title: ${newTitle}`);
console.log(`   Issue: ${issue}`);
console.log(`   Updated: ${new Date().toISOString()}`); 