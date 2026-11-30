import { useState } from 'react';
import { toast } from 'sonner';
import {
  getAdminUsers,
  updateAdminUser,
  updateAdminUserRole,
  type AdminUserFilters,
  type AdminUserRoleUpdate,
  type AdminUserUpdate,
} from '@/api/admin.api';
import { getApiErrorMessage } from '@/utils/api-error';
import { useAdminQuery } from '@/hooks/useAdminQuery';

export interface UseAdminUsersOptions {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: AdminUserFilters['role'];
  isActive?: boolean;
}

const fetchAdminUsers = (
  filters: AdminUserFilters,
  signal: AbortSignal
) => getAdminUsers(filters, { signal });

/**
 * Loads one page of users from the server (search and filters are applied
 * server-side) and performs role/status/profile mutations. Load errors are
 * exposed for inline rendering; only mutation outcomes toast.
 */
export function useAdminUsers({
  page = 1,
  pageSize = 10,
  search,
  role,
  isActive,
}: UseAdminUsersOptions = {}) {
  const { data, isLoading, error, retry, refresh } = useAdminQuery(
    { page, limit: pageSize, search, role, isActive },
    fetchAdminUsers,
    'Failed to load users'
  );
  const [pendingId, setPendingId] = useState<string | null>(null);

  const updateUser = async (id: string, data: AdminUserUpdate) => {
    if (pendingId) return false;

    setPendingId(id);

    try {
      await updateAdminUser(id, data);
      toast.success('User updated');
      refresh();
      return true;
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update user'));
      return false;
    } finally {
      setPendingId(null);
    }
  };

  const updateUserRole = async (id: string, data: AdminUserRoleUpdate) => {
    if (pendingId) return false;

    setPendingId(id);

    try {
      await updateAdminUserRole(id, data);
      toast.success('Role updated');
      refresh();
      return true;
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update role'));
      return false;
    } finally {
      setPendingId(null);
    }
  };

  return {
    users: data?.users ?? [],
    total: data?.total ?? 0,
    totalPages: data?.totalPages ?? 0,
    isLoading,
    error,
    retry,
    refresh,
    pendingId,
    updateUser,
    updateUserRole,
  };
}
