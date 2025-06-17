
CREATE OR REPLACE FUNCTION process_payment(user_id uuid, amount numeric)
RETURNS void AS $$
BEGIN
    INSERT INTO transactions (user_id, amount, status)
    VALUES (user_id, amount, 'pending');
    -- Add logic to process payment with your payment processor here
END;
$$ LANGUAGE plpgsql;
