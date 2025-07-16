import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { Webhook } from 'https://esm.sh/standardwebhooks@1.0.0';

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AuthEmailPayload {
  type: string;
  table: string;
  schema: string;
  record: {
    id: string;
    email: string;
    email_action_type: 'recovery' | 'signup' | 'invite' | 'magiclink';
    token_hash: string;
    redirect_to: string;
    site_url: string;
  };
  old_record: any;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Temporarily disable webhook validation for testing
    console.log('🔧 Webhook validation temporarily disabled for testing');
    
    const body = await req.text();
    console.log('🔍 Raw request body:', body);
    
    let payload: any;
    try {
      payload = JSON.parse(body);
    } catch (parseError) {
      console.error('❌ Failed to parse JSON:', parseError);
      return new Response(JSON.stringify({ error: "Invalid JSON payload" }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }
    
    console.log('🔍 Parsed payload structure:', JSON.stringify(payload, null, 2));
    
    // Handle different payload structures
    let email: string;
    let emailActionType: string;
    let tokenHash: string;
    let redirectTo: string;
    let siteUrl: string;
    
    if (payload.record) {
      // New webhook structure
      email = payload.record.email;
      emailActionType = payload.record.email_action_type;
      tokenHash = payload.record.token_hash;
      redirectTo = payload.record.redirect_to;
      siteUrl = payload.record.site_url;
    } else if (payload.user && payload.email_data) {
      // Old webhook structure
      email = payload.user.email;
      emailActionType = payload.email_data.email_action_type;
      tokenHash = payload.email_data.token_hash;
      redirectTo = payload.email_data.redirect_to;
      siteUrl = payload.email_data.site_url;
    } else {
      console.error('❌ Unknown payload structure:', payload);
      return new Response(JSON.stringify({ error: "Unknown payload structure" }), {
        status: 400,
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
    } else if (emailActionType === 'signup') {
      subject = "Welcome to AuthorityRank - Confirm Your Email";
      const confirmUrl = `${siteUrl}/auth/v1/verify?token=${tokenHash}&type=signup&redirect_to=${redirectTo}`;
      
      htmlContent = `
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
            <h2 style="color: #333; margin-top: 0;">Confirm Your Email Address</h2>
            
            <p>Hello,</p>
            
            <p>Thank you for joining AuthorityRank! To complete your registration, please confirm your email address by clicking the button below:</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${confirmUrl}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Confirm Email Address</a>
            </div>
            
            <p>Or copy and paste this link into your browser:</p>
            <p style="background: #f5f5f5; padding: 10px; border-radius: 5px; word-break: break-all; font-size: 14px;">${confirmUrl}</p>
            
            <p><strong>This link will expire in 24 hours for security reasons.</strong></p>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            
            <p style="color: #666; font-size: 14px;">
              If you didn't create an account with us, you can safely ignore this email.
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
      htmlContent = `
        <h1>AuthorityRank</h1>
        <p>Please use the following link to complete your request:</p>
        <p><a href="${siteUrl}/auth/v1/verify?token=${tokenHash}&type=${emailActionType}&redirect_to=${redirectTo}">Click here</a></p>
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
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);