-- Add missing updated_at column to youtube_channels table
ALTER TABLE public.youtube_channels 
ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Create trigger to automatically update the updated_at column
CREATE TRIGGER update_youtube_channels_updated_at
    BEFORE UPDATE ON public.youtube_channels
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();