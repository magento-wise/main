import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface TestEmailRequest {
  templateId: string;
  testEmail: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { templateId, testEmail }: TestEmailRequest = await req.json();

    if (!templateId || !testEmail) {
      return new Response(
        JSON.stringify({ error: "Template ID and test email are required" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Initialize Supabase client
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Fetch the email template
    const { data: template, error: templateError } = await supabase
      .from("email_templates")
      .select("*")
      .eq("id", templateId)
      .single();

    if (templateError || !template) {
      return new Response(
        JSON.stringify({ error: "Template not found" }),
        {
          status: 404,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Replace placeholders with test data
    const replacePlaceholders = (text: string) => {
      return text
        .replace(/\{\{userName\}\}/g, "Test User")
        .replace(/\{\{userEmail\}\}/g, testEmail)
        .replace(/\{\{companyName\}\}/g, "Test Company")
        .replace(/\{\{resetLink\}\}/g, "https://example.com/reset-password")
        .replace(/\{\{confirmLink\}\}/g, "https://example.com/confirm-email");
    };

    const subject = replacePlaceholders(template.subject_line);
    const body = replacePlaceholders(template.body_content);

    // Send the test email
    const emailResponse = await resend.emails.send({
      from: "AuthorityRank <support@authorityrank.app>",
      to: [testEmail],
      subject: `[TEST] ${subject}`,
      html: `
        <div style="background-color: #f0f0f0; padding: 20px; margin-bottom: 20px; border-radius: 5px;">
          <h2 style="color: #333; margin: 0;">🧪 Test Email</h2>
          <p style="color: #666; margin: 5px 0 0 0;">This is a test email from AuthorityRank Email Management</p>
        </div>
        ${body}
      `,
    });

    console.log("Test email sent successfully:", emailResponse);

    // Log the test email activity
    await supabase
      .from("email_activity_log")
      .insert({
        event_type: "test_sent",
        recipient_email: testEmail,
        template_id: templateId,
        subject_line: subject,
        status: "delivered",
        metadata: {
          is_test: true,
          template_name: template.template_name,
          sent_by: "admin"
        }
      });

    // Update template last_used_at
    await supabase
      .from("email_templates")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", templateId);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Test email sent successfully",
        email_id: emailResponse.data?.id
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );

  } catch (error: any) {
    console.error("Error sending test email:", error);
    return new Response(
      JSON.stringify({ 
        error: "Failed to send test email", 
        details: error.message 
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);