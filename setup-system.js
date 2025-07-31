import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enNpZCI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function setupSystem() {
  try {
    console.log('🔧 Setting up system with basic data...');
    
    // 1. Create a test customer for yacov@ygl.co.il
    console.log('\n📋 Creating test customer...');
    const testCustomer = {
      user_id: '65517b9b-945c-4a94-8f99-e6bc2f57f511', // This should be the actual user ID
      email: 'yacov@ygl.co.il',
      company_name: 'Test Company',
      plan: 'premium',
      status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .insert(testCustomer)
      .select()
      .single();
    
    if (customerError) {
      console.error('❌ Error creating customer:', customerError.message);
      return;
    }
    
    console.log('✅ Customer created:', customer.id);
    
    // 2. Create a test YouTube channel
    console.log('\n📺 Creating test YouTube channel...');
    const testChannel = {
      customer_id: customer.id,
      user_id: testCustomer.user_id,
      channel_id: 'UC_x5XG1OV2P6uZZ5FSM9Ttw', // Google Developers channel
      channel_name: 'Google Developers',
      channel_url: 'https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw',
      active_status: true,
      monitoring_enabled: true,
      monitoring_status: 'active',
      min_views_threshold: 1000,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    const { data: channel, error: channelError } = await supabase
      .from('youtube_channels')
      .insert(testChannel)
      .select()
      .single();
    
    if (channelError) {
      console.error('❌ Error creating channel:', channelError.message);
    } else {
      console.log('✅ YouTube channel created:', channel.id);
    }
    
    // 3. Create system controls
    console.log('\n⚙️ Creating system controls...');
    const systemControls = [
      {
        setting_key: 'youtube_min_duration_seconds',
        setting_value: '480',
        description: 'Minimum video duration in seconds (8 minutes)',
        created_at: new Date().toISOString()
      },
      {
        setting_key: 'youtube_max_duration_seconds',
        setting_value: '7200',
        description: 'Maximum video duration in seconds (2 hours)',
        created_at: new Date().toISOString()
      },
      {
        setting_key: 'youtube_exclude_shorts',
        setting_value: 'false',
        description: 'Whether to exclude YouTube Shorts',
        created_at: new Date().toISOString()
      },
      {
        setting_key: 'youtube_shorts_max_duration_seconds',
        setting_value: '60',
        description: 'Maximum duration for YouTube Shorts',
        created_at: new Date().toISOString()
      }
    ];
    
    const { error: controlsError } = await supabase
      .from('system_controls')
      .insert(systemControls);
    
    if (controlsError) {
      console.error('❌ Error creating system controls:', controlsError.message);
    } else {
      console.log('✅ System controls created');
    }
    
    // 4. Create owner config
    console.log('\n👑 Creating owner config...');
    const ownerConfig = {
      owner_user_id: testCustomer.user_id,
      owner_email: testCustomer.email,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    const { error: ownerError } = await supabase
      .from('owner_config')
      .insert(ownerConfig);
    
    if (ownerError) {
      console.error('❌ Error creating owner config:', ownerError.message);
    } else {
      console.log('✅ Owner config created');
    }
    
    console.log('\n🎉 System setup completed!');
    console.log('📋 Customer ID:', customer.id);
    console.log('👤 User ID:', testCustomer.user_id);
    console.log('📺 Channel ID:', channel?.id || 'Failed to create');
    
    console.log('\n⚠️ IMPORTANT: You still need to:');
    console.log('1. Add YouTube API keys to youtube_api_keys table');
    console.log('2. Add OpenAI API keys to user_api_keys table');
    console.log('3. Add more YouTube channels to monitor');
    console.log('4. Test the YouTube monitoring trigger');
    
  } catch (error) {
    console.error('❌ Error in setup:', error);
  }
}

setupSystem(); 