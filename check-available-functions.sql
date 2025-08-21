-- Check what approval functions are available in the database

-- List all functions that contain 'approve' in the name
SELECT 
  routine_name,
  routine_type,
  data_type as return_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name LIKE '%approve%'
ORDER BY routine_name;

-- Check the parameters for each approval function
SELECT 
  r.routine_name,
  p.parameter_name,
  p.data_type,
  p.parameter_default,
  p.ordinal_position
FROM information_schema.routines r
JOIN information_schema.parameters p ON r.specific_name = p.specific_name
WHERE r.routine_schema = 'public' 
  AND r.routine_name LIKE '%approve%'
  AND p.specific_schema = 'public'
ORDER BY r.routine_name, p.ordinal_position;

-- Check if approve_preview_safely exists and its parameters
SELECT 
  routine_name,
  routine_type,
  data_type as return_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name = 'approve_preview_safely';

-- Check parameters for approve_preview_safely
SELECT 
  parameter_name,
  data_type,
  parameter_default,
  ordinal_position
FROM information_schema.parameters 
WHERE specific_schema = 'public' 
  AND specific_name = 'approve_preview_safely'
ORDER BY ordinal_position; 