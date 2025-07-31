-- Add timezone column to customers table
ALTER TABLE customers ADD COLUMN IF NOT EXISTS timezone VARCHAR(50) DEFAULT 'UTC';

-- Add comment to explain the column
COMMENT ON COLUMN customers.timezone IS 'User timezone preference for displaying dates and times';
