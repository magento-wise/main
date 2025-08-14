-- Create transcript history table for tracking changes
CREATE TABLE IF NOT EXISTS youtube_transcript_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  old_transcript TEXT,
  new_transcript TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id),
  change_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Index for efficient querying
  CONSTRAINT youtube_transcript_history_org_video_lang_idx 
    UNIQUE (organization_id, video_id, language, created_at)
);

-- Add RLS policies
ALTER TABLE youtube_transcript_history ENABLE ROW LEVEL SECURITY;

-- Users can view history for their organizations
CREATE POLICY "Users can view transcript history for their organizations" ON youtube_transcript_history
  FOR SELECT USING (
    organization_id IN (
      SELECT organization_id FROM user_organizations 
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- Users can insert history for their organizations
CREATE POLICY "Users can insert transcript history for their organizations" ON youtube_transcript_history
  FOR INSERT WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM user_organizations 
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- Function to automatically log transcript changes
CREATE OR REPLACE FUNCTION log_transcript_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Only log if there's an actual change in transcript content
  IF OLD.transcript IS DISTINCT FROM NEW.transcript THEN
    INSERT INTO youtube_transcript_history (
      organization_id,
      video_id,
      language,
      old_transcript,
      new_transcript,
      changed_by,
      change_reason
    ) VALUES (
      NEW.organization_id,
      NEW.video_id,
      NEW.language,
      OLD.transcript,
      NEW.transcript,
      auth.uid(),
      'manual_edit'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on transcript overrides table
CREATE TRIGGER log_transcript_changes
  AFTER UPDATE ON youtube_org_transcript_overrides
  FOR EACH ROW
  EXECUTE FUNCTION log_transcript_change();

-- Create trigger on transcript overrides table for inserts
CREATE OR REPLACE FUNCTION log_transcript_insert()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO youtube_transcript_history (
    organization_id,
    video_id,
    language,
    old_transcript,
    new_transcript,
    changed_by,
    change_reason
  ) VALUES (
    NEW.organization_id,
    NEW.video_id,
    NEW.language,
    NULL,
    NEW.transcript,
    auth.uid(),
    'initial_override'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER log_transcript_inserts
  AFTER INSERT ON youtube_org_transcript_overrides
  FOR EACH ROW
  EXECUTE FUNCTION log_transcript_insert();
