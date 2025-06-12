
-- Add advanced targeting fields to customers table
ALTER TABLE public.customers 
ADD COLUMN audience_challenges text[] DEFAULT '{}',
ADD COLUMN audience_aspirations text DEFAULT NULL;

-- Add website analysis data storage for better suggestions
ALTER TABLE public.customers 
ADD COLUMN website_analysis_data jsonb DEFAULT '{}';

-- Update the updated_at timestamp when these fields change
CREATE OR REPLACE FUNCTION update_customer_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for customers table if it doesn't exist
DROP TRIGGER IF EXISTS update_customers_updated_at ON public.customers;
CREATE TRIGGER update_customers_updated_at
    BEFORE UPDATE ON public.customers
    FOR EACH ROW
    EXECUTE FUNCTION update_customer_updated_at();
