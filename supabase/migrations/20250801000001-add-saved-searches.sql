-- Add saved searches functionality
-- Migration for advanced search and filtering system

-- Create saved_searches table
CREATE TABLE IF NOT EXISTS saved_searches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    filters JSONB NOT NULL DEFAULT '{}',
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    is_favorite BOOLEAN DEFAULT false,
    usage_count INTEGER DEFAULT 0,
    last_used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT saved_searches_name_length CHECK (char_length(name) >= 1 AND char_length(name) <= 100),
    CONSTRAINT saved_searches_description_length CHECK (char_length(description) <= 500)
);

-- Create search_analytics table for tracking search usage
CREATE TABLE IF NOT EXISTS search_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    search_query TEXT,
    filters_used JSONB DEFAULT '{}',
    results_count INTEGER DEFAULT 0,
    search_time_ms INTEGER DEFAULT 0,
    clicked_results TEXT[], -- Array of call IDs that were clicked
    session_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Indexes for analytics queries
    INDEX idx_search_analytics_user_id (user_id),
    INDEX idx_search_analytics_created_at (created_at),
    INDEX idx_search_analytics_search_query (search_query)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_saved_searches_user_id ON saved_searches(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_searches_created_at ON saved_searches(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_searches_last_used_at ON saved_searches(last_used_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_saved_searches_is_favorite ON saved_searches(is_favorite) WHERE is_favorite = true;
CREATE INDEX IF NOT EXISTS idx_saved_searches_usage_count ON saved_searches(usage_count DESC);

-- Create full-text search indexes for better search performance
CREATE INDEX IF NOT EXISTS idx_sales_calls_transcription_search ON call_transcriptions USING gin(to_tsvector('english', transcription_text));
CREATE INDEX IF NOT EXISTS idx_sales_calls_customer_info_search ON sales_calls USING gin(to_tsvector('english', customer_info::text));

-- Create composite indexes for common search patterns
CREATE INDEX IF NOT EXISTS idx_sales_calls_search_composite ON sales_calls(sales_person_id, created_at DESC, status);
CREATE INDEX IF NOT EXISTS idx_sales_calls_duration_score ON sales_calls(duration_seconds) WHERE duration_seconds IS NOT NULL;

-- Add updated_at trigger for saved_searches
CREATE TRIGGER update_saved_searches_updated_at 
    BEFORE UPDATE ON saved_searches 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE saved_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_analytics ENABLE ROW LEVEL SECURITY;

-- RLS Policies for saved_searches
CREATE POLICY "Users can view their own saved searches" ON saved_searches
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own saved searches" ON saved_searches
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own saved searches" ON saved_searches
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own saved searches" ON saved_searches
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for search_analytics
CREATE POLICY "Users can view their own search analytics" ON search_analytics
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own search analytics" ON search_analytics
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create helpful views for search analytics

-- View for popular search terms
CREATE OR REPLACE VIEW popular_search_terms AS
SELECT 
    search_query,
    COUNT(*) as search_count,
    AVG(results_count) as avg_results,
    AVG(search_time_ms) as avg_search_time,
    COUNT(DISTINCT user_id) as unique_users
FROM search_analytics 
WHERE search_query IS NOT NULL 
    AND search_query != ''
    AND created_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY search_query
ORDER BY search_count DESC
LIMIT 50;

-- View for search performance metrics
CREATE OR REPLACE VIEW search_performance_metrics AS
SELECT 
    DATE_TRUNC('day', created_at) as date,
    COUNT(*) as total_searches,
    AVG(search_time_ms) as avg_search_time,
    AVG(results_count) as avg_results_count,
    COUNT(DISTINCT user_id) as unique_users,
    COUNT(CASE WHEN results_count = 0 THEN 1 END) as zero_result_searches,
    COUNT(CASE WHEN array_length(clicked_results, 1) > 0 THEN 1 END) as searches_with_clicks
FROM search_analytics
WHERE created_at >= CURRENT_DATE - INTERVAL '90 days'
GROUP BY DATE_TRUNC('day', created_at)
ORDER BY date DESC;

-- View for user search behavior
CREATE OR REPLACE VIEW user_search_behavior AS
SELECT 
    u.id as user_id,
    u.email,
    COUNT(sa.id) as total_searches,
    COUNT(DISTINCT sa.search_query) as unique_queries,
    AVG(sa.results_count) as avg_results_per_search,
    COUNT(ss.id) as saved_searches_count,
    MAX(sa.created_at) as last_search_at
FROM auth.users u
LEFT JOIN search_analytics sa ON u.id = sa.user_id
LEFT JOIN saved_searches ss ON u.id = ss.user_id
WHERE sa.created_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY u.id, u.email
ORDER BY total_searches DESC;

-- Function to clean up old search analytics (for data retention)
CREATE OR REPLACE FUNCTION cleanup_old_search_analytics()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    -- Delete search analytics older than 1 year
    DELETE FROM search_analytics 
    WHERE created_at < CURRENT_DATE - INTERVAL '1 year';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get search suggestions based on user history
CREATE OR REPLACE FUNCTION get_search_suggestions(user_id_param UUID, limit_param INTEGER DEFAULT 10)
RETURNS TABLE(suggestion TEXT, frequency INTEGER, last_used TIMESTAMP WITH TIME ZONE) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        sa.search_query as suggestion,
        COUNT(*)::INTEGER as frequency,
        MAX(sa.created_at) as last_used
    FROM search_analytics sa
    WHERE sa.user_id = user_id_param
        AND sa.search_query IS NOT NULL
        AND sa.search_query != ''
        AND sa.results_count > 0
        AND sa.created_at >= CURRENT_DATE - INTERVAL '90 days'
    GROUP BY sa.search_query
    ORDER BY frequency DESC, last_used DESC
    LIMIT limit_param;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to record search analytics
CREATE OR REPLACE FUNCTION record_search_analytics(
    user_id_param UUID,
    search_query_param TEXT,
    filters_used_param JSONB,
    results_count_param INTEGER,
    search_time_ms_param INTEGER,
    session_id_param TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    analytics_id UUID;
BEGIN
    INSERT INTO search_analytics (
        user_id,
        search_query,
        filters_used,
        results_count,
        search_time_ms,
        session_id
    ) VALUES (
        user_id_param,
        search_query_param,
        filters_used_param,
        results_count_param,
        search_time_ms_param,
        session_id_param
    ) RETURNING id INTO analytics_id;
    
    RETURN analytics_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON saved_searches TO authenticated;
GRANT ALL ON search_analytics TO authenticated;
GRANT SELECT ON popular_search_terms TO authenticated;
GRANT SELECT ON search_performance_metrics TO authenticated;
GRANT SELECT ON user_search_behavior TO authenticated;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION get_search_suggestions(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION record_search_analytics(UUID, TEXT, JSONB, INTEGER, INTEGER, TEXT) TO authenticated;