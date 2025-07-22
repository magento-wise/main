-- Create a test function to debug why the HTTP call isn't working
CREATE OR REPLACE FUNCTION test_http_call()
RETURNS TEXT AS $$
DECLARE
  response_status INTEGER;
  response_body TEXT;
  test_result TEXT;
BEGIN
  -- Test calling the unified-article-generation function
  SELECT 
    (resp).status,
    (resp).content::text
  INTO response_status, response_body
  FROM (
    SELECT net.http_post(
      url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/unified-article-generation',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY'
      ),
      body := jsonb_build_object(
        'user_id', '65517b9b-945c-4a94-8f99-e6bc2f57f511',
        'customer_id', '543ee13b-2aee-46c0-bfde-c3ec127f6af0',
        'article_id', '3eb333ef-0556-4a1c-9eeb-84995ad890f1'
      )
    ) as resp
  ) sub;
  
  test_result := 'Status: ' || COALESCE(response_status::text, 'NULL') || 
                 ', Body: ' || COALESCE(response_body, 'NULL');
  
  RETURN test_result;
END;
$$ LANGUAGE plpgsql;