import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { addressApi } from '@/api/address.api';
import { useAuth } from '@/hooks/useAuth';
import {
  DELIVERY_LOCATION_EVENT,
  clearDeliveryLocation,
  getSavedDeliveryLocation,
  saveDeliveryLocation,
  type DeliveryLocation,
} from '@/utils/delivery-location';

/**
 * Browsing location priority:
 * URL `?pincode=` → saved guest location → customer default address →
 * no pincode (browse all).
 *
 * Guests can set a pincode without signing in. The location is a browsing
 * filter only; checkout keeps using saved addresses.
 */
export function useDeliveryLocation() {
  const [searchParams] = useSearchParams();
  const urlPincode = searchParams.get('pincode')?.trim() ?? '';
  const { isAuthenticated, role } = useAuth();

  const [saved, setSaved] = useState<DeliveryLocation | null>(() =>
    getSavedDeliveryLocation()
  );
  const [defaultPincode, setDefaultPincode] = useState('');

  useEffect(() => {
    const sync = () => setSaved(getSavedDeliveryLocation());
    window.addEventListener(DELIVERY_LOCATION_EVENT, sync);
    return () => window.removeEventListener(DELIVERY_LOCATION_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!isAuthenticated || role !== 'customer') return;

    let cancelled = false;

    const loadDefaultAddress = async () => {
      try {
        const addresses = await addressApi.getAll();
        const preferred =
          addresses.find((address) => address.isDefault) ?? addresses[0];
        if (!cancelled && preferred) {
          setDefaultPincode(preferred.pincode);
        }
      } catch {
        // Browsing must never be blocked by address loading failures.
      }
    };

    void loadDefaultAddress();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, role]);

  // A URL pincode is the strongest signal; persist it for later visits.
  useEffect(() => {
    if (!urlPincode) return;

    const existing = getSavedDeliveryLocation();
    if (existing?.pincode === urlPincode) return;

    saveDeliveryLocation({
      pincode: urlPincode,
      label: `Delivery to ${urlPincode}`,
    });
  }, [urlPincode]);

  const location = useMemo<DeliveryLocation | null>(() => {
    if (urlPincode) {
      return {
        pincode: urlPincode,
        label:
          saved?.pincode === urlPincode
            ? saved.label
            : `Delivery to ${urlPincode}`,
      };
    }

    if (saved) return saved;

    if (defaultPincode) {
      return {
        pincode: defaultPincode,
        label: `Delivery to ${defaultPincode}`,
      };
    }

    return null;
  }, [urlPincode, saved, defaultPincode]);

  const setLocation = useCallback((pincode: string, label?: string) => {
    const trimmed = pincode.trim();
    if (!trimmed) {
      clearDeliveryLocation();
      return;
    }

    saveDeliveryLocation({
      pincode: trimmed,
      label: label?.trim() || `Delivery to ${trimmed}`,
    });
  }, []);

  return {
    location,
    setLocation,
    clearLocation: clearDeliveryLocation,
  };
}
