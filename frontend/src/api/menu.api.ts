import { apiClient } from './apiClient';
import { buildQueryString } from '@/utils/query-params';

export interface MenuItem {
  _id: string;
  restaurantId: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  category: string;
  isVeg?: boolean;
  tags?: string[];
  isAvailable: boolean;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicMenuItem {
  _id: string;
  restaurantId: string;
  restaurantName?: string;
  restaurantImageUrl?: string | null;
  name: string;
  description: string;
  price: number;
  image: string | null;
  category: string;
  isVeg: boolean;
  tags: string[];
  isAvailable?: boolean;
}

export type PublicMenuSort = 'price_asc' | 'price_desc' | 'name' | 'newest';

export interface PublicMenuFilters {
  search?: string;
  category?: string;
  restaurantId?: string;
  isVeg?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort?: PublicMenuSort;
  page?: number;
  limit?: number;
}

export interface PublicMenuResponse {
  items: PublicMenuItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  facets: {
    categories: string[];
    priceRange: {
      min: number;
      max: number;
    };
  };
}

export interface MenuItemPayload {
  name?: string;
  price?: number;
  description?: string;
  category?: string;
  isVeg?: boolean;
  tags?: string[];
  image?: string;
  isAvailable?: boolean;
}

export const getRestaurantMenu = async (
  restaurantId: string,
  params: { category?: string } = {}
): Promise<PublicMenuItem[]> => {
  return apiClient<PublicMenuItem[]>(
    `/restaurants/${restaurantId}/menu${buildQueryString(params)}`
  );
};

export const getPublicMenuCatalog = async (
  params: PublicMenuFilters = {}
): Promise<PublicMenuResponse> => {
  return apiClient<PublicMenuResponse>(`/menus${buildQueryString(params)}`);
};

/**
 * Owner-scoped menu. Unlike the public menu endpoint this also returns
 * sold-out items so the owner can restock them from the editor.
 */
export const getMyMenu = async (): Promise<MenuItem[]> => {
  return apiClient<MenuItem[]>('/menus/me');
};

export const createMenuItem = async (
  payload: MenuItemPayload
): Promise<MenuItem> => {
  return apiClient<MenuItem>('/menus', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
};

export const updateMenuItem = async (
  id: string,
  payload: MenuItemPayload
): Promise<MenuItem> => {
  return apiClient<MenuItem>(`/menus/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
};

export const deleteMenuItem = async (id: string): Promise<void> => {
  await apiClient<void>(`/menus/${id}`, {
    method: 'DELETE'
  });
};
