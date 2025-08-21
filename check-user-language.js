import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://your-project.supabase.co';
const supabaseKey = 'your-anon-key';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkUserLanguage() {
  try {
    console.log('🔍 Checking language settings for yacov@ygl.co.il...');
    
    // First, get the user ID
    const { data: userData, error: userError } = await supabase
      .from('auth.users')
      .select('id, email')
      .eq('email', 'yacov@ygl.co.il')
      .single();
    
    if (userError || !userData) {
      console.error('❌ User not found:', userError);
      return;
    }
    
    console.log('✅ Found user:', userData.email, 'ID:', userData.id);
    
    // Now get the customer record
    const { data: customerData, error: customerError } = await supabase
      .from('customers')
      .select('id, email, strategy_settings')
      .eq('user_id', userData.id)
      .single();
    
    if (customerError || !customerData) {
      console.error('❌ Customer record not found:', customerError);
      return;
    }
    
    console.log('✅ Found customer record:', customerData.email);
    console.log('📋 Strategy settings:', customerData.strategy_settings);
    
    const language = customerData.strategy_settings?.language;
    console.log('🌐 Language setting:', language);
    
    if (language) {
      console.log('✅ Language is set to:', language);
    } else {
      console.log('❌ No language setting found - using default English');
    }
    
  } catch (error) {
    console.error('❌ Error checking user language:', error);
  }
}

checkUserLanguage(); 