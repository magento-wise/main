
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

  try {
    // Log auth header for debugging
    const authHeader = req.headers.get('authorization');
    console.log('🔍 Auth header present:', !!authHeader);
    
    // Always proceed with processing for auth hooks
    // The hook is configured in Supabase dashboard and will be authenticated there
    
    const body = await req.text();
    console.log('🔍 Processing auth email request');
    
    let payload: any;
    try {
      payload = JSON.parse(body);
    } catch (parseError) {
      console.error('❌ Failed to parse JSON:', parseError);
      // Return empty claims for auth hooks
      return new Response(JSON.stringify({ claims: {} }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }
    
    console.log('🔍 Payload type:', payload.type);
    
    // Handle different payload structures
    let email: string = '';
    let emailActionType: string = 'signup';
    let tokenHash: string = '';
    let redirectTo: string = '';
    let siteUrl: string = '';
    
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
      email = payload.email || '';
      emailActionType = payload.email_action_type || 'signup';
      tokenHash = payload.token_hash || '';
      redirectTo = payload.redirect_to || '';
      siteUrl = payload.site_url || 'https://authorityrank.app';
    }
    
    // Skip processing if no email
    if (!email) {
      console.log('⚠️ No email found in payload, skipping email send');
      return new Response(JSON.stringify({ claims: {} }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }
    
    console.log('📧 Sending email to:', email, 'Type:', emailActionType);
    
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
            
            <p>We received a request to reset your password for your AuthorityRank account.</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Reset Password</a>
            </div>
            
            <p>Best regards,<br>The AuthorityRank Team</p>
          </div>
        </body>
        </html>
      `;
    } else if (emailActionType === 'signup') {
      subject = "Welcome to AuthorityRank!";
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
            <h2 style="color: #333; margin-top: 0;">Confirm Your Email</h2>
            
            <p>Hello,</p>
            
            <p>Thank you for joining AuthorityRank! Please confirm your email address to complete your registration.</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${confirmUrl}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Confirm Email</a>
            </div>
            
            <p>Best regards,<br>The AuthorityRank Team</p>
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

    // Send email asynchronously (don't block auth)
    resend.emails.send({
      from: `AuthorityRank <noreply@authorityrank.app>`,
      to: [email],
      subject,
      html: htmlContent,
    }).then(emailResponse => {
      console.log("📧 Email sent successfully:", emailResponse);
    }).catch(emailError => {
      console.error('❌ Failed to send email:', emailError);
    });

    // For auth hooks, return the claims format expected by Supabase
    const response = {
      claims: {
        // Pass through any existing claims from the payload
        ...(payload.claims || {}),
        // Add any custom claims if needed
      }
    };
    
    return new Response(JSON.stringify(response), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("❌ Error in send-auth-email:", error);
    
    // Return empty claims for auth hooks even on error
    return new Response(JSON.stringify({ claims: {} }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
};

serve(handler);
