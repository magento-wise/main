
-- Drop the clients table since data has been migrated to customers table
-- First check if there's any remaining data that wasn't migrated
DO $$
DECLARE
    unmigrated_count INTEGER;
BEGIN
    -- Check if clients table exists
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'clients' AND table_schema = 'public') THEN
        -- Count any clients not in customers table
        SELECT COUNT(*) INTO unmigrated_count
        FROM clients c
        WHERE NOT EXISTS (
            SELECT 1 FROM customers cu WHERE cu.email = c.email
        );
        
        IF unmigrated_count > 0 THEN
            RAISE NOTICE 'Found % unmigrated clients. Please review before dropping table.', unmigrated_count;
        ELSE
            RAISE NOTICE 'All clients have been migrated to customers table. Safe to drop.';
        END IF;
    END IF;
END $$;

-- Drop the clients_backup_data view first (if it exists)
DROP VIEW IF EXISTS clients_backup_data;

-- Drop the clients table (this will also drop any dependencies)
DROP TABLE IF EXISTS clients CASCADE;

-- Clean up any remaining references or functions that might reference the clients table
-- (This is a safety measure in case there are any remaining dependencies)
