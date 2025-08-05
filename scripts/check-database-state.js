#!/usr/bin/env node

/**
 * Database State Diagnostic Script
 * This script checks the current state of the database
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

async function checkDatabaseState() {
  console.log('🔍 Checking database state...\n');
  
  try {
    // Check customers table
    console.log('📊 Checking customers table...');
    const { data: customers, error: customersError } = await supabase
      .from('customers')
      .select('id, user_id, email, full_name, created_at')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (customersError) {
      console.error('❌ Error fetching customers:', customersError);
    } else {
      console.log(`✅ Found ${customers?.length || 0} customers`);
      if (customers && customers.length > 0) {
        console.log('📋 Sample customers:');
        customers.forEach(customer => {
          console.log(`  - ID: ${customer.id}, User ID: ${customer.user_id}, Email: ${customer.email}`);
        });
      }
    }

    // Check youtube_channels table
    console.log('\n📊 Checking youtube_channels table...');
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('id, channel_name, customer_id, user_id, created_at')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (channelsError) {
      console.error('❌ Error fetching channels:', channelsError);
    } else {
      console.log(`✅ Found ${channels?.length || 0} channels`);
      if (channels && channels.length > 0) {
        console.log('📋 Sample channels:');
        channels.forEach(channel => {
          console.log(`  - ID: ${channel.id}, Name: ${channel.channel_name}, Customer ID: ${channel.customer_id}, User ID: ${channel.user_id}`);
        });
      }
    }

    // Check articles table
    console.log('\n📊 Checking articles table...');
    const { data: articles, error: articlesError } = await supabase
      .from('articles')
      .select('id, title, customer_id, user_id, created_at')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (articlesError) {
      console.error('❌ Error fetching articles:', articlesError);
    } else {
      console.log(`✅ Found ${articles?.length || 0} articles`);
      if (articles && articles.length > 0) {
        console.log('📋 Sample articles:');
        articles.forEach(article => {
          console.log(`  - ID: ${article.id}, Title: ${article.title}, Customer ID: ${article.customer_id}, User ID: ${article.user_id}`);
        });
      }
    }

    // Check article_previews table
    console.log('\n📊 Checking article_previews table...');
    const { data: previews, error: previewsError } = await supabase
      .from('article_previews')
      .select('id, suggested_title, customer_id, user_id, created_at')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (previewsError) {
      console.error('❌ Error fetching previews:', previewsError);
    } else {
      console.log(`✅ Found ${previews?.length || 0} previews`);
      if (previews && previews.length > 0) {
        console.log('📋 Sample previews:');
        previews.forEach(preview => {
          console.log(`  - ID: ${preview.id}, Title: ${preview.suggested_title}, Customer ID: ${preview.customer_id}, User ID: ${preview.user_id}`);
        });
      }
    }

    // Check table structure
    console.log('\n🔍 Checking table structure...');
    const tables = ['customers', 'youtube_channels', 'articles', 'article_previews'];
    
    for (const table of tables) {
      const { data: columns, error: columnsError } = await supabase.rpc('exec_sql', {
        sql: `
          SELECT column_name, data_type, is_nullable 
          FROM information_schema.columns 
          WHERE table_name = '${table}' 
          AND table_schema = 'public'
          ORDER BY ordinal_position;
        `
      });
      
      if (columnsError) {
        console.error(`❌ Error checking ${table} structure:`, columnsError);
      } else {
        console.log(`📋 ${table} table structure:`);
        columns?.forEach(col => {
          console.log(`  - ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
        });
      }
    }

    console.log('\n✅ Database state check completed!');

  } catch (error) {
    console.error('❌ Database check failed:', error);
    process.exit(1);
  }
}

// Run the diagnostic
checkDatabaseState(); 