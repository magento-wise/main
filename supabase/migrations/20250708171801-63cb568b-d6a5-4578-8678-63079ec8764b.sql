-- Update the sender email configuration
UPDATE public.email_configuration 
SET setting_value = 'noreply@authorityrank.app' 
WHERE setting_key = 'sender_email';