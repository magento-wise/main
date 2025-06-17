
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Apple } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface ApplePayButtonProps {
  amount: number;
  currency?: string;
  planName: string;
}

const ApplePayButton = ({ amount, currency = 'usd', planName }: ApplePayButtonProps) => {
  const [loading, setLoading] = useState(false);
  const [isApplePayAvailable, setIsApplePayAvailable] = useState(false);
  const { user } = useAuth();

  // Check Apple Pay availability on component mount
  useEffect(() => {
    const checkApplePayAvailability = () => {
      if (window.ApplePaySession && window.ApplePaySession.canMakePayments()) {
        setIsApplePayAvailable(true);
      } else {
        setIsApplePayAvailable(false);
      }
    };

    checkApplePayAvailability();
  }, []);

  const handleApplePayClick = async () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to use Apple Pay",
        variant: "destructive"
      });
      return;
    }

    // Double-check Apple Pay availability
    if (!window.ApplePaySession || !window.ApplePaySession.canMakePayments()) {
      toast({
        title: "Apple Pay Not Available",
        description: "Apple Pay is not supported on this device or browser",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      // Call Supabase function to create Apple Pay session
      const { data, error } = await supabase.functions.invoke('create-apple-pay-session', {
        body: {
          amount: amount * 100, // Convert to cents
          currency,
          plan_name: planName
        }
      });

      if (error) throw error;

      // Create the payment request object
      const paymentRequest: ApplePayJS.ApplePayPaymentRequest = {
        countryCode: 'US',
        currencyCode: currency.toUpperCase(),
        supportedNetworks: ['visa', 'masterCard', 'amex'],
        merchantCapabilities: ['supports3DS'],
        total: {
          label: planName,
          amount: amount.toString()
        }
      };

      // Start Apple Pay session
      const session = new window.ApplePaySession(3, paymentRequest);

      session.onvalidatemerchant = async (event) => {
        try {
          const { data: validationData } = await supabase.functions.invoke('validate-apple-pay-merchant', {
            body: { validationURL: event.validationURL }
          });
          session.completeMerchantValidation(validationData);
        } catch (error) {
          console.error('Merchant validation failed:', error);
          session.abort();
          toast({
            title: "Payment Failed",
            description: "Merchant validation failed",
            variant: "destructive"
          });
        }
      };

      session.onpaymentauthorized = async (event) => {
        try {
          const { data: result } = await supabase.functions.invoke('process-apple-pay-payment', {
            body: {
              payment: event.payment,
              amount: amount * 100,
              currency,
              plan_name: planName
            }
          });

          if (result.success) {
            session.completePayment(window.ApplePaySession.STATUS_SUCCESS);
            toast({
              title: "Payment Successful",
              description: `Successfully subscribed to ${planName}`,
            });
            // Redirect to success page or refresh subscription status
            window.location.reload();
          } else {
            session.completePayment(window.ApplePaySession.STATUS_FAILURE);
            throw new Error(result.error || 'Payment failed');
          }
        } catch (error) {
          console.error('Payment processing failed:', error);
          session.completePayment(window.ApplePaySession.STATUS_FAILURE);
          toast({
            title: "Payment Failed",
            description: "There was an error processing your payment",
            variant: "destructive"
          });
        }
      };

      session.begin();
    } catch (error: any) {
      console.error('Apple Pay error:', error);
      toast({
        title: "Apple Pay Error",
        description: error.message || "Failed to initialize Apple Pay",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Don't render the button if Apple Pay is not available
  if (!isApplePayAvailable) {
    return null;
  }

  return (
    <Button
      onClick={handleApplePayClick}
      disabled={loading}
      className="w-full bg-black hover:bg-gray-800 text-white font-semibold py-3 flex items-center justify-center gap-2"
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Apple className="w-5 h-5" />
      )}
      {loading ? 'Processing...' : 'Apple Pay'}
    </Button>
  );
};

export default ApplePayButton;
