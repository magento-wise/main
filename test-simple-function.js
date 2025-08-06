// Test the approve_preview_simple function
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testSimpleFunction() {
  console.log('🧪 Testing approve_preview_simple function...');
  
  try {
    // Test with dummy data
    const { data, error } = await supabase.rpc('approve_preview_simple', {
      p_preview_id: '00000000-0000-0000-0000-000000000000',
      p_user_id: '00000000-0000-0000-0000-000000000000'
    });
    
    console.log('📋 Function call result:', { data, error });
    
    if (error) {
      console.error('❌ Function test failed:', error);
      
      // Check if function exists
      const { data: functions, error: functionsError } = await supabase
        .from('information_schema.routines')
        .select('routine_name')
        .eq('routine_schema', 'public')
        .like('routine_name', '%approve_preview_simple%');
      
      console.log('📋 Available simple functions:', functions);
      
    } else {
      console.log('✅ Function exists and can be called');
    }
    
  } catch (error) {
    console.error('❌ Test error:', error);
  }
}

testSimpleFunction(); 