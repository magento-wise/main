// Manual trigger for processing queued articles
// Use this if articles are stuck in the queue

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://kwouztxlpqynyzxutq.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function processQueue() {
  console.log('🚀 Manually triggering queue processor...\n');
  
  try {
    const { data: result, error } = await supabase.functions.invoke('process-queued-articles', {
      body: {}
    });
    
    if (error) {
      console.error('❌ Error processing queue:', error);
    } else {
      console.log('✅ Queue processor result:', result);
    }
    
  } catch (error) {
    console.error('❌ Exception:', error);
  }
}

// Run the processor
processQueue();