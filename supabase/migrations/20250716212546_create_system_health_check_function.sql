-- עדכון system_config עם זמן נוכחי
UPDATE system_config 
SET 
  last_global_check = NOW(),
  monitoring_interval_hours = 1,
  enable_auto_monitoring = true
WHERE id = (SELECT id FROM system_config ORDER BY id DESC LIMIT 1);

-- אם אין רשומה, ניצור אחת
INSERT INTO system_config (
  enable_auto_monitoring,
  last_global_check,
  monitoring_interval_hours,
  default_content_priority,
  max_concurrent_processing
) 
SELECT 
  true,
  NOW(),
  1,
  50,
  5
WHERE NOT EXISTS (SELECT 1 FROM system_config);

-- יצירת פונקציה לעדכון אוטומטי של last_global_check
CREATE OR REPLACE FUNCTION update_system_health_check()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  -- עדכון הזמן האחרון של בדיקה
  UPDATE system_config 
  SET last_global_check = NOW()
  WHERE id = (SELECT id FROM system_config ORDER BY id DESC LIMIT 1);
  
  -- אם אין רשומה, ניצור אחת
  INSERT INTO system_config (
    enable_auto_monitoring,
    last_global_check,
    monitoring_interval_hours,
    default_content_priority,
    max_concurrent_processing
  ) 
  SELECT 
    true,
    NOW(),
    1,
    50,
    5
  WHERE NOT EXISTS (SELECT 1 FROM system_config);
END;
$$;