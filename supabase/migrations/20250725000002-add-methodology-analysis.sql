-- Add methodology analysis table
CREATE TABLE IF NOT EXISTS methodology_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_id UUID REFERENCES sales_calls(id) ON DELETE CASCADE,
    methodologies_detected JSONB DEFAULT '[]',
    dominant_methodology TEXT,
    methodology_adherence_score DECIMAL(3,2),
    psychology_principles JSONB DEFAULT '[]',
    methodology_recommendations JSONB DEFAULT '[]',
    analysis_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one methodology analysis per call
    CONSTRAINT methodology_analyses_call_id_unique UNIQUE (call_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_methodology_analyses_call_id ON methodology_analyses(call_id);
CREATE INDEX IF NOT EXISTS idx_methodology_analyses_dominant_methodology ON methodology_analyses(dominant_methodology);
CREATE INDEX IF NOT EXISTS idx_methodology_analyses_adherence_score ON methodology_analyses(methodology_adherence_score);

-- Enable Row Level Security
ALTER TABLE methodology_analyses ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view methodology analyses of their calls" ON methodology_analyses
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM sales_calls 
            WHERE sales_calls.id = methodology_analyses.call_id 
            AND sales_calls.sales_person_id = auth.uid()
        )
    );

CREATE POLICY "Managers can view all methodology analyses" ON methodology_analyses
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE auth.users.id = auth.uid() 
            AND auth.users.raw_user_meta_data->>'role' = 'manager'
        )
    );

CREATE POLICY "System can insert methodology analyses" ON methodology_analyses
    FOR INSERT WITH CHECK (true);

CREATE POLICY "System can update methodology analyses" ON methodology_analyses
    FOR UPDATE USING (true);

-- Add methodology analysis to the main call_analyses table
ALTER TABLE call_analyses ADD COLUMN IF NOT EXISTS methodology_analysis_id UUID REFERENCES methodology_analyses(id);

-- Create view for comprehensive call analysis with methodology
CREATE OR REPLACE VIEW comprehensive_call_analysis AS
SELECT 
    sc.id as call_id,
    sc.sales_person_id,
    sc.created_at,
    sc.duration_seconds,
    sc.status,
    ca.overall_score,
    ca.sales_techniques,
    ca.objection_handling,
    ca.customer_sentiment,
    ca.conversation_flow,
    ca.key_moments,
    ma.dominant_methodology,
    ma.methodology_adherence_score,
    ma.methodologies_detected,
    ma.psychology_principles,
    ma.methodology_recommendations,
    ct.confidence_score as transcription_confidence,
    af.speech_rate,
    af.tone_analysis,
    af.emotion_detection
FROM sales_calls sc
LEFT JOIN call_analyses ca ON sc.id = ca.call_id
LEFT JOIN methodology_analyses ma ON sc.id = ma.call_id
LEFT JOIN call_transcriptions ct ON sc.id = ct.call_id
LEFT JOIN audio_features af ON sc.id = af.call_id;

-- Grant permissions
GRANT SELECT ON comprehensive_call_analysis TO authenticated;

-- Add methodology tracking to performance metrics
ALTER TABLE performance_metrics ADD COLUMN IF NOT EXISTS dominant_methodologies JSONB DEFAULT '{}';
ALTER TABLE performance_metrics ADD COLUMN IF NOT EXISTS avg_methodology_adherence DECIMAL(3,2);
ALTER TABLE performance_metrics ADD COLUMN IF NOT EXISTS psychology_principles_usage JSONB DEFAULT '{}';

-- Create function to update methodology performance metrics
CREATE OR REPLACE FUNCTION update_methodology_performance_metrics()
RETURNS TRIGGER AS $$
BEGIN
    -- Update performance metrics when methodology analysis is inserted/updated
    INSERT INTO performance_metrics (
        sales_person_id,
        period_start,
        period_end,
        dominant_methodologies,
        avg_methodology_adherence,
        psychology_principles_usage
    )
    SELECT 
        sc.sales_person_id,
        DATE_TRUNC('week', sc.created_at)::DATE as period_start,
        (DATE_TRUNC('week', sc.created_at) + INTERVAL '6 days')::DATE as period_end,
        jsonb_object_agg(ma.dominant_methodology, COUNT(*)) as dominant_methodologies,
        AVG(ma.methodology_adherence_score) as avg_methodology_adherence,
        jsonb_object_agg('total_principles', SUM(jsonb_array_length(ma.psychology_principles))) as psychology_principles_usage
    FROM sales_calls sc
    JOIN methodology_analyses ma ON sc.id = ma.call_id
    WHERE sc.sales_person_id = (
        SELECT sales_person_id FROM sales_calls WHERE id = NEW.call_id
    )
    AND sc.created_at >= DATE_TRUNC('week', NOW())
    GROUP BY sc.sales_person_id, DATE_TRUNC('week', sc.created_at)
    ON CONFLICT (sales_person_id, period_start, period_end)
    DO UPDATE SET
        dominant_methodologies = EXCLUDED.dominant_methodologies,
        avg_methodology_adherence = EXCLUDED.avg_methodology_adherence,
        psychology_principles_usage = EXCLUDED.psychology_principles_usage,
        updated_at = NOW();
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for methodology performance metrics
CREATE TRIGGER update_methodology_metrics_trigger
    AFTER INSERT OR UPDATE ON methodology_analyses
    FOR EACH ROW
    EXECUTE FUNCTION update_methodology_performance_metrics();

-- Create methodology leaderboard view
CREATE OR REPLACE VIEW methodology_leaderboard AS
SELECT 
    u.id as sales_person_id,
    u.email,
    u.raw_user_meta_data->>'full_name' as full_name,
    COUNT(ma.id) as total_calls_analyzed,
    AVG(ma.methodology_adherence_score) as avg_adherence_score,
    MODE() WITHIN GROUP (ORDER BY ma.dominant_methodology) as most_used_methodology,
    AVG(jsonb_array_length(ma.psychology_principles)) as avg_psychology_principles,
    COUNT(CASE WHEN ma.methodology_adherence_score >= 0.8 THEN 1 END) as excellent_calls,
    COUNT(CASE WHEN ma.methodology_adherence_score >= 0.6 THEN 1 END) as good_calls
FROM auth.users u
LEFT JOIN sales_calls sc ON u.id = sc.sales_person_id
LEFT JOIN methodology_analyses ma ON sc.id = ma.call_id
WHERE sc.created_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY u.id, u.email, u.raw_user_meta_data->>'full_name'
HAVING COUNT(ma.id) > 0
ORDER BY avg_adherence_score DESC NULLS LAST;

-- Grant permissions
GRANT SELECT ON methodology_leaderboard TO authenticated;