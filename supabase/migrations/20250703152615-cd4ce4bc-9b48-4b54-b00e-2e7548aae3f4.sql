-- Remove sample/dummy data from ai_service_usage table
DELETE FROM ai_service_usage 
WHERE metadata->>'is_sample' = 'true' 
   OR service_name = 'Sample GPT-4'
   OR content_type = 'sample_content';