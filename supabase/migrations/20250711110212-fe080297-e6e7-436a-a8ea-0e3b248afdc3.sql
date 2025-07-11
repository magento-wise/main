-- Enable pg_net extension for HTTP requests
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Set the service role key for database functions
-- This allows the trigger to call edge functions
ALTER DATABASE postgres SET "app.service_role_key" TO 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.3kT7W-HPB_U7TLrwV9O5oPVOkcv4qCX10JtUwJJ_PGI';