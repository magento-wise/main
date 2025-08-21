# Fix CORS Issue for Edge Functions

## **The Problem:**
Your Edge Functions are failing with CORS errors:
- ❌ `Access to fetch at 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/generate-full-article' from origin 'https://lovable.dev' has been blocked by CORS policy`
- ❌ `Response to preflight request doesn't pass access control check: It does not have HTTP ok status`

## **The Solution:**

### **Step 1: Update Supabase Config**
The `supabase/config.toml` file needs to be updated to enable CORS properly.

**Current config:**
```toml
[functions.cors]
enabled = true
```

**This should be:**
```toml
[functions]
[functions.cors]
enabled = true
allowed_origins = ["https://lovable.dev", "https://34d8a2b9-3de9-4b29-818e-992520375927.lovableproject.com"]
allowed_headers = ["authorization", "x-client-info", "apikey", "content-type"]
allowed_methods = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
```

### **Step 2: Update Edge Functions**
Each Edge Function needs proper CORS headers.

**Example for generate-full-article:**
```typescript
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { 
      status: 200,
      headers: corsHeaders 
    });
  }

  // Handle actual request
  return new Response(
    JSON.stringify({ success: true }),
    { 
      status: 200,
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'application/json' 
      } 
    }
  );
});
```

### **Step 3: Deploy the Fix**
1. Update the config files
2. Deploy the Edge Functions
3. Test the CORS configuration

## **Immediate Action:**
Run the `test-cors-configuration.js` script in your browser console to get detailed CORS error information.

## **Expected Result:**
After fixing CORS, the Edge Functions should work and your articles should start generating. 