-- Create sales call analysis tables
-- Migration for sales call analysis system

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create sales_calls table
CREATE TABLE IF NOT EXISTS sales_calls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sales_person_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    customer_info JSONB DEFAULT '{}',
    audio_url TEXT NOT NULL,
    audio_filename TEXT,
    audio_size_bytes BIGINT,
    duration_seconds INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status TEXT DEFAULT 'uploaded' CHECK (status IN ('uploaded', 'processing', 'completed', 'failed')),
    metadata JSONB DEFAULT '{}',
    
    -- Indexes for performance
    CONSTRAINT sales_calls_audio_url_unique UNIQUE (audio_url)
);

-- Create call_transcriptions table
CREATE TABLE IF NOT EXISTS call_transcriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_id UUID REFERENCES sales_calls(id) ON DELETE CASCADE,
    transcription_text TEXT NOT NULL,
    speakers JSONB DEFAULT '[]', -- Array of speaker segments
    timestamps JSONB DEFAULT '[]', -- Array of timestamp data
    confidence_score DECIMAL(3,2), -- STT confidence score
    language_detected TEXT DEFAULT 'he',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one transcription per call
    CONSTRAINT call_transcriptions_call_id_unique UNIQUE (call_id)
);

-- Create audio_features table for advanced audio analysis
CREATE TABLE IF NOT EXISTS audio_features (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_id UUID REFERENCES sales_calls(id) ON DELETE CASCADE,
    tone_analysis JSONB DEFAULT '{}', -- Tone metrics for salesperson and customer
    emotion_detection JSONB DEFAULT '[]', -- Array of emotion data with timestamps
    speech_rate DECIMAL(5,2), -- Words per minute
    energy_levels JSONB DEFAULT '[]', -- Array of energy level data
    pause_analysis JSONB DEFAULT '{}', -- Analysis of pauses and silence
    voice_quality JSONB DEFAULT '{}', -- Voice quality metrics
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one audio analysis per call
    CONSTRAINT audio_features_call_id_unique UNIQUE (call_id)
);

-- Create call_analyses table for AI analysis results
CREATE TABLE IF NOT EXISTS call_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_id UUID REFERENCES sales_calls(id) ON DELETE CASCADE,
    overall_score INTEGER CHECK (overall_score >= 1 AND overall_score <= 10),
    sales_techniques JSONB DEFAULT '[]', -- Array of identified techniques
    objection_handling JSONB DEFAULT '[]', -- Array of objection handling instances
    customer_sentiment JSONB DEFAULT '{}', -- Customer sentiment analysis
    conversation_flow JSONB DEFAULT '{}', -- Analysis of conversation structure
    key_moments JSONB DEFAULT '[]', -- Important moments in the call
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one analysis per call
    CONSTRAINT call_analyses_call_id_unique UNIQUE (call_id)
);

-- Create recommendations table
CREATE TABLE IF NOT EXISTS call_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_id UUID REFERENCES sales_calls(id) ON DELETE CASCADE,
    analysis_id UUID REFERENCES call_analyses(id) ON DELETE CASCADE,
    recommendations JSONB NOT NULL DEFAULT '[]', -- Array of recommendation objects
    priority_order INTEGER[], -- Array of recommendation priorities
    improvement_areas JSONB DEFAULT '[]', -- Specific areas for improvement
    suggested_phrases JSONB DEFAULT '[]', -- Better phrases/questions to use
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one recommendation set per call
    CONSTRAINT call_recommendations_call_id_unique UNIQUE (call_id)
);

-- Create performance_metrics table for aggregated metrics
CREATE TABLE IF NOT EXISTS performance_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sales_person_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    total_calls INTEGER DEFAULT 0,
    average_score DECIMAL(3,1),
    success_rate DECIMAL(5,2), -- Percentage
    avg_call_duration INTEGER, -- In seconds
    top_techniques JSONB DEFAULT '[]',
    improvement_areas JSONB DEFAULT '[]',
    trend_data JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure unique metrics per person per period
    CONSTRAINT performance_metrics_unique UNIQUE (sales_person_id, period_start, period_end)
);

-- Create team_comparisons table for comparative analytics
CREATE TABLE IF NOT EXISTS team_comparisons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    team_metrics JSONB NOT NULL DEFAULT '{}', -- Overall team performance
    individual_rankings JSONB NOT NULL DEFAULT '[]', -- Ranked performance data
    best_practices JSONB DEFAULT '[]', -- Identified best practices
    example_calls JSONB DEFAULT '[]', -- Reference to exemplary calls
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure unique comparison per period
    CONSTRAINT team_comparisons_period_unique UNIQUE (period_start, period_end)
);

-- Create processing_queue table for async processing
CREATE TABLE IF NOT EXISTS processing_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_id UUID REFERENCES sales_calls(id) ON DELETE CASCADE,
    processing_step TEXT NOT NULL CHECK (processing_step IN ('transcription', 'audio_analysis', 'ai_analysis', 'generate_recommendations')),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    priority INTEGER DEFAULT 5 CHECK (priority >= 1 AND priority <= 10),
    attempts INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 3,
    error_message TEXT,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Index for queue processing
    CONSTRAINT processing_queue_unique UNIQUE (call_id, processing_step)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_sales_calls_sales_person_id ON sales_calls(sales_person_id);
CREATE INDEX IF NOT EXISTS idx_sales_calls_status ON sales_calls(status);
CREATE INDEX IF NOT EXISTS idx_sales_calls_created_at ON sales_calls(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_call_analyses_overall_score ON call_analyses(overall_score);
CREATE INDEX IF NOT EXISTS idx_call_analyses_created_at ON call_analyses(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_performance_metrics_sales_person_id ON performance_metrics(sales_person_id);
CREATE INDEX IF NOT EXISTS idx_performance_metrics_period ON performance_metrics(period_start, period_end);

CREATE INDEX IF NOT EXISTS idx_processing_queue_status ON processing_queue(status);
CREATE INDEX IF NOT EXISTS idx_processing_queue_priority ON processing_queue(priority DESC);
CREATE INDEX IF NOT EXISTS idx_processing_queue_created_at ON processing_queue(created_at);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at triggers
CREATE TRIGGER update_sales_calls_updated_at 
    BEFORE UPDATE ON sales_calls 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_performance_metrics_updated_at 
    BEFORE UPDATE ON performance_metrics 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security (RLS)
ALTER TABLE sales_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_transcriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audio_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_comparisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE processing_queue ENABLE ROW LEVEL SECURITY;

-- Create RLS policies

-- Sales calls policies
CREATE POLICY "Users can view their own calls" ON sales_calls
    FOR SELECT USING (auth.uid() = sales_person_id);

CREATE POLICY "Users can insert their own calls" ON sales_calls
    FOR INSERT WITH CHECK (auth.uid() = sales_person_id);

CREATE POLICY "Users can update their own calls" ON sales_calls
    FOR UPDATE USING (auth.uid() = sales_person_id);

-- Managers can view all calls (assuming role-based access)
CREATE POLICY "Managers can view all calls" ON sales_calls
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE auth.users.id = auth.uid() 
            AND auth.users.raw_user_meta_data->>'role' = 'manager'
        )
    );

-- Call transcriptions policies
CREATE POLICY "Users can view transcriptions of their calls" ON call_transcriptions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM sales_calls 
            WHERE sales_calls.id = call_transcriptions.call_id 
            AND sales_calls.sales_person_id = auth.uid()
        )
    );

CREATE POLICY "System can insert transcriptions" ON call_transcriptions
    FOR INSERT WITH CHECK (true);

-- Audio features policies
CREATE POLICY "Users can view audio features of their calls" ON audio_features
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM sales_calls 
            WHERE sales_calls.id = audio_features.call_id 
            AND sales_calls.sales_person_id = auth.uid()
        )
    );

CREATE POLICY "System can insert audio features" ON audio_features
    FOR INSERT WITH CHECK (true);

-- Call analyses policies
CREATE POLICY "Users can view analyses of their calls" ON call_analyses
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM sales_calls 
            WHERE sales_calls.id = call_analyses.call_id 
            AND sales_calls.sales_person_id = auth.uid()
        )
    );

CREATE POLICY "System can insert analyses" ON call_analyses
    FOR INSERT WITH CHECK (true);

-- Recommendations policies
CREATE POLICY "Users can view recommendations for their calls" ON call_recommendations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM sales_calls 
            WHERE sales_calls.id = call_recommendations.call_id 
            AND sales_calls.sales_person_id = auth.uid()
        )
    );

CREATE POLICY "System can insert recommendations" ON call_recommendations
    FOR INSERT WITH CHECK (true);

-- Performance metrics policies
CREATE POLICY "Users can view their own metrics" ON performance_metrics
    FOR SELECT USING (auth.uid() = sales_person_id);

CREATE POLICY "Managers can view all metrics" ON performance_metrics
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE auth.users.id = auth.uid() 
            AND auth.users.raw_user_meta_data->>'role' = 'manager'
        )
    );

-- Team comparisons policies (managers only)
CREATE POLICY "Managers can view team comparisons" ON team_comparisons
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE auth.users.id = auth.uid() 
            AND auth.users.raw_user_meta_data->>'role' = 'manager'
        )
    );

-- Processing queue policies (system only)
CREATE POLICY "System can manage processing queue" ON processing_queue
    FOR ALL USING (true);

-- Create helpful views

-- View for call summary with basic analysis
CREATE OR REPLACE VIEW call_summary AS
SELECT 
    sc.id,
    sc.sales_person_id,
    sc.created_at,
    sc.duration_seconds,
    sc.status,
    ca.overall_score,
    ct.confidence_score as transcription_confidence,
    af.speech_rate,
    CASE 
        WHEN ca.overall_score >= 8 THEN 'excellent'
        WHEN ca.overall_score >= 6 THEN 'good'
        WHEN ca.overall_score >= 4 THEN 'average'
        ELSE 'needs_improvement'
    END as performance_category
FROM sales_calls sc
LEFT JOIN call_analyses ca ON sc.id = ca.call_id
LEFT JOIN call_transcriptions ct ON sc.id = ct.call_id
LEFT JOIN audio_features af ON sc.id = af.call_id;

-- View for team performance dashboard
CREATE OR REPLACE VIEW team_performance_dashboard AS
SELECT 
    u.id as sales_person_id,
    u.email,
    u.raw_user_meta_data->>'full_name' as full_name,
    COUNT(sc.id) as total_calls,
    AVG(ca.overall_score) as avg_score,
    AVG(sc.duration_seconds) as avg_duration,
    COUNT(CASE WHEN ca.overall_score >= 7 THEN 1 END)::FLOAT / COUNT(sc.id) * 100 as success_rate
FROM auth.users u
LEFT JOIN sales_calls sc ON u.id = sc.sales_person_id
LEFT JOIN call_analyses ca ON sc.id = ca.call_id
WHERE sc.created_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY u.id, u.email, u.raw_user_meta_data->>'full_name'
ORDER BY avg_score DESC NULLS LAST;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;