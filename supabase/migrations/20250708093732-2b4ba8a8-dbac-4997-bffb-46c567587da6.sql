-- Add welcome popup tracking to customers table
ALTER TABLE public.customers 
ADD COLUMN welcome_popup_seen boolean NOT NULL DEFAULT false;

-- Add updated_at trigger if not already exists for customers table
-- (This should already exist based on the current schema but adding as safety)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger 
        WHERE tgname = 'update_customers_updated_at_trigger'
    ) THEN
        CREATE TRIGGER update_customers_updated_at_trigger
        BEFORE UPDATE ON public.customers
        FOR EACH ROW EXECUTE FUNCTION public.update_customers_updated_at();
    END IF;
END $$;