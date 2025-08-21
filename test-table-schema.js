import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTableSchema() {
  try {
    console.log('🔍 Checking youtube_api_keys table schema...');
    
    // Try to get one record to see the structure
    const { data: sampleRecord, error: sampleError } = await supabase
      .from('youtube_api_keys')
      .select('*')
      .limit(1);
    
    if (sampleError) {
      console.error('❌ Error accessing youtube_api_keys:', sampleError.message);
      return;
    }
    
    if (sampleRecord && sampleRecord.length > 0) {
      console.log('📋 Table schema (from sample record):');
      const record = sampleRecord[0];
      Object.keys(record).forEach(key => {
        console.log(`  - ${key}: ${typeof record[key]} (${record[key]})`);
      });
    } else {
      console.log('⚠️ No records found in youtube_api_keys table');
    }
    
    // Try different column names
    console.log('\n🔧 Testing different column names...');
    
    // Test with 'status' column
    try {
      const { data: statusTest, error: statusError } = await supabase
        .from('youtube_api_keys')
        .select('id, api_key, status')
        .limit(1);
      
      if (statusError) {
        console.log('❌ No "status" column:', statusError.message);
      } else {
        console.log('✅ "status" column exists');
      }
    } catch (err) {
      console.log('❌ Error testing "status" column:', err.message);
    }
    
    // Test with 'active' column
    try {
      const { data: activeTest, error: activeError } = await supabase
        .from('youtube_api_keys')
        .select('id, api_key, active')
        .limit(1);
      
      if (activeError) {
        console.log('❌ No "active" column:', activeError.message);
      } else {
        console.log('✅ "active" column exists');
      }
    } catch (err) {
      console.log('❌ Error testing "active" column:', err.message);
    }
    
    // Test with 'enabled' column
    try {
      const { data: enabledTest, error: enabledError } = await supabase
        .from('youtube_api_keys')
        .select('id, api_key, enabled')
        .limit(1);
      
      if (enabledError) {
        console.log('❌ No "enabled" column:', enabledError.message);
      } else {
        console.log('✅ "enabled" column exists');
      }
    } catch (err) {
      console.log('❌ Error testing "enabled" column:', err.message);
    }
    
    // Test with 'is_enabled' column
    try {
      const { data: isEnabledTest, error: isEnabledError } = await supabase
        .from('youtube_api_keys')
        .select('id, api_key, is_enabled')
        .limit(1);
      
      if (isEnabledError) {
        console.log('❌ No "is_enabled" column:', isEnabledError.message);
      } else {
        console.log('✅ "is_enabled" column exists');
      }
    } catch (err) {
      console.log('❌ Error testing "is_enabled" column:', err.message);
    }
    
    // Test with 'valid' column
    try {
      const { data: validTest, error: validError } = await supabase
        .from('youtube_api_keys')
        .select('id, api_key, valid')
        .limit(1);
      
      if (validError) {
        console.log('❌ No "valid" column:', validError.message);
      } else {
        console.log('✅ "valid" column exists');
      }
    } catch (err) {
      console.log('❌ Error testing "valid" column:', err.message);
    }
    
  } catch (error) {
    console.error('❌ Error in checkTableSchema:', error);
  }
}

checkTableSchema(); 