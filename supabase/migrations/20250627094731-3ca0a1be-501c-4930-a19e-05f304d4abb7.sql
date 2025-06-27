
-- Add last_login tracking to profiles table
ALTER TABLE public.profiles 
ADD COLUMN last_login TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Create user_sessions table to track login history
CREATE TABLE public.user_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  login_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security for user_sessions
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

-- Create policies for user_sessions
CREATE POLICY "Users can view their own sessions" 
  ON public.user_sessions 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sessions" 
  ON public.user_sessions 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Create notifications table for tracking various notification types
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  customer_id UUID REFERENCES customers(id),
  type TEXT NOT NULL, -- 'article_preview', 'article_ready', etc.
  title TEXT NOT NULL,
  message TEXT,
  data JSONB DEFAULT '{}',
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE
);

-- Add Row Level Security for notifications
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create policies for notifications
CREATE POLICY "Users can view their own notifications" 
  ON public.notifications 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" 
  ON public.notifications 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create function to automatically create notifications when article previews are created
CREATE OR REPLACE FUNCTION create_preview_notification()
RETURNS TRIGGER AS $$
DECLARE
  customer_user_id UUID;
BEGIN
  -- Get the user_id for this customer
  SELECT user_id INTO customer_user_id 
  FROM customers 
  WHERE id = NEW.customer_id;
  
  -- Create notification
  INSERT INTO notifications (
    user_id,
    customer_id,
    type,
    title,
    message,
    data
  ) VALUES (
    customer_user_id,
    NEW.customer_id,
    'article_preview',
    'New Article Preview Ready',
    'A new article preview is ready for your review: ' || NEW.suggested_title,
    jsonb_build_object(
      'preview_id', NEW.id,
      'video_title', NEW.video_title,
      'channel_name', NEW.channel_name
    )
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for article preview notifications
CREATE TRIGGER article_preview_notification_trigger
  AFTER INSERT ON article_previews
  FOR EACH ROW
  EXECUTE FUNCTION create_preview_notification();

-- Create function to update last_login timestamp
CREATE OR REPLACE FUNCTION update_last_login()
RETURNS TRIGGER AS $$
BEGIN
  -- Update last_login in profiles table
  UPDATE profiles 
  SET last_login = now() 
  WHERE id = NEW.id;
  
  -- Insert session record
  INSERT INTO user_sessions (user_id, login_at) 
  VALUES (NEW.id, now());
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update last_login on auth events
CREATE TRIGGER update_user_last_login
  AFTER UPDATE ON auth.users
  FOR EACH ROW
  WHEN (OLD.last_sign_in_at IS DISTINCT FROM NEW.last_sign_in_at)
  EXECUTE FUNCTION update_last_login();
