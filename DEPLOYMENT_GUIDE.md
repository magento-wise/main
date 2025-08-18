# AuthorityRank Pipeline Fix - Deployment Guide

## 🚀 Quick Start Deployment

Follow these steps in order to deploy the comprehensive pipeline fix:

### Prerequisites
- [ ] Supabase project access
- [ ] Database backup completed
- [ ] Admin/owner permissions
- [ ] Edge functions deployment access

### Phase 1: Assessment & Backup (REQUIRED FIRST)
```bash
# 1. Run diagnostic
psql -f diagnose-cron-system.sql

# 2. Backup critical data
pg_dump --data-only --table=youtube_org_videos > backup_videos.sql
pg_dump --data-only --table=article_previews > backup_previews.sql
pg_dump --data-only --table=youtube_transcript_master > backup_transcripts.sql
```

### Phase 2: Real Transcript System
```bash
# 1. Deploy new transcript extractor
supabase functions deploy youtube-monitor

# 2. Update database schema
psql -f phase2-real-transcript-implementation.sql
```

### Phase 3: Fix Data Flow
```bash
# 1. Standardize schema
psql -f phase3-fix-data-flow-schema.sql

# 2. Verify results
psql -c "SELECT * FROM get_pipeline_status();"
```

### Phase 4: Clean Up Duplicates
```bash
# 1. Remove conflicting processes
psql -f phase4-consolidate-processes.sql

# 2. Verify cron jobs
psql -c "SELECT jobid, schedule, active FROM cron.job WHERE command LIKE '%youtube%';"
```

### Phase 5: Deploy Unified Pipeline
```bash
# 1. Implement unified system
psql -f phase5-unified-pipeline-implementation.sql

# 2. Test orchestration
psql -c "SELECT orchestrate_complete_pipeline();"
```

### Phase 6: Validation
```bash
# 1. Run comprehensive tests
psql -f phase6-testing-validation.sql

# 2. Check system health
psql -c "SELECT * FROM run_complete_test_suite();"
```

---

## 📋 Detailed Implementation Steps

### Step 1: Pre-Deployment Checks
```sql
-- Check current system state
SELECT 
  (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'pending') as pending_videos,
  (SELECT COUNT(*) FROM article_previews WHERE status IS NULL) as pending_previews,
  (SELECT COUNT(*) FROM cron.job WHERE active = true AND command LIKE '%youtube%') as active_cron_jobs,
  (SELECT COUNT(*) FROM youtube_transcript_master) as total_transcripts;
```

### Step 2: Deploy Real Transcript Extractor

**A. Update the Edge Function**
```typescript
// In supabase/functions/youtube-monitor/index.ts
import { RealTranscriptExtractor } from './real-transcript-extractor.ts';

// Replace existing transcript extraction with:
const realExtractor = new RealTranscriptExtractor(apiKey);
const transcript = await realExtractor.extractRealTranscript(videoId);
```

**B. Install Dependencies**
```json
// Add to package.json in edge function
{
  "dependencies": {
    "youtube-transcript": "^1.0.6"
  }
}
```

**C. Deploy Edge Function**
```bash
supabase functions deploy youtube-monitor
```

### Step 3: Schema Migration

**Run in sequence:**
```sql
-- 1. Add new columns
\i phase2-real-transcript-implementation.sql

-- 2. Standardize IDs
\i phase3-fix-data-flow-schema.sql

-- 3. Clean up duplicates
\i phase4-consolidate-processes.sql

-- 4. Deploy unified pipeline
\i phase5-unified-pipeline-implementation.sql
```

### Step 4: Configuration Updates

**A. Update Cron Jobs**
```sql
-- Verify unified cron job is active
SELECT jobid, schedule, active, command 
FROM cron.job 
WHERE command LIKE '%unified-youtube-pipeline%';

-- Should show one active job running every 6 hours
```

**B. Update Edge Function URLs**
```sql
-- Ensure cron jobs use correct Supabase project URL
UPDATE cron.job 
SET command = REPLACE(command, 'OLD_PROJECT_URL', 'kwouztrxlpqynyzsxutq.supabase.co')
WHERE command LIKE '%supabase.co%';
```

### Step 5: Testing & Validation

**A. Run System Tests**
```sql
-- 1. Validate configuration
SELECT * FROM validate_system_configuration();

-- 2. Run complete test suite
SELECT * FROM run_complete_test_suite();

-- 3. Check pipeline health
SELECT * FROM pipeline_health_dashboard;
```

**B. Manual Testing**
```sql
-- 1. Trigger manual processing
SELECT orchestrate_complete_pipeline();

-- 2. Check results
SELECT pipeline_stage, COUNT(*) 
FROM youtube_org_videos 
GROUP BY pipeline_stage;

-- 3. Verify transcript quality
SELECT * FROM get_transcript_quality_report();
```

---

## 🔧 Troubleshooting

### Common Issues

**1. Cron Jobs Not Running**
```sql
-- Check active jobs
SELECT * FROM cron.job WHERE active = true;

-- Re-enable if needed
UPDATE cron.job SET active = true WHERE command LIKE '%unified-youtube-pipeline%';
```

**2. Videos Stuck in Processing**
```sql
-- Find stuck videos
SELECT * FROM get_stuck_videos(2);

-- Fix stuck videos
SELECT fix_stuck_videos();
```

**3. Transcript Quality Issues**
```sql
-- Check low quality transcripts
SELECT * FROM get_low_quality_transcripts(10);

-- Re-queue for extraction
SELECT add_to_retry_queue(video_id, 'transcript_extraction', 'Manual retry') 
FROM get_low_quality_transcripts(5);
```

**4. Edge Function Errors**
```bash
# Check edge function logs
supabase functions logs youtube-monitor

# Redeploy if needed
supabase functions deploy youtube-monitor
```

### Rollback Procedure

If issues occur, rollback in reverse order:

```sql
-- 1. Disable new cron jobs
UPDATE cron.job SET active = false WHERE command LIKE '%unified-youtube-pipeline%';

-- 2. Restore from backup
psql -f backup_videos.sql
psql -f backup_previews.sql
psql -f backup_transcripts.sql

-- 3. Re-enable old cron jobs (if needed)
SELECT * FROM cron_jobs_backup;
```

---

## 📊 Monitoring & Maintenance

### Daily Monitoring
```sql
-- 1. Check pipeline health
SELECT * FROM get_processing_health();

-- 2. Review error logs
SELECT * FROM processing_errors 
WHERE created_at >= NOW() - INTERVAL '24 hours' 
  AND severity IN ('error', 'critical');

-- 3. Check transcript quality trends
SELECT * FROM get_transcript_quality_report();
```

### Weekly Maintenance
```sql
-- 1. Clean up old test data
DELETE FROM pipeline_test_data WHERE created_at < NOW() - INTERVAL '7 days';

-- 2. Archive old error logs
DELETE FROM processing_errors 
WHERE created_at < NOW() - INTERVAL '30 days' 
  AND severity = 'info';

-- 3. Check for exhausted retries
SELECT * FROM pipeline_retry_queue WHERE retry_count >= max_retries;
```

### Performance Optimization
```sql
-- 1. Check slow queries
SELECT * FROM pg_stat_statements 
WHERE query LIKE '%youtube_org_videos%' 
ORDER BY mean_exec_time DESC;

-- 2. Update statistics
ANALYZE youtube_org_videos;
ANALYZE article_previews;
ANALYZE youtube_transcript_master;

-- 3. Check index usage
SELECT schemaname, tablename, indexname, idx_scan 
FROM pg_stat_user_indexes 
WHERE schemaname = 'public' 
ORDER BY idx_scan ASC;
```

---

## ✅ Success Criteria

The deployment is successful when:

- [ ] All tests in `run_complete_test_suite()` pass
- [ ] `get_processing_health()` shows healthy status
- [ ] New videos automatically progress through pipeline stages
- [ ] Transcript quality scores are > 0.6 for most videos
- [ ] No videos stuck in processing states for > 2 hours
- [ ] Article previews are generated within 1 hour of video detection
- [ ] Error rate < 5% in processing_errors table
- [ ] Unified cron job runs successfully every 6 hours

---

## 🆘 Support & Contact

- **Documentation**: See `COMPREHENSIVE_PIPELINE_FIX_PLAN.md`
- **Test Results**: Run `SELECT * FROM run_complete_test_suite()`
- **Health Check**: Run `SELECT * FROM get_processing_health()`
- **Error Logs**: Check `processing_errors` table

Remember to monitor the system for 24-48 hours after deployment to ensure stability.