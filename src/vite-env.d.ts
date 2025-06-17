
/// <reference types="vite/client" />

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'stripe-buy-button': {
        'buy-button-id': string;
        'publishable-key': string;
      };
    }
  }

  // Apple Pay Session API types
  interface Window {
    ApplePaySession?: typeof ApplePaySession;
  }

  interface ApplePaySessionConstructor {
    new (version: number, paymentRequest: ApplePayJS.ApplePayPaymentRequest): ApplePaySession;
    canMakePayments(): boolean;
    STATUS_SUCCESS: number;
    STATUS_FAILURE: number;
  }

  declare var ApplePaySession: ApplePaySessionConstructor;

  namespace ApplePayJS {
    interface ApplePayPaymentRequest {
      countryCode: string;
      currencyCode: string;
      supportedNetworks: string[];
      merchantCapabilities: string[];
      total: ApplePayLineItem;
    }

    interface ApplePayLineItem {
      label: string;
      amount: string;
    }

    interface ApplePayValidateMerchantEvent {
      validationURL: string;
    }

    interface ApplePayPaymentAuthorizedEvent {
      payment: any;
    }
  }

  interface ApplePaySession {
    onvalidatemerchant: ((event: ApplePayJS.ApplePayValidateMerchantEvent) => void) | null;
    onpaymentauthorized: ((event: ApplePayJS.ApplePayPaymentAuthorizedEvent) => void) | null;
    begin(): void;
    abort(): void;
    completeMerchantValidation(merchantSession: any): void;
    completePayment(status: number): void;
  }
}

export {};
