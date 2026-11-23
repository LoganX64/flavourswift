import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addressApi, type Address } from '../api/address.api';
import { checkoutApi } from '../api/checkout.api';
import {
  paymentApi,
  type PaymentDetails,
  type PaymentOutcome,
} from '../api/payment.api';
import { getMyProfile } from '../api/user.api';
import { useAuth } from './useAuth';
import { useCart } from './useCart';
import { getApiErrorMessage } from '../utils/api-error';
import { toast } from 'sonner';

export interface PaymentSession {
  paymentId: string;
  amount: number;
  orderCount: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
}

const toSession = (details: PaymentDetails): PaymentSession => ({
  paymentId: details.payment._id,
  amount: details.payment.amount,
  orderCount: details.orders.length,
  status: details.payment.status,
});

/**
 * Owns checkout data loading, profile/address gating and the demo payment
 * state machine. Components stay presentational and never call the API.
 */
export function useCheckout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    groups,
    summary,
    pendingPayment,
    refreshCart,
    clearLocalState,
    isLoading: isCartLoading,
    error: cartError,
  } = useCart();

  const [profile, setProfile] = useState(user);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [instructions, setInstructions] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentSession, setPaymentSession] = useState<PaymentSession | null>(null);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [payingOutcome, setPayingOutcome] = useState<PaymentOutcome | null>(null);

  const effectiveUser = profile ?? user;

  const loadAddresses = useCallback(async () => {
    try {
      const nextAddresses = await addressApi.getAll();
      setAddresses(nextAddresses);
      setAddressError(null);
    } catch (caught) {
      setAddressError(getApiErrorMessage(caught, 'Failed to load your addresses.'));
    }
  }, []);

  const loadCheckoutData = useCallback(async () => {
    setIsLoadingData(true);

    const [addressResult, profileResult] = await Promise.allSettled([
      addressApi.getAll(),
      getMyProfile(),
    ]);

    if (addressResult.status === 'fulfilled') {
      setAddresses(addressResult.value);
      setAddressError(null);
    } else {
      setAddressError(
        getApiErrorMessage(addressResult.reason, 'Failed to load your addresses.')
      );
    }

    if (profileResult.status === 'fulfilled') {
      setProfile(profileResult.value);
    }

    setIsLoadingData(false);
  }, []);

  useEffect(() => {
    let ignore = false;

    const load = async () => {
      // Defer state updates out of the effect body.
      await Promise.resolve();
      if (ignore) return;

      await loadCheckoutData();
      if (ignore) return;
      await refreshCart();
    };

    void load();

    return () => {
      ignore = true;
    };
  }, [loadCheckoutData, refreshCart]);

  const activeAddressId = useMemo(() => {
    if (selectedAddressId && addresses.some((address) => address._id === selectedAddressId)) {
      return selectedAddressId;
    }

    const defaultAddress = addresses.find((address) => address.isDefault) ?? addresses[0];
    return defaultAddress?._id ?? '';
  }, [addresses, selectedAddressId]);

  const hasName = Boolean(effectiveUser?.name?.trim());
  const hasPhone = Boolean(effectiveUser?.phone?.trim());
  const hasAddress = addresses.length > 0;
  const profileComplete = hasName && hasPhone && hasAddress;
  const hasAvailableItems = groups.some((group) =>
    group.items.some((item) => item.isAvailable)
  );
  const hasUnavailableItems = groups.some((group) =>
    group.items.some((item) => !item.isAvailable)
  );

  const finishPayment = useCallback(
    (details: PaymentDetails) => {
      setIsPaymentOpen(false);
      setPaymentSession(null);

      const paymentId = encodeURIComponent(details.payment._id);

      if (details.payment.status === 'SUCCESS') {
        clearLocalState();
        void refreshCart();
        navigate(`/orders?payment=${paymentId}&status=success`, {
          replace: true,
        });
        return;
      }

      if (details.payment.status === 'FAILED') {
        void refreshCart();
        navigate(`/orders?payment=${paymentId}&status=failed`, {
          replace: true,
        });
        return;
      }

      setPaymentSession(toSession(details));
    },
    [clearLocalState, navigate, refreshCart]
  );

  const loadPayment = useCallback(
    async (paymentId: string) => {
      try {
        const details = await paymentApi.getPayment(paymentId);

        if (details.payment.status === 'PENDING') {
          setPaymentSession(toSession(details));
          setIsPaymentOpen(true);
        } else {
          finishPayment(details);
        }
      } catch (caught) {
        toast.error('Could not load the payment', {
          description: getApiErrorMessage(caught),
        });
      }
    },
    [finishPayment]
  );

  useEffect(() => {
    if (!pendingPayment || paymentSession) return;

    let ignore = false;
    const paymentId = pendingPayment._id;

    paymentApi
      .getPayment(paymentId)
      .then((details) => {
        if (ignore) return;

        if (details.payment.status === 'PENDING') {
          setPaymentSession(toSession(details));
          setIsPaymentOpen(true);
        } else {
          finishPayment(details);
        }
      })
      .catch((caught) => {
        if (ignore) return;
        toast.error('Could not resume the pending payment', {
          description: getApiErrorMessage(caught),
        });
      });

    return () => {
      ignore = true;
    };
  }, [finishPayment, paymentSession, pendingPayment]);

  const placeOrder = useCallback(async () => {
    if (!activeAddressId) {
      toast.error('Choose a delivery address first.');
      return;
    }

    if (!hasAvailableItems) {
      toast.error('Your cart has no available items. Update your cart first.');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await checkoutApi.checkout({
        addressId: activeAddressId,
        deliveryInstructions: instructions.trim() || undefined,
      });

      setPaymentSession({
        paymentId: result.payment._id,
        amount: result.payment.amount,
        orderCount: result.orders.length,
        status: result.payment.status,
      });
      setIsPaymentOpen(true);

      if (result.resumed) {
        toast.info('Resuming your pending payment.');
      }

      void refreshCart();
    } catch (caught) {
      toast.error('Could not place your order', {
        description: getApiErrorMessage(caught),
      });
      void refreshCart();
    } finally {
      setIsSubmitting(false);
    }
  }, [activeAddressId, hasAvailableItems, instructions, refreshCart]);

  const confirmPayment = useCallback(
    async (outcome: PaymentOutcome) => {
      if (!paymentSession) return;

      setPayingOutcome(outcome);

      try {
        const details = await paymentApi.demoConfirmPayment(
          paymentSession.paymentId,
          outcome
        );
        finishPayment(details);
      } catch (caught) {
        toast.error('Payment confirmation failed', {
          description: getApiErrorMessage(caught),
        });
      } finally {
        setPayingOutcome(null);
      }
    },
    [finishPayment, paymentSession]
  );

  const resumePendingPayment = useCallback(() => {
    if (!pendingPayment) return;
    void loadPayment(pendingPayment._id);
  }, [loadPayment, pendingPayment]);

  return {
    user: effectiveUser,
    profileComplete,
    hasName,
    hasPhone,
    hasAddress,
    addresses,
    isLoadingData,
    addressError,
    reloadAddresses: loadAddresses,
    activeAddressId,
    setSelectedAddressId,
    instructions,
    setInstructions,
    groups,
    summary,
    pendingPayment,
    isCartLoading,
    cartError,
    hasAvailableItems,
    hasUnavailableItems,
    isSubmitting,
    paymentSession,
    isPaymentOpen,
    setIsPaymentOpen,
    payingOutcome,
    placeOrder,
    confirmPayment,
    resumePendingPayment,
    refreshCart,
  };
}
