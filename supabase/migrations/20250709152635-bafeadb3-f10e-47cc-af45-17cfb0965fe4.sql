-- Create missing customer record for content queue demo data
INSERT INTO public.customers (
  id,
  user_id,
  full_name,
  email,
  plan,
  created_at,
  updated_at
) VALUES (
  '55d15792-cfe2-4e07-b1dc-05ec726a8d4c',
  '65517b9b-945c-4a94-8f99-e6bc2f57f511', -- Using existing admin user
  'Demo Client - Tech Education',
  'demo@techeducation.com',
  'pro',
  now(),
  now()
) ON CONFLICT (id) DO NOTHING;