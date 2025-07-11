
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
  onPaymentSuccess?: () => void;
}

const ApplePayButton = ({ amount, currency = 'usd', planName, onPaymentSuccess }: ApplePayButtonProps) => {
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

  // Function to call the process_payment database function
  const processPayment = async (userId: string, paymentAmount: number) => {
    try {
      const { error } = await supabase.rpc('process_payment', {
        user_id: userId,
        amount: paymentAmount
      } as any);

      if (error) {
        console.error('Error calling process_payment function:', error);
        throw error;
      }

      console.log('Payment processing initiated successfully');
    } catch (error) {
      console.error('Failed to process payment:', error);
      throw error;
    }
  };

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
          // Call your backend to validate the merchant
          const { data: validationData, error } = await supabase.functions.invoke('validate-apple-pay-merchant', {
            body: { validationURL: event.validationURL }
          });
          
          if (error) throw error;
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
          console.log('Apple Pay payment authorized, processing payment...');
          
          // First, call our process_payment function to create the transaction record
          await processPayment(user.id, amount);

          // Then process the actual payment with Apple Pay
          const { data: result, error } = await supabase.functions.invoke('process-apple-pay-payment', {
            body: {
              payment: event.payment,
              amount: amount,
              currency,
              plan_name: planName,
              user_id: user.id
            }
          });

          if (error) throw error;

          if (result?.success) {
            session.completePayment(window.ApplePaySession.STATUS_SUCCESS);
            
            toast({
              title: "Payment Successful",
              description: `Successfully subscribed to ${planName}`,
            });
            
            // Trigger success callback instead of page reload
            setTimeout(() => {
              if (onPaymentSuccess) {
                onPaymentSuccess(); // Call parent component to refresh data
              } else {
                // Fallback: refresh current page data programmatically
                window.location.reload();
              }
            }, 2000);
          } else {
            session.completePayment(window.ApplePaySession.STATUS_FAILURE);
            throw new Error(result?.error || 'Payment failed');
          }
        } catch (error) {
          console.error('Payment processing failed:', error);
          session.completePayment(window.ApplePaySession.STATUS_FAILURE);
          
          toast({
            title: "Payment Failed",
            description: "There was an error processing your payment. Please try again.",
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
