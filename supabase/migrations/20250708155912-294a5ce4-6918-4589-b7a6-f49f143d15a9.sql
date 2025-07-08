-- Create table for storing channel-specific user preferences
CREATE TABLE public.channel_preferences (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    channel_id TEXT NOT NULL, -- YouTube channel ID
    historical_processing_time_range TEXT NOT NULL DEFAULT '6months',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(user_id, channel_id)
);

-- Enable RLS
ALTER TABLE public.channel_preferences ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can manage their own channel preferences"
ON public.channel_preferences
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_channel_preferences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_channel_preferences_updated_at
    BEFORE UPDATE ON public.channel_preferences
    FOR EACH ROW
    EXECUTE FUNCTION public.update_channel_preferences_updated_at();