#!/usr/bin/env node

/**
 * Database Migration Application Script
 * This script applies the final customer_id to user_id migration
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing required environment variables');
  console.error('VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applyMigration() {
  console.log('🚀 Starting database migration...');
  
  try {
    // Step 1: Apply the migration
    console.log('📝 Applying migration...');
    
    const { error } = await supabase.rpc('exec_sql', {
      sql: `
        -- Add user_id columns to all tables
        ALTER TABLE public.user_prompt_overrides 
        ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
        
        ALTER TABLE public.user_banner_settings 
        ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
        
        ALTER TABLE public.banner_generation_prompts 
        ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
        
        ALTER TABLE public.banner_analytics 
        ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
        
        ALTER TABLE public.processing_events 
        ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
        
        ALTER TABLE public.channel_preferences 
        ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
        
        ALTER TABLE public.historical_processing_log 
        ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
      `
    });

    if (error) {
      console.error('❌ Error adding user_id columns:', error);
      return;
    }

    console.log('✅ Added user_id columns to all tables');

    // Step 2: Populate user_id from customers table
    console.log('🔄 Populating user_id from customers table...');
    
    const tables = [
      'user_prompt_overrides',
      'user_banner_settings', 
      'banner_generation_prompts',
      'banner_analytics',
      'processing_events',
      'channel_preferences',
      'historical_processing_log'
    ];

    for (const table of tables) {
      const { error } = await supabase.rpc('exec_sql', {
        sql: `
          UPDATE public.${table} 
          SET user_id = (
            SELECT c.user_id 
            FROM public.customers c 
            WHERE c.id = ${table}.customer_id
            LIMIT 1
          )
          WHERE user_id IS NULL AND customer_id IS NOT NULL;
        `
      });

      if (error) {
        console.error(`❌ Error populating ${table}.user_id:`, error);
      } else {
        console.log(`✅ Populated user_id for ${table}`);
      }
    }

    // Step 3: Make user_id NOT NULL
    console.log('🔒 Making user_id NOT NULL...');
    
    for (const table of tables) {
      const { error } = await supabase.rpc('exec_sql', {
        sql: `ALTER TABLE public.${table} ALTER COLUMN user_id SET NOT NULL;`
      });

      if (error) {
        console.error(`❌ Error making ${table}.user_id NOT NULL:`, error);
      } else {
        console.log(`✅ Made ${table}.user_id NOT NULL`);
      }
    }

    // Step 4: Create indexes
    console.log('📊 Creating indexes...');
    
    for (const table of tables) {
      const { error } = await supabase.rpc('exec_sql', {
        sql: `CREATE INDEX IF NOT EXISTS idx_${table}_user_id ON public.${table}(user_id);`
      });

      if (error) {
        console.error(`❌ Error creating index for ${table}:`, error);
      } else {
        console.log(`✅ Created index for ${table}`);
      }
    }

    // Step 5: Verify migration
    console.log('🔍 Verifying migration...');
    
    const { data: verification, error: verifyError } = await supabase.rpc('verify_user_id_migration');
    
    if (verifyError) {
      console.error('❌ Error verifying migration:', verifyError);
    } else {
      console.log('📋 Migration verification results:');
      console.table(verification);
    }

    console.log('✅ Database migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run the migration
applyMigration(); 