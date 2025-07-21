-- Fix content_queue table to properly reference customers instead of clients
-- First, add the customer_id column if it doesn't exist
ALTER TABLE content_queue ADD COLUMN IF NOT EXISTS customer_id UUID;

-- Create a foreign key constraint to customers table
ALTER TABLE content_queue ADD CONSTRAINT fk_content_queue_customer 
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;

-- If there are any existing records with client_id, we could migrate them
-- but since this appears to be a development/staging environment, we'll clean up
UPDATE content_queue SET customer_id = client_id WHERE client_id IS NOT NULL AND customer_id IS NULL;

-- Now we can safely drop the old client_id column
ALTER TABLE content_queue DROP COLUMN IF EXISTS client_id;