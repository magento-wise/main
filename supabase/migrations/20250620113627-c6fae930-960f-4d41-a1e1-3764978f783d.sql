
-- Create developer_accounts table to store additional developers
CREATE TABLE public.developer_accounts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  added_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.developer_accounts ENABLE ROW LEVEL SECURITY;

-- Create policies for developer_accounts table
CREATE POLICY "Owner can view all developer accounts" 
  ON public.developer_accounts 
  FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM public.owner_config 
      WHERE owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can insert developer accounts" 
  ON public.developer_accounts 
  FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.owner_config 
      WHERE owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can update developer accounts" 
  ON public.developer_accounts 
  FOR UPDATE 
  USING (
    EXISTS (
      SELECT 1 FROM public.owner_config 
      WHERE owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can delete developer accounts" 
  ON public.developer_accounts 
  FOR DELETE 
  USING (
    EXISTS (
      SELECT 1 FROM public.owner_config 
      WHERE owner_user_id = auth.uid()
    )
  );

-- Add unique constraint to prevent duplicate developer entries
ALTER TABLE public.developer_accounts ADD CONSTRAINT unique_developer_user_id UNIQUE (user_id);

-- Create trigger to automatically update the updated_at column
CREATE OR REPLACE FUNCTION update_developer_accounts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_developer_accounts_updated_at_trigger
    BEFORE UPDATE ON public.developer_accounts
    FOR EACH ROW
    EXECUTE FUNCTION update_developer_accounts_updated_at();
