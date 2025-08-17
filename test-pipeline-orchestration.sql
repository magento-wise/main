-- Test pipeline orchestration after retry_count fix

-- Test the orchestration function
SELECT orchestrate_unified_pipeline();

-- Check pipeline status
SELECT 
  pipeline_stage,
  COUNT(*) as video_count
FROM youtube_org_videos
GROUP BY pipeline_stage
ORDER BY pipeline_stage;
