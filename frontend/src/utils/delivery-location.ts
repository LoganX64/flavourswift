const STORAGE_KEY = 'foodieflow_delivery_location';

export const DELIVERY_LOCATION_EVENT = 'deliveryLocationUpdated';

export interface DeliveryLocation {
  pincode: string;
  label: string;
}

/**
 * Reads the guest-saved browsing location. Invalid or empty payloads are
 * treated as no saved location.
 */
export function getSavedDeliveryLocation(): DeliveryLocation | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<DeliveryLocation>;
    const pincode =
      typeof parsed.pincode === 'string' ? parsed.pincode.trim() : '';
    if (!pincode) return null;

    const label =
      typeof parsed.label === 'string' && parsed.label.trim().length > 0
        ? parsed.label.trim()
        : `Delivery to ${pincode}`;

    return { pincode, label };
  } catch {
    return null;
  }
}

export function saveDeliveryLocation(
  location: DeliveryLocation
): DeliveryLocation {
  const pincode = location.pincode.trim();
  if (!pincode) {
    clearDeliveryLocation();
    return { pincode: '', label: '' };
  }

  const next: DeliveryLocation = {
    pincode,
    label: location.label.trim() || `Delivery to ${pincode}`,
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(DELIVERY_LOCATION_EVENT));
  return next;
}

export function clearDeliveryLocation(): void {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(DELIVERY_LOCATION_EVENT));
}
