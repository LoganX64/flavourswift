import {
  cartApi,
  type CartResponse,
  type GuestCartItem,
} from '../api/cart.api';

export const GUEST_CART_STORAGE_KEY = 'flavorswift_guest_cart';

const MAX_QUANTITY = 99;
const MAX_LINES = 100;
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

const normalizeLines = (items: GuestCartItem[]): GuestCartItem[] => {
  const quantities = new Map<string, number>();

  for (const item of items) {
    if (
      !item ||
      typeof item.menuItemId !== 'string' ||
      !OBJECT_ID_PATTERN.test(item.menuItemId) ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1
    ) {
      continue;
    }

    const nextQuantity = Math.min(
      MAX_QUANTITY,
      (quantities.get(item.menuItemId) ?? 0) + item.quantity
    );

    quantities.set(item.menuItemId, nextQuantity);
  }

  return Array.from(quantities, ([menuItemId, quantity]) => ({
    menuItemId,
    quantity,
  })).slice(0, MAX_LINES);
};

/** Read and sanitize the guest cart from localStorage. */
export function readGuestCart(): GuestCartItem[] {
  try {
    const raw = window.localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return normalizeLines(parsed as GuestCartItem[]);
  } catch {
    return [];
  }
}

/** Persist the guest cart. An empty cart removes the key entirely. */
export function saveGuestCart(items: GuestCartItem[]): void {
  const normalized = normalizeLines(items);

  try {
    if (normalized.length === 0) {
      window.localStorage.removeItem(GUEST_CART_STORAGE_KEY);
      return;
    }

    window.localStorage.setItem(
      GUEST_CART_STORAGE_KEY,
      JSON.stringify(normalized)
    );
  } catch {
    // Storage can be unavailable (private mode or quota); the in-memory cart
    // still works for the current page session.
  }
}

export function addGuestCartLine(
  lines: GuestCartItem[],
  menuItemId: string,
  quantity = 1
): GuestCartItem[] {
  if (!OBJECT_ID_PATTERN.test(menuItemId)) return normalizeLines(lines);

  const normalized = normalizeLines(lines);
  const existing = normalized.find((line) => line.menuItemId === menuItemId);

  if (existing) {
    return normalized.map((line) =>
      line.menuItemId === menuItemId
        ? {
            ...line,
            quantity: Math.min(
              MAX_QUANTITY,
              line.quantity + Math.max(1, Math.floor(quantity))
            ),
          }
        : line
    );
  }

  return [
    ...normalized,
    {
      menuItemId,
      quantity: Math.min(MAX_QUANTITY, Math.max(1, Math.floor(quantity))),
    },
  ].slice(0, MAX_LINES);
}

export function updateGuestCartLine(
  lines: GuestCartItem[],
  menuItemId: string,
  quantity: number
): GuestCartItem[] {
  if (quantity <= 0) return removeGuestCartLine(lines, menuItemId);

  return normalizeLines(lines).map((line) =>
    line.menuItemId === menuItemId
      ? {
          ...line,
          quantity: Math.min(MAX_QUANTITY, Math.max(1, Math.floor(quantity))),
        }
      : line
  );
}

export function removeGuestCartLine(
  lines: GuestCartItem[],
  menuItemId: string
): GuestCartItem[] {
  return normalizeLines(lines).filter(
    (line) => line.menuItemId !== menuItemId
  );
}

/** Keep other tabs in sync. The storage event never fires in the writer tab. */
export function subscribeToGuestCart(listener: () => void): () => void {
  const handler = (event: StorageEvent) => {
    if (event.key === GUEST_CART_STORAGE_KEY) listener();
  };

  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}

let mergePromise: Promise<CartResponse | null> | null = null;

/**
 * Merge the local guest cart into the signed-in customer's MongoDB cart.
 * The guest key is cleared only after a successful merge; a rejected merge
 * (for example while a payment is pending) keeps the local items intact.
 */
export function mergeGuestCartIntoAccount(): Promise<CartResponse | null> {
  if (!mergePromise) {
    mergePromise = (async () => {
      const items = readGuestCart();
      if (items.length === 0) return null;

      const cart = await cartApi.mergeCart(items);
      saveGuestCart([]);
      return cart;
    })().finally(() => {
      mergePromise = null;
    });
  }

  return mergePromise;
}
