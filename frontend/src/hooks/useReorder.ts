import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import type { OrderItem } from '@/api/order.api';
import { useCart } from '@/hooks/useCart';
import { getApiErrorMessage } from '@/utils/api-error';

export interface ReorderableOrder {
  _id: string;
  items: Pick<OrderItem, 'menuItemId' | 'name' | 'quantity'>[];
}

export interface ReorderResult {
  addedCount: number;
  skipped: string[];
}

/**
 * Adds every item from a previous order to the server-backed cart at current
 * prices. Items that are unavailable are reported honestly instead of being
 * silently dropped.
 */
export function useReorder() {
  const { addItem } = useCart();
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  const reorder = useCallback(
    async (order: ReorderableOrder): Promise<ReorderResult> => {
      setReorderingId(order._id);

      const skipped: string[] = [];
      const errors: string[] = [];
      let addedCount = 0;

      try {
        for (const item of order.items) {
          try {
            await addItem(item.menuItemId, item.quantity);
            addedCount += 1;
          } catch (caught) {
            skipped.push(item.name);
            errors.push(
              getApiErrorMessage(caught, `${item.name} could not be added.`)
            );
          }
        }
      } finally {
        setReorderingId(null);
      }

      if (addedCount === 0) {
        toast.error(errors[0] ?? 'None of these items are available right now.', {
          description:
            skipped.length > 0
              ? `Skipped: ${skipped.join(', ')}`
              : undefined,
        });
        return { addedCount, skipped };
      }

      if (skipped.length > 0) {
        toast.warning('Some items could not be added', {
          description: `Added ${addedCount} item${
            addedCount === 1 ? '' : 's'
          }. Skipped: ${skipped.join(', ')}`,
        });
      } else {
        toast.success('Items added to your cart');
      }

      return { addedCount, skipped };
    },
    [addItem]
  );

  return { reorder, reorderingId };
}
