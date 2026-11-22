import { apiClient } from './apiClient';

export interface MenuItem {
  _id: string;
  restaurantId: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  category: string;
  isAvailable: boolean;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const getRestaurantMenu = async (restaurantId: string): Promise<MenuItem[]> => {
  return apiClient<MenuItem[]>(`/restaurants/${restaurantId}/menu`);
};

/**
 * Owner-scoped menu. Unlike the public menu endpoint this also returns
 * sold-out items so the owner can restock them from the editor.
 */
export const getMyMenu = async (): Promise<MenuItem[]> => {
  return apiClient<MenuItem[]>('/menus/me');
};

export const createMenuItem = async (formData: FormData): Promise<MenuItem> => {
  return apiClient<MenuItem>('/menus', {
    method: 'POST',
    body: formData
  });
};

export const updateMenuItem = async (id: string, formData: FormData): Promise<MenuItem> => {
  return apiClient<MenuItem>(`/menus/${id}`, {
    method: 'PUT',
    body: formData
  });
};

export const deleteMenuItem = async (id: string): Promise<void> => {
  await apiClient<void>(`/menus/${id}`, {
    method: 'DELETE'
  });
};
