
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://cdn.skypack.dev/@supabase/supabase-js@2.49.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { payment, amount, currency, plan_name, user_id } = await req.json();
    
    console.log('Processing Apple Pay payment for user:', user_id, 'amount:', amount);

    // Initialize Supabase client with service role key for database operations
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Process the Apple Pay payment token
    // This is where you would typically send the payment token to your payment processor
    console.log('Apple Pay payment token received:', payment.token ? 'Present' : 'Missing');
    
    // For demo purposes, we'll simulate successful payment processing
    // In production, you would:
    // 1. Send the payment token to your payment processor (Stripe, etc.)
    // 2. Verify the payment was successful
    // 3. Update the transaction record accordingly
    
    const paymentSuccessful = true; // This would come from your payment processor
    
    if (paymentSuccessful) {
      // Update the transaction status to completed
      const { error: updateError } = await supabase
        .from('transactions')
        .update({ 
          status: 'completed',
          apple_pay_transaction_id: payment.transactionIdentifier || crypto.randomUUID(),
          payment_method: 'apple_pay',
          plan_name: plan_name,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user_id)
        .eq('amount', amount)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(1);

      if (updateError) {
        console.error('Error updating transaction:', updateError);
        throw new Error('Failed to update transaction status');
      }

      console.log('Payment processed successfully for user:', user_id);
      
      return new Response(JSON.stringify({ 
        success: true,
        message: 'Payment processed successfully'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    } else {
      // Payment failed - update transaction status
      const { error: updateError } = await supabase
        .from('transactions')
        .update({ 
          status: 'failed',
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user_id)
        .eq('amount', amount)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(1);

      console.log('Payment failed for user:', user_id);
      
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Payment processing failed'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }
  } catch (error) {
    console.error('Apple Pay processing error:', error);
    return new Response(JSON.stringify({ 
      success: false,
      error: error.message 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
