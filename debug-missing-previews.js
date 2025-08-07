// Debug script to find out why New Suggestions are missing
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://kwouztxlpqynyzxutq.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function debugPreviews() {
  console.log('🔍 Debugging Missing New Suggestions...\n');
  
  try {
    // Get current user (you'll need to be logged in)
    const { data: { user } } = await supabase.auth.getUser();
    console.log('👤 Current user:', user?.id || 'Not logged in');
    
    if (!user) {
      console.log('❌ Please log in first');
      return;
    }
    
    // Check total previews for this user
    console.log('\n📊 1. Total previews for user:');
    const { data: allPreviews, error: allError } = await supabase
      .from('article_previews')
      .select('id, suggested_title, created_at, processed_at, article_id')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    
    if (allError) {
      console.error('❌ Error fetching all previews:', allError);
    } else {
      console.log(`✅ Found ${allPreviews?.length || 0} total previews`);
      if (allPreviews && allPreviews.length > 0) {
        console.log('📋 Recent previews:');
        allPreviews.slice(0, 5).forEach((preview, index) => {
          console.log(`   ${index + 1}. ${preview.suggested_title}`);
          console.log(`      Created: ${new Date(preview.created_at).toLocaleString()}`);
          console.log(`      Processed: ${preview.processed_at || 'NULL'}`);
          console.log(`      Article ID: ${preview.article_id || 'NULL'}`);
          console.log('');
        });
      }
    }
    
    // Check what the current filter would return
    console.log('\n📊 2. Previews that would show (processed_at IS NULL AND article_id IS NULL):');
    const unprocessedPreviews = allPreviews?.filter(preview => {
      return !preview.processed_at && !preview.article_id;
    }) || [];
    
    console.log(`✅ Unprocessed previews: ${unprocessedPreviews.length}`);
    if (unprocessedPreviews.length > 0) {
      unprocessedPreviews.forEach((preview, index) => {
        console.log(`   ${index + 1}. ${preview.suggested_title}`);
      });
    }
    
    // Check if there are previews with old status field
    console.log('\n📊 3. Checking for old status field:');
    const { data: statusPreviews, error: statusError } = await supabase
      .from('article_previews')
      .select('id, suggested_title, status')
      .eq('user_id', user.id)
      .limit(5);
    
    if (statusError) {
      console.log('❌ Status field does not exist (expected after cleanup)');
    } else {
      console.log('✅ Status field still exists:');
      statusPreviews?.forEach(preview => {
        console.log(`   - ${preview.suggested_title}: status = ${preview.status}`);
      });
    }
    
    // Check table structure
    console.log('\n📊 4. Checking table structure...');
    const { data: columns, error: columnsError } = await supabase
      .from('information_schema.columns')
      .select('column_name, data_type, is_nullable')
      .eq('table_name', 'article_previews')
      .eq('table_schema', 'public');
    
    if (columnsError) {
      console.error('❌ Error checking table structure:', columnsError);
    } else {
      console.log('✅ Table columns:');
      columns?.forEach(col => {
        console.log(`   - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
      });
    }
    
  } catch (error) {
    console.error('❌ Debug failed:', error);
  }
}

debugPreviews();