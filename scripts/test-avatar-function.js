#!/usr/bin/env node

/**
 * Test script for extract-channel-avatar function
 */

import { createClient } from '@supabase/supabase-js';

// Get environment variables
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing required environment variables');
  console.error('Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testAvatarFunction() {
  console.log('🧪 Testing extract-channel-avatar function...\n');
  
  try {
    // Test with a sample channel ID
    const testChannelId = 'UC_x5XG1OV2P6uZZ5FSM9Ttw'; // Google Developers channel
    const testCustomerId = 'test-user-id';
    
    console.log(`📤 Calling function with channelId: ${testChannelId}`);
    console.log(`📤 Calling function with customerId: ${testCustomerId}`);
    
    const { data, error } = await supabase.functions.invoke('extract-channel-avatar', {
      body: { 
        channelId: testChannelId, 
        customerId: testCustomerId 
      }
    });
    
    if (error) {
      console.error('❌ Function call failed:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
    } else {
      console.log('✅ Function call successful!');
      console.log('Response data:', JSON.stringify(data, null, 2));
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testAvatarFunction(); 