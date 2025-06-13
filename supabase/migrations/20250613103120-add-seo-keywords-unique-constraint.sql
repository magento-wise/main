
-- Add unique constraint to seo_keywords table to prevent duplicate keywords per customer
ALTER TABLE seo_keywords 
ADD CONSTRAINT seo_keywords_customer_keyword_unique 
UNIQUE (customer_id, keyword_text);

-- Now insert the test SEO keywords for the test client
INSERT INTO seo_keywords (
    customer_id,
    keyword_text,
    keyword_type,
    is_primary,
    priority_order,
    created_at
) 
SELECT 
    c.id,
    keyword,
    CASE WHEN keyword IN ('React', 'TypeScript', 'AI Tools') THEN 'primary' ELSE 'secondary' END,
    CASE WHEN keyword IN ('React', 'TypeScript', 'AI Tools') THEN true ELSE false END,
    ROW_NUMBER() OVER (ORDER BY keyword),
    NOW()
FROM clients c
CROSS JOIN (
    VALUES 
    ('React'),
    ('TypeScript'), 
    ('AI Tools'),
    ('JavaScript'),
    ('Web Development'),
    ('Social Media Marketing'),
    ('Programming'),
    ('Frontend Development'),
    ('Marketing Automation'),
    ('Content Creation')
) AS keywords(keyword)
WHERE c.email = 'yacov@ygl.co.il'
ON CONFLICT (customer_id, keyword_text) DO NOTHING;
