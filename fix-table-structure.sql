-- Check what users and data you have
SELECT 
    'FINAL STATUS' as step,
    (SELECT COUNT(*) FROM auth.users) as users_count,
    (SELECT COUNT(*) FROM public.customers) as customers_count,
    (SELECT COUNT(*) FROM public.youtube_channels) as channels_count,
    (SELECT COUNT(*) FROM public.custom_instructions) as instructions_count;