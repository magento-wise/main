-- Create processing pipelines table
CREATE TABLE IF NOT EXISTS processing_pipelines (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    call_id UUID NOT NULL REFERENCES sales_calls(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    current_step INTEGER NOT NULL DEFAULT 0,
    total_steps INTEGER NOT NULL DEFAULT 5,
    steps JSONB NOT NULL DEFAULT '[]',
    start_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    end_time TIMESTAMP WITH TIME ZONE,
    error TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_processing_pipelines_call_id ON processing_pipelines(call_id);
CREATE INDEX idx_processing_pipelines_status ON processing_pipelines(status);
CREATE INDEX idx_processing_pipelines_start_time ON processing_pipelines(start_time);
CREATE UNIQUE INDEX idx_processing_pipelines_call_id_unique ON processing_pipelines(call_id);

-- Create updated_at trigger
CREATE TRIGGER update_processing_pipelines_updated_at 
    BEFORE UPDATE ON processing_pipelines 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE processing_pipelines ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view processing pipelines for their calls" ON processing_pipelines
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM sales_calls 
            WHERE sales_calls.id = processing_pipelines.call_id 
            AND sales_calls.sales_person_id = auth.uid()
        )
    );

CREATE POLICY "System can manage all processing pipelines" ON processing_pipelines
    FOR ALL USING (
        auth.jwt() ->> 'role' = 'service_role'
    );

-- Add processing status to sales_calls if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'sales_calls' 
        AND column_name = 'processing_status'
    ) THEN
        ALTER TABLE sales_calls ADD COLUMN processing_status VARCHAR(50) DEFAULT 'pending';
        CREATE INDEX idx_sales_calls_processing_status ON sales_calls(processing_status);
    END IF;
END $$;

-- Update existing calls to have processing status
UPDATE sales_calls 
SET processing_status = CASE 
    WHEN status = 'completed' THEN 'completed'
    WHEN status = 'failed' THEN 'failed'
    ELSE 'pending'
END
WHERE processing_status IS NULL;

-- Create function to automatically create processing pipeline when call is created
CREATE OR REPLACE FUNCTION create_processing_pipeline()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO processing_pipelines (
        call_id,
        status,
        current_step,
        total_steps,
        steps,
        start_time
    ) VALUES (
        NEW.id,
        'pending',
        0,
        5,
        '[
            {"id": "webhook", "name": "File Upload & Validation", "status": "pending"},
            {"id": "stt", "name": "Speech-to-Text Conversion", "status": "pending"},
            {"id": "audio_analysis", "name": "Audio Feature Analysis", "status": "pending"},
            {"id": "ai_analysis", "name": "AI Content Analysis", "status": "pending"},
            {"id": "recommendations", "name": "Generate Recommendations", "status": "pending"}
        ]'::jsonb,
        NOW()
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically create processing pipeline
CREATE TRIGGER create_processing_pipeline_trigger
    AFTER INSERT ON sales_calls
    FOR EACH ROW
    EXECUTE FUNCTION create_processing_pipeline();

-- Create function to get processing statistics
CREATE OR REPLACE FUNCTION get_processing_statistics()
RETURNS TABLE (
    total_pipelines BIGINT,
    pending_pipelines BIGINT,
    processing_pipelines BIGINT,
    completed_pipelines BIGINT,
    failed_pipelines BIGINT,
    average_processing_time_seconds NUMERIC,
    success_rate NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total_pipelines,
        COUNT(*) FILTER (WHERE status = 'pending') as pending_pipelines,
        COUNT(*) FILTER (WHERE status = 'processing') as processing_pipelines,
        COUNT(*) FILTER (WHERE status = 'completed') as completed_pipelines,
        COUNT(*) FILTER (WHERE status = 'failed') as failed_pipelines,
        COALESCE(
            AVG(EXTRACT(EPOCH FROM (end_time - start_time))) FILTER (WHERE status = 'completed'),
            0
        ) as average_processing_time_seconds,
        CASE 
            WHEN COUNT(*) > 0 THEN 
                ROUND(
                    (COUNT(*) FILTER (WHERE status = 'completed')::NUMERIC / COUNT(*)::NUMERIC) * 100,
                    2
                )
            ELSE 0
        END as success_rate
    FROM processing_pipelines;
END;
$$ LANGUAGE plpgsql;

-- Create function to cleanup old processing pipelines
CREATE OR REPLACE FUNCTION cleanup_old_processing_pipelines()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    -- Delete pipelines older than 90 days
    DELETE FROM processing_pipelines 
    WHERE created_at < NOW() - INTERVAL '90 days'
    AND status IN ('completed', 'failed');
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Create function to find stuck processing pipelines
CREATE OR REPLACE FUNCTION find_stuck_processing_pipelines()
RETURNS TABLE (
    call_id UUID,
    status VARCHAR(20),
    current_step INTEGER,
    start_time TIMESTAMP WITH TIME ZONE,
    minutes_elapsed NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        pp.call_id,
        pp.status,
        pp.current_step,
        pp.start_time,
        EXTRACT(EPOCH FROM (NOW() - pp.start_time)) / 60 as minutes_elapsed
    FROM processing_pipelines pp
    WHERE pp.status IN ('pending', 'processing')
    AND pp.start_time < NOW() - INTERVAL '30 minutes'
    ORDER BY pp.start_time ASC;
END;
$$ LANGUAGE plpgsql;

-- Add comment
COMMENT ON TABLE processing_pipelines IS 'Tracks the processing pipeline status for each sales call through all processing steps';