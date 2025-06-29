
-- Add plan enum type
CREATE TYPE public.customer_plan AS ENUM ('free', 'premium');

-- Add plan column to customers table
ALTER TABLE public.customers 
ADD COLUMN plan public.customer_plan NOT NULL DEFAULT 'free';

-- Add auto_enhance column to customers table
ALTER TABLE public.customers 
ADD COLUMN auto_enhance BOOLEAN NOT NULL DEFAULT false;

-- Add enhancement tracking columns to articles table
ALTER TABLE public.articles 
ADD COLUMN enhanced_by VARCHAR(50),
ADD COLUMN enhanced_at TIMESTAMP WITH TIME ZONE;

-- Add index for efficient querying of premium customers with auto_enhance enabled
CREATE INDEX idx_customers_premium_auto_enhance 
ON public.customers (plan, auto_enhance) 
WHERE plan = 'premium' AND auto_enhance = true;

-- Add index for enhanced articles tracking
CREATE INDEX idx_articles_enhanced 
ON public.articles (enhanced_by, enhanced_at) 
WHERE enhanced_by IS NOT NULL;
