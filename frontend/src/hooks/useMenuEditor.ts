import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  createMenuItem,
  deleteMenuItem,
  getMyMenu,
  updateMenuItem,
  type MenuItem,
} from '@/api/menu.api';
import {
  createCategory,
  deleteCategoryApi,
  getMyCategories,
  type Category,
} from '@/api/category.api';
import { getRestaurantMe, type Restaurant } from '@/api/restaurant.api';
import { getApiErrorMessage } from '@/utils/api-error';

/**
 * Owns the menu editor data and mutations. Components stay presentational
 * and only manage dialog/form state.
 */
export function useMenuEditor() {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [restaurantData, categoryData, itemData] = await Promise.all([
        getRestaurantMe(),
        getMyCategories(),
        getMyMenu(),
      ]);

      setRestaurant(restaurantData);
      setCategories(categoryData);
      setItems(itemData);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to load menu'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    await load();
  }, [load]);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const createItem = async (formData: FormData) => {
    const created = await createMenuItem(formData);
    setItems((current) => [created, ...current]);
    toast.success('Menu item created');
    return created;
  };

  const updateItem = async (id: string, formData: FormData) => {
    const updated = await updateMenuItem(id, formData);
    setItems((current) =>
      current.map((item) => (item._id === id ? updated : item))
    );
    toast.success('Menu item updated');
    return updated;
  };

  const deleteItem = async (id: string) => {
    await deleteMenuItem(id);
    setItems((current) => current.filter((item) => item._id !== id));
    toast.success('Menu item deleted');
  };

  const toggleAvailability = async (item: MenuItem) => {
    const nextAvailability = !item.isAvailable;

    setPendingItemId(item._id);
    setItems((current) =>
      current.map((entry) =>
        entry._id === item._id
          ? { ...entry, isAvailable: nextAvailability }
          : entry
      )
    );

    try {
      const formData = new FormData();
      formData.append('isAvailable', String(nextAvailability));
      const updated = await updateMenuItem(item._id, formData);
      setItems((current) =>
        current.map((entry) => (entry._id === item._id ? updated : entry))
      );
      toast.success(
        nextAvailability ? 'Item marked available' : 'Item marked sold out'
      );
    } catch (error) {
      setItems((current) =>
        current.map((entry) =>
          entry._id === item._id
            ? { ...entry, isAvailable: item.isAvailable }
            : entry
        )
      );
      toast.error(
        getApiErrorMessage(error, 'Failed to update availability')
      );
    } finally {
      setPendingItemId(null);
    }
  };

  const addCategory = async (data: { name: string; description?: string }) => {
    const created = await createCategory(data);
    setCategories((current) => [...current, created]);
    toast.success('Category created');
    return created;
  };

  const removeCategory = async (id: string) => {
    await deleteCategoryApi(id);
    setCategories((current) => current.filter((category) => category._id !== id));
    toast.success('Category deleted');
  };

  return {
    restaurant,
    categories,
    items,
    isLoading,
    pendingItemId,
    refresh,
    createItem,
    updateItem,
    deleteItem,
    toggleAvailability,
    addCategory,
    removeCategory,
  };
}
