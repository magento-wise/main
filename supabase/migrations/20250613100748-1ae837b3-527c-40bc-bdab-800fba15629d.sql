
-- First, let's add a test client to associate the videos with
INSERT INTO clients (
    id,
    email,
    name,
    wordpress_url,
    wordpress_api_key,
    plan_tier,
    status,
    created_at
) VALUES (
    gen_random_uuid(),
    'yacov@ygl.co.il',
    'Yacov Test Client',
    'https://social-ninja.co',
    'test_api_key_123',
    'Premium',
    'active',
    NOW()
) ON CONFLICT (email) DO NOTHING;

-- Get the client ID for the next inserts
WITH client_info AS (
    SELECT id FROM clients WHERE email = 'yacov@ygl.co.il' LIMIT 1
)
-- Now add test videos to the content queue
INSERT INTO content_queue (
    client_id,
    video_id,
    video_title,
    channel,
    transcript,
    status,
    priority,
    topic,
    created_at,
    scheduled_for
) 
SELECT 
    c.id,
    'dQw4w9WgXcQ_test',
    'Building Modern React Applications with TypeScript',
    'TechEducation Channel',
    'Welcome to this comprehensive React and TypeScript tutorial. In this video, we will explore the fundamentals of building modern web applications. We will start with setting up a React project with TypeScript, then move on to component architecture, state management with hooks, and best practices for scalable application development. You will learn about useState, useEffect, custom hooks, context API, and how to integrate with external APIs. By the end of this tutorial, you will have a solid understanding of React development patterns.',
    'pending',
    1,
    'React Development',
    NOW(),
    NOW()
FROM client_info c;

-- Add another test video
WITH client_info AS (
    SELECT id FROM clients WHERE email = 'yacov@ygl.co.il' LIMIT 1
)
INSERT INTO content_queue (
    client_id,
    video_id,
    video_title,
    channel,
    transcript,
    status,
    priority,
    topic,
    created_at,
    scheduled_for
) 
SELECT 
    c.id,
    'abc123_social_media',
    'AI Tools for Social Media Marketing Success',
    'Marketing AI Hub',
    'In this video, we explore cutting-edge AI tools that are revolutionizing social media marketing. We will cover automated content creation, intelligent scheduling, audience analysis, and performance optimization. These tools can help businesses increase their social media ROI by 300% or more. We will demonstrate practical applications using real-world examples and show you how to implement these strategies in your own marketing campaigns.',
    'pending',
    2,
    'AI Marketing',
    NOW(),
    NOW()
FROM client_info c;

-- Verify the data was added
SELECT 
    video_id,
    video_title,
    status,
    priority,
    topic,
    channel,
    created_at
FROM content_queue 
ORDER BY priority, created_at;
