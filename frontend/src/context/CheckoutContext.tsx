import React, { createContext, useContext, useState } from 'react';
import { CheckoutData } from '@/types';

interface CheckoutContextType {
  checkoutData: CheckoutData;
  updateCheckoutData: (data: Partial<CheckoutData>) => void;
  currentStep: number;
  setCurrentStep: (step: number) => void;
  resetCheckout: () => void;
}

const defaultCheckoutData: CheckoutData = {
  customer: { name: '', email: '', phone: '' },
  shippingAddress: { street: '', city: '', state: '', zipCode: '', country: '' },
  billingAddress: { street: '', city: '', state: '', zipCode: '', country: '' },
  sameAsShipping: true,
  paymentMethod: '',
};

const CheckoutContext = createContext<CheckoutContextType | undefined>(undefined);

export function CheckoutProvider({ children }: { children: React.ReactNode }) {
  const [checkoutData, setCheckoutData] = useState<CheckoutData>(defaultCheckoutData);
  const [currentStep, setCurrentStep] = useState(1);

  const updateCheckoutData = (data: Partial<CheckoutData>) => {
    setCheckoutData(prev => ({ ...prev, ...data }));
  };

  const resetCheckout = () => {
    setCheckoutData(defaultCheckoutData);
    setCurrentStep(1);
  };

  return (
    <CheckoutContext.Provider
      value={{
        checkoutData,
        updateCheckoutData,
        currentStep,
        setCurrentStep,
        resetCheckout,
      }}
    >
      {children}
    </CheckoutContext.Provider>
  );
}

export function useCheckout() {
  const context = useContext(CheckoutContext);
  if (!context) {
    throw new Error('useCheckout must be used within a CheckoutProvider');
  }
  return context;
}
