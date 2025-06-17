
-- Create a table for Apple Pay transactions
CREATE TABLE public.transactions (
    id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    amount numeric NOT NULL,
    status text NOT NULL DEFAULT 'pending',
    currency text NOT NULL DEFAULT 'usd',
    plan_name text,
    payment_method text DEFAULT 'apple_pay',
    stripe_payment_intent_id text,
    apple_pay_transaction_id text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- Create the policies with correct syntax
CREATE POLICY "Allow users to insert their own transactions"
ON public.transactions
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Allow users to select their own transactions"
ON public.transactions
FOR SELECT
USING (user_id = auth.uid());

-- Create an index on user_id for performance
CREATE INDEX idx_transactions_user_id ON public.transactions(user_id);

-- Create an index on status for filtering
CREATE INDEX idx_transactions_status ON public.transactions(status);

-- Add a trigger to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_transactions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_transactions_updated_at_trigger
    BEFORE UPDATE ON public.transactions
    FOR EACH ROW
    EXECUTE FUNCTION update_transactions_updated_at();
