
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

// Create Supabase client with service role key for admin operations
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  let payload: any;
  
  try {
    const body = await req.text();
    console.log('🔍 Raw request body:', body);
    
    try {
      payload = JSON.parse(body);
    } catch (parseError) {
      console.error('❌ Failed to parse JSON:', parseError);
      // For auth hooks, always return success to prevent auth blocking
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }
    
    console.log('🔍 Parsed payload structure:', JSON.stringify(payload, null, 2));
    
    // Handle auth hook - MUST return success to prevent auth blocking
    if (payload.type === 'INSERT' && payload.table === 'auth.users') {
      console.log('🔍 Auth hook detected for new user');
      
      // Extract user information
      const user = payload.record;
      if (user && user.email) {
        console.log('📧 Sending welcome email to:', user.email);
        
        // Send welcome email asynchronously (don't block auth)
        resend.emails.send({
          from: `AuthorityRank <noreply@authorityrank.app>`,
          to: [user.email],
          subject: "Welcome to AuthorityRank!",
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <title>Welcome to AuthorityRank</title>
            </head>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to AuthorityRank!</h1>
              </div>
              
              <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <h2 style="color: #333; margin-top: 0;">Welcome to AuthorityRank!</h2>
                
                <p>Hello,</p>
                
                <p>Thank you for joining AuthorityRank! Your account has been created successfully.</p>
                
                <div style="text-align: center; margin: 30px 0;">
                  <a href="https://34d8a2b9-3de9-4b29-818e-992520375927.lovableproject.com/" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Get Started</a>
                </div>
                
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                
                <p style="color: #666; font-size: 14px;">
                  Best regards,<br>
                  The AuthorityRank Team<br>
                  <a href="mailto:support@authorityrank.app" style="color: #667eea;">support@authorityrank.app</a>
                </p>
              </div>
            </body>
            </html>
          `,
        }).catch(emailError => {
          console.error('❌ Failed to send welcome email:', emailError);
        });
      }
      
      // Always return success for auth hooks to prevent blocking
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }
    
    // Handle other webhook types
    let email: string;
    let emailActionType: string;
    let tokenHash: string;
    let redirectTo: string;
    let siteUrl: string;
    
    // Extract email information from various payload structures
    if (payload.user) {
      email = payload.user.email || '';
      emailActionType = payload.user.email_action_type || 'signup';
      tokenHash = payload.user.token_hash || '';
      redirectTo = payload.user.redirect_to || '';
      siteUrl = payload.user.site_url || 'https://authorityrank.app';
    } else if (payload.record) {
      email = payload.record.email || '';
      emailActionType = payload.record.auth_code_type || 'signup';
      tokenHash = payload.record.code_challenge || '';
      redirectTo = payload.record.redirect_to || '';
      siteUrl = payload.record.site_url || 'https://authorityrank.app';
    } else {
      console.error('❌ Unknown payload structure:', payload);
      email = payload.email || '';
      emailActionType = 'signup';
      tokenHash = payload.token_hash || '';
      redirectTo = payload.redirect_to || '';
      siteUrl = payload.site_url || 'https://authorityrank.app';
    }
    
    // Override URLs to use the correct environment
    siteUrl = 'https://34d8a2b9-3de9-4b29-818e-992520375927.lovableproject.com';
    if (!redirectTo) {
      redirectTo = 'https://34d8a2b9-3de9-4b29-818e-992520375927.lovableproject.com/';
    }
    
    console.log('🔍 Extracted values:', { email, emailActionType, tokenHash, redirectTo, siteUrl });
    
    if (!email) {
      console.error('❌ No email found in payload');
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }
    
    console.log('📧 Processing email for:', email);
    console.log('📧 Email action type:', emailActionType);
    
    // Get sender email from configuration
    const { data: emailConfig, error: configError } = await supabase
      .from('email_configuration')
      .select('setting_value')
      .eq('setting_key', 'sender_email')
      .single();

    if (configError) {
      console.error('Error fetching email config:', configError);
    }
    
    const senderEmail = emailConfig?.setting_value || 'noreply@authorityrank.app';
    
    let subject = "";
    let htmlContent = "";

    if (emailActionType === 'recovery') {
      subject = "Reset Your Password - AuthorityRank";
      const resetUrl = `${siteUrl}/auth/v1/verify?token=${tokenHash}&type=recovery&redirect_to=${redirectTo}`;
      
      htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Reset Your Password</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px;">Reset Your Password</h1>
          </div>
          
          <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin-top: 0;">Password Reset Request</h2>
            
            <p>Hello,</p>
            
            <p>We received a request to reset your password for your AuthorityRank account. If you didn't make this request, you can safely ignore this email.</p>
            
            <p>To reset your password, click the button below:</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Reset Password</a>
            </div>
            
            <p>Or copy and paste this link into your browser:</p>
            <p style="background: #f5f5f5; padding: 10px; border-radius: 5px; word-break: break-all; font-size: 14px;">${resetUrl}</p>
            
            <p><strong>This link will expire in 24 hours for security reasons.</strong></p>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            
            <p style="color: #666; font-size: 14px;">
              If you're having trouble clicking the button, copy and paste the URL above into your web browser.
            </p>
            
            <p style="color: #666; font-size: 14px;">
              Best regards,<br>
              The AuthorityRank Team<br>
              <a href="mailto:support@authorityrank.app" style="color: #667eea;">support@authorityrank.app</a>
            </p>
          </div>
        </body>
        </html>
      `;
    } else {
      // Default handling for other email types
      subject = "AuthorityRank - Action Required";
      const actionUrl = tokenHash ? 
        `${siteUrl}/auth/v1/verify?token=${tokenHash}&type=${emailActionType}&redirect_to=${redirectTo}` : 
        `${siteUrl}/auth`;
      
      htmlContent = `
        <h1>AuthorityRank</h1>
        <p>Please use the following link to complete your request:</p>
        <p><a href="${actionUrl}">Click here</a></p>
        <p>Best regards,<br>The AuthorityRank Team</p>
      `;
    }

    const emailResponse = await resend.emails.send({
      from: `AuthorityRank <${senderEmail}>`,
      to: [email],
      subject,
      html: htmlContent,
    });

    console.log("Auth email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error sending auth email:", error);
    
    // Always return success for auth-related requests to prevent blocking
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
};

serve(handler);
