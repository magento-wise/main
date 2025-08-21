#!/usr/bin/env node

/**
 * Script to update all user_id references to user_id in the codebase
 * This script will help standardize the codebase after the database migration
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Files to update (relative to project root)
const filesToUpdate = [
  // Pages
  'src/pages/SmartYouTubeRecommendations.tsx',
  'src/pages/ChannelRecommendationsNew.tsx',
  'src/pages/WebsiteAnalysis.tsx',
  'src/pages/SystemMonitor.tsx',
  'src/pages/Dashboard.tsx',
  'src/pages/YouTubeScanControl.tsx',
  'src/pages/AuthorityDashboard.tsx',
  'src/pages/DevDebugDashboard.tsx',
  'src/pages/admin/Users.tsx',
  'src/pages/ArticleCountInvestigation.tsx',
  'src/pages/admin/ApprovedArticlesBackup.tsx',
  
  // Components
  'src/components/NewSuggestionsTab.tsx',
  'src/components/system-monitor/ArticlesTab.tsx',
  'src/components/customer/UsageDashboardWidget.tsx',
  'src/components/customer/UsageProgressBar.tsx',
  'src/components/debug/BannerGenerationDebug.tsx',
  'src/components/debug/PipelineStageIndicator.tsx',
  'src/components/debug/ArticlePipelineDebugTable.tsx',
  'src/components/debug/ProcessingIndicator.tsx',
  'src/components/debug/ManualArticleGenerator.tsx',
  'src/components/debug/NewSuggestionsDiagnostic.tsx',
  'src/components/customer/UsageLimitsManager.tsx',
  'src/components/debug/BackgroundJobIndicator.tsx',
  'src/components/debug/YouTubeChannelMonitoringTable.tsx',
  'src/components/debug/CustomerArticleSummary.tsx',
  
  // Services
  'src/services/UnifiedYouTubeKeyDetector.ts',
  'src/services/CorrectedBannerService.ts',
  'src/services/YouTubeChannelService.ts',
  'src/services/ArticlePublishingService.ts',
  'src/services/AutomaticBannerService.ts',
  'src/services/ArticlePreviewService.ts',
  'src/services/directApiGeneration.ts',
  
  // Hooks
  'src/hooks/useWordPressPublishing.tsx',
  'src/hooks/useRealTimeWorkflowUpdates.tsx',
  'src/hooks/useBillingPlan.tsx',
  'src/hooks/useRealtimeData.tsx',
  'src/hooks/useContentWorkflowData.tsx',
  'src/hooks/useBannerPrompts.ts',
  'src/components/support/useSupportTicketSubmission.ts',
  'src/hooks/admin/useProcessingQueue.ts',
  'src/hooks/useCustomInstructions.ts',
  'src/hooks/useChannelAvatarExtraction.ts',
  'src/hooks/useRealProcessingStatus.ts',
  'src/hooks/useUserWorkflowData.ts',
  
  // Edge Functions
  'supabase/functions/lightweight-youtube-scanner/index.ts'
];

// Patterns to replace
const replacements = [
  // Database queries
  { from: /\.eq\('user_id', customer\.id\)/g, to: ".eq('user_id', user.id)" },
  { from: /\.eq\('user_id', customerId\)/g, to: ".eq('user_id', userId)" },
  { from: /\.eq\('user_id', customerData\.id\)/g, to: ".eq('user_id', userData.id)" },
  { from: /\.eq\('user_id', user\.id\)/g, to: ".eq('user_id', user.id)" },
  { from: /\.eq\('user_id', userData\.id\)/g, to: ".eq('user_id', userData.id)" },
  
  // Object properties
  { from: /user_id: customer\.id/g, to: "user_id: user.id" },
  { from: /user_id: customerId/g, to: "user_id: userId" },
  { from: /user_id: customerData\.id/g, to: "user_id: userData.id" },
  { from: /user_id: user\.id/g, to: "user_id: user.id" },
  { from: /user_id: userData\.id/g, to: "user_id: userData.id" },
  { from: /user_id: article\.user_id/g, to: "user_id: article.user_id" },
  
  // Type definitions
  { from: /user_id: string/g, to: "user_id: string" },
  { from: /user_id: string \| null/g, to: "user_id: string | null" },
  { from: /user_id\?: string/g, to: "user_id?: string" },
  { from: /user_id\?: string \| null/g, to: "user_id?: string | null" },
  
  // Variable names
  { from: /customerId/g, to: "userId" },
  { from: /user_id/g, to: "user_id" },
  
  // Comments
  { from: /\/\/ user_id/g, to: "// user_id" },
  { from: /\/\* user_id \*\//g, to: "/* user_id */" },
  
  // Filter strings
  { from: /filter: `user_id=eq\.\${customerId}`/g, to: "filter: `user_id=eq.${userId}`" },
  { from: /filter: `user_id=in\.\(\${user\.id\}\)`/g, to: "filter: `user_id=in.(${user.id})`" },
  
  // Function parameters
  { from: /p_user_id uuid/g, to: "p_user_id uuid" },
  { from: /user_id_var UUID/g, to: "user_id_var UUID" },
  
  // SQL references
  { from: /NEW\.user_id/g, to: "NEW.user_id" },
  { from: /user_id_var/g, to: "user_id_var" },
  
  // Array destructuring
  { from: /user_id,/g, to: "user_id," },
  
  // Template literals
  { from: /\$\{channel\.user_id\}/g, to: "${channel.user_id}" },
  { from: /\$\{article\.user_id\}/g, to: "${article.user_id}" },
  
  // Object keys in queries
  { from: /customers!youtube_channels_user_id_fkey/g, to: "customers!youtube_channels_user_id_fkey" },
  
  // Console logs
  { from: /console\.log\('.*user_id.*'/g, to: (match) => match.replace(/user_id/g, 'user_id') },
  
  // Error messages
  { from: /'Missing user_id/g, to: "'Missing user_id" },
  { from: /'Article.*has null user_id'/g, to: "'Article has null user_id'" },
  
  // Index names
  { from: /idx_.*_user_id/g, to: (match) => match.replace(/_user_id/g, '_user_id') },
  
  // Foreign key names
  { from: /_user_id_fkey/g, to: "_user_id_fkey" }
];

// Function to update a single file
function updateFile(filePath) {
  try {
    const fullPath = path.join(process.cwd(), filePath);
    
    if (!fs.existsSync(fullPath)) {
      console.log(`⚠️  File not found: ${filePath}`);
      return false;
    }
    
    let content = fs.readFileSync(fullPath, 'utf8');
    let originalContent = content;
    let changesMade = false;
    
    // Apply all replacements
    replacements.forEach(({ from, to }) => {
      const newContent = content.replace(from, to);
      if (newContent !== content) {
        content = newContent;
        changesMade = true;
      }
    });
    
    if (changesMade) {
      fs.writeFileSync(fullPath, content, 'utf8');
      console.log(`✅ Updated: ${filePath}`);
      return true;
    } else {
      console.log(`⏭️  No changes needed: ${filePath}`);
      return false;
    }
    
  } catch (error) {
    console.error(`❌ Error updating ${filePath}:`, error.message);
    return false;
  }
}

// Function to update all files
function updateAllFiles() {
  console.log('🔄 Starting user_id to user_id conversion...\n');
  
  let updatedCount = 0;
  let totalFiles = filesToUpdate.length;
  
  filesToUpdate.forEach((filePath) => {
    if (updateFile(filePath)) {
      updatedCount++;
    }
  });
  
  console.log(`\n📊 Summary:`);
  console.log(`   Total files processed: ${totalFiles}`);
  console.log(`   Files updated: ${updatedCount}`);
  console.log(`   Files unchanged: ${totalFiles - updatedCount}`);
  
  if (updatedCount > 0) {
    console.log('\n🎉 Conversion completed successfully!');
    console.log('💡 Next steps:');
    console.log('   1. Review the changes manually');
    console.log('   2. Test the application thoroughly');
    console.log('   3. Apply the database migration');
    console.log('   4. Update any remaining references manually');
  } else {
    console.log('\nℹ️  No files were updated. All files may already be using user_id.');
  }
}

// Function to show what would be changed (dry run)
function dryRun() {
  console.log('🔍 Dry run - showing what would be changed...\n');
  
  filesToUpdate.forEach((filePath) => {
    try {
      const fullPath = path.join(process.cwd(), filePath);
      
      if (!fs.existsSync(fullPath)) {
        console.log(`⚠️  File not found: ${filePath}`);
        return;
      }
      
      let content = fs.readFileSync(fullPath, 'utf8');
      let hasChanges = false;
      
      // Check if any replacements would be made
      replacements.forEach(({ from }) => {
        if (from.test(content)) {
          hasChanges = true;
        }
      });
      
      if (hasChanges) {
        console.log(`📝 Would update: ${filePath}`);
      } else {
        console.log(`⏭️  No changes needed: ${filePath}`);
      }
      
    } catch (error) {
      console.error(`❌ Error reading ${filePath}:`, error.message);
    }
  });
}

// Main execution
const args = process.argv.slice(2);

if (args.includes('--dry-run') || args.includes('-d')) {
  dryRun();
} else if (args.includes('--help') || args.includes('-h')) {
  console.log(`
Usage: node update-customer-id-to-user-id.js [options]

Options:
  --dry-run, -d    Show what would be changed without making changes
  --help, -h       Show this help message

This script updates all user_id references to user_id in the codebase
to match the database standardization migration.
  `);
} else {
  updateAllFiles();
} 