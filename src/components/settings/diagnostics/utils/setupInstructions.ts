
export const generateSetupInstructions = (): string => {
  return `
WordPress Connection Setup Instructions for AuthorityRank
========================================================

STEP 1: INSTALL JSON BASIC AUTHENTICATION PLUGIN
------------------------------------------------
This is the REQUIRED plugin for AuthorityRank to connect to WordPress.

1. Download the plugin:
   → Go to: https://github.com/WP-API/Basic-Auth
   → Click "Code" → "Download ZIP"

2. Install in WordPress:
   → Log in to your WordPress admin
   → Go to "Plugins" → "Add New" → "Upload Plugin"
   → Select the downloaded ZIP file
   → Click "Install Now" → "Activate Plugin"

3. Verify installation:
   → Go to "Plugins" → "Installed Plugins"
   → Look for "JSON Basic Authentication"
   → Ensure it shows as "Active"

STEP 2: VERIFY YOUR CREDENTIALS
------------------------------
1. Use your WordPress admin username (not email)
2. Use your WordPress admin password
3. Ensure the user has administrator role

STEP 3: TEST YOUR CONNECTION
---------------------------
1. In AuthorityRank, go to Integrations
2. Enter your WordPress details
3. Click "Test Connection" in the diagnostics
4. All tests should show "SUCCESS"

STEP 4: VERIFY REST API ACCESS
-----------------------------
Test this URL in your browser:
[YOUR-WORDPRESS-URL]/wp-json/wp/v2/

You should see JSON data, not an error page.

COMMON ISSUES AND SOLUTIONS
---------------------------
❌ "401 Unauthorized" Error:
   → JSON Basic Auth plugin not installed/activated
   → Incorrect username or password
   → User lacks administrator privileges

❌ "404 Not Found" Error:
   → REST API is disabled
   → Permalink structure issues
   → Contact your hosting provider

❌ "403 Forbidden" Error:
   → Security plugin blocking access
   → Server-level restrictions
   → IP address not whitelisted

❌ Network/CORS Errors:
   → Try HTTP instead of HTTPS (temporarily)
   → Check if Cloudflare is blocking requests
   → Contact hosting provider about API access

HOSTING-SPECIFIC NOTES
---------------------
• WP Engine: Enable REST API in hosting panel
• SiteGround: May need to contact support for API access
• Cloudflare: Check security settings and rate limiting
• Shared hosting: Some providers block REST API by default

For additional support, use the AuthorityRank support system
with your diagnostic results attached.
  `.trim();
};
