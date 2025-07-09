-- Add workflow stages and publishing functionality
-- First, let's add proper status tracking to articles table for the new workflow

-- Add new status values for articles workflow
ALTER TABLE articles 
ADD COLUMN IF NOT EXISTS workflow_stage TEXT DEFAULT 'draft',
ADD COLUMN IF NOT EXISTS scheduled_publish_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS auto_publish_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS publish_frequency TEXT DEFAULT 'manual', -- 'manual', 'daily', 'weekly', 'twice_weekly', 'three_times_weekly'
ADD COLUMN IF NOT EXISTS final_approval_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS queued_for_generation_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS full_article_generated_at TIMESTAMP WITH TIME ZONE;

-- Update article_previews to track when they're approved and moved to full generation
ALTER TABLE article_previews
ADD COLUMN IF NOT EXISTS moved_to_generation_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS generation_article_id UUID REFERENCES articles(id);

-- Create a publishing_queue table to manage scheduled publishing
CREATE TABLE IF NOT EXISTS publishing_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  scheduled_date TIMESTAMP WITH TIME ZONE NOT NULL,
  publish_method TEXT NOT NULL DEFAULT 'manual', -- 'manual', 'auto_wordpress', 'auto_schedule'
  priority INTEGER DEFAULT 5,
  status TEXT DEFAULT 'pending', -- 'pending', 'processing', 'published', 'failed', 'cancelled'
  wordpress_settings JSONB DEFAULT '{}',
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  published_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS on publishing_queue
ALTER TABLE publishing_queue ENABLE ROW LEVEL SECURITY;

-- RLS policies for publishing_queue
CREATE POLICY "Users can manage their own publishing queue" 
ON publishing_queue 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM customers 
  WHERE customers.id = publishing_queue.customer_id 
  AND customers.user_id = auth.uid()
));

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_publishing_queue_scheduled_date ON publishing_queue(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_publishing_queue_status ON publishing_queue(status);
CREATE INDEX IF NOT EXISTS idx_publishing_queue_customer_id ON publishing_queue(customer_id);
CREATE INDEX IF NOT EXISTS idx_articles_workflow_stage ON articles(workflow_stage);

-- Function to automatically move approved previews to full article generation
CREATE OR REPLACE FUNCTION move_approved_preview_to_generation()
RETURNS TRIGGER AS $$
BEGIN
  -- Only trigger when status changes to 'approved'
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    -- Create a full article record
    INSERT INTO articles (
      customer_id,
      title,
      video_id,
      channel_name,
      source_channel_id,
      workflow_stage,
      queued_for_generation_at,
      status
    ) VALUES (
      (SELECT customer_id FROM customers WHERE user_id = NEW.user_id LIMIT 1),
      NEW.suggested_title,
      NEW.video_id,
      NEW.channel_name,
      (SELECT id FROM youtube_channels WHERE channel_id = NEW.video_id LIMIT 1),
      'queued_for_generation',
      now(),
      'queued'
    ) RETURNING id INTO NEW.generation_article_id;
    
    -- Update the preview with the generation timestamp
    NEW.moved_to_generation_at := now();
    
    -- Create notification for article generation
    INSERT INTO notifications (
      user_id,
      customer_id,
      type,
      title,
      message,
      data
    ) VALUES (
      NEW.user_id,
      (SELECT id FROM customers WHERE user_id = NEW.user_id LIMIT 1),
      'article_generation',
      'Article Queued for Generation',
      'Your approved preview "' || NEW.suggested_title || '" has been queued for full article generation.',
      jsonb_build_object(
        'preview_id', NEW.id,
        'article_id', NEW.generation_article_id,
        'stage', 'queued_for_generation'
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for auto-moving approved previews
DROP TRIGGER IF EXISTS trigger_move_approved_preview ON article_previews;
CREATE TRIGGER trigger_move_approved_preview
  BEFORE UPDATE ON article_previews
  FOR EACH ROW
  EXECUTE FUNCTION move_approved_preview_to_generation();

-- Function to handle article workflow progression
CREATE OR REPLACE FUNCTION advance_article_workflow()
RETURNS TRIGGER AS $$
BEGIN
  -- When article content is generated, move to awaiting final approval
  IF NEW.content IS NOT NULL AND OLD.content IS NULL THEN
    NEW.workflow_stage := 'awaiting_final_approval';
    NEW.full_article_generated_at := now();
  END IF;
  
  -- When final approval is given, move to publishing queue
  IF NEW.final_approval_at IS NOT NULL AND OLD.final_approval_at IS NULL THEN
    NEW.workflow_stage := 'queued_for_publishing';
    
    -- Add to publishing queue
    INSERT INTO publishing_queue (
      article_id,
      customer_id,
      user_id,
      scheduled_date,
      publish_method,
      status
    ) VALUES (
      NEW.id,
      NEW.customer_id,
      (SELECT user_id FROM customers WHERE id = NEW.customer_id),
      CASE 
        WHEN NEW.auto_publish_enabled AND NEW.scheduled_publish_date IS NOT NULL 
        THEN NEW.scheduled_publish_date
        ELSE now() + INTERVAL '1 hour' -- Default to 1 hour from now
      END,
      CASE 
        WHEN NEW.auto_publish_enabled THEN 'auto_wordpress'
        ELSE 'manual'
      END,
      'pending'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for article workflow progression
DROP TRIGGER IF EXISTS trigger_advance_article_workflow ON articles;
CREATE TRIGGER trigger_advance_article_workflow
  BEFORE UPDATE ON articles
  FOR EACH ROW
  EXECUTE FUNCTION advance_article_workflow();

-- Update trigger for publishing_queue updated_at
CREATE OR REPLACE FUNCTION update_publishing_queue_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_publishing_queue_updated_at
    BEFORE UPDATE ON publishing_queue
    FOR EACH ROW
    EXECUTE FUNCTION update_publishing_queue_updated_at();