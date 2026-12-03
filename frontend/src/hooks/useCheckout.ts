import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { ANALYTICS_EVENTS, trackEvent } from '../utils/analytics';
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

interface PaymentRequestEntry {
  controller: AbortController;
  promise: Promise<PaymentDetails>;
}

const isAbortError = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'name' in error &&
  (error as { name?: unknown }).name === 'AbortError';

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

  // One in-flight request per payment id, shared by the auto-resume effect and
  // explicit user actions. The controller lets the hook abort on unmount.
  const paymentRequestsRef = useRef(new Map<string, PaymentRequestEntry>());
  // Terminal responses are applied once. PENDING responses are idempotent and
  // may be re-applied, so closing the dialog and resuming reopens it.
  const appliedPaymentStateRef = useRef<string | null>(null);
  const settledPaymentIdsRef = useRef(new Set<string>());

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
        trackEvent(ANALYTICS_EVENTS.purchase, {
          amount: details.payment.amount,
          order_count: details.orders.length,
        });
        clearLocalState();
        void refreshCart();
        navigate(`/orders?payment=${paymentId}&status=success`, {
          replace: true,
        });
        return;
      }

      if (details.payment.status === 'FAILED') {
        trackEvent(ANALYTICS_EVENTS.paymentFailed, {
          amount: details.payment.amount,
          order_count: details.orders.length,
        });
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

  const requestPayment = useCallback((paymentId: string) => {
    const existing = paymentRequestsRef.current.get(paymentId);
    if (existing) {
      return { promise: existing.promise, reused: true };
    }

    const controller = new AbortController();
    const entry: PaymentRequestEntry = {
      controller,
      // The callback runs after `entry` is initialized, so referencing it here
      // is safe and lets the entry remove only itself from the map.
      promise: paymentApi
        .getPayment(paymentId, controller.signal)
        .finally(() => {
          if (paymentRequestsRef.current.get(paymentId) === entry) {
            paymentRequestsRef.current.delete(paymentId);
          }
        }),
    };

    paymentRequestsRef.current.set(paymentId, entry);
    return { promise: entry.promise, reused: false };
  }, []);

  const applyPaymentDetails = useCallback(
    (details: PaymentDetails) => {
      if (details.payment.status === 'PENDING') {
        setPaymentSession(toSession(details));
        setIsPaymentOpen(true);
        return;
      }

      // Applying the same terminal response twice would navigate twice, so
      // dedupe it while still allowing a second caller to observe the result.
      const paymentId = details.payment._id;
      const signature = `${paymentId}:${details.payment.status}`;
      if (appliedPaymentStateRef.current === signature) return;
      appliedPaymentStateRef.current = signature;

      settledPaymentIdsRef.current.add(paymentId);
      finishPayment(details);
    },
    [finishPayment]
  );

  const loadPayment = useCallback(
    async (paymentId: string) => {
      const request = requestPayment(paymentId);

      try {
        const details = await request.promise;
        applyPaymentDetails(details);
      } catch (caught) {
        // The originating caller reports failures once; a joiner stays silent.
        if (request.reused || isAbortError(caught)) return;
        toast.error('Could not load the payment', {
          description: getApiErrorMessage(caught),
        });
      }
    },
    [applyPaymentDetails, requestPayment]
  );

  useEffect(() => {
    if (!pendingPayment || paymentSession) return;

    const paymentId = pendingPayment._id;
    if (settledPaymentIdsRef.current.has(paymentId)) return;

    const request = requestPayment(paymentId);
    let active = true;

    request.promise
      .then((details) => {
        if (active) applyPaymentDetails(details);
      })
      .catch((caught) => {
        if (!active || request.reused || isAbortError(caught)) return;
        toast.error('Could not resume the pending payment', {
          description: getApiErrorMessage(caught),
        });
      });

    return () => {
      active = false;
    };
  }, [applyPaymentDetails, paymentSession, pendingPayment, requestPayment]);

  // Abort any in-flight payment lookup when the hook unmounts.
  useEffect(
    () => () => {
      for (const { controller } of paymentRequestsRef.current.values()) {
        controller.abort();
      }
      paymentRequestsRef.current.clear();
    },
    []
  );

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

      trackEvent(ANALYTICS_EVENTS.checkoutStarted, {
        amount: result.payment.amount,
        order_count: result.orders.length,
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
