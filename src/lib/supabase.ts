import { createClient } from '@supabase/supabase-js'

// Temporary switch for when remote project is inactive
const USE_LOCAL_SUPABASE = false; // Set to true to use local development

const supabaseUrl = USE_LOCAL_SUPABASE 
  ? 'http://127.0.0.1:54321'  // Local development
  : 'https://kwouztrxlpqynyzsxutq.supabase.co'; // Remote production

const supabaseAnonKey = USE_LOCAL_SUPABASE
  ? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' // Local anon key
  : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY'; // Remote anon key

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Log which environment we're using
console.log(`🔧 Using ${USE_LOCAL_SUPABASE ? 'LOCAL' : 'REMOTE'} Supabase environment`);
console.log(`🔧 Supabase URL: ${supabaseUrl}`); 