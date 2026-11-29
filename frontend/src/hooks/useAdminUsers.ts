import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  getAdminUsers,
  updateAdminUser,
  updateAdminUserRole,
  type AdminUser,
  type AdminUserFilters,
  type AdminUserRoleUpdate,
  type AdminUserUpdate,
  type AdminUsersResponse,
} from '@/api/admin.api';
import { getApiErrorMessage } from '@/utils/api-error';

export interface UseAdminUsersOptions {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: AdminUserFilters['role'];
  isActive?: boolean;
}

/**
 * Loads one page of users from the server (search and filters are applied
 * server-side) and performs role/status/profile mutations.
 */
export function useAdminUsers({
  page = 1,
  pageSize = 10,
  search,
  role,
  isActive,
}: UseAdminUsersOptions = {}) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);

  // Ignore responses from a request whose query has already been superseded
  // (for example while the admin is typing in the search box).
  const requestId = useRef(0);

  const fetchUsers = useCallback(
    () => getAdminUsers({ page, limit: pageSize, search, role, isActive }),
    [page, pageSize, search, role, isActive]
  );

  const applyResult = useCallback((result: AdminUsersResponse) => {
    setUsers(result.users);
    setTotal(result.total);
    setTotalPages(result.totalPages);
    setError(null);
  }, []);

  const load = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      const id = requestId.current + 1;
      requestId.current = id;

      try {
        const result = await fetchUsers();
        if (id !== requestId.current) return;
        applyResult(result);
      } catch (err) {
        if (id !== requestId.current) return;
        const message = getApiErrorMessage(err, 'Failed to load users');
        setError(message);
        toast.error(message);
      } finally {
        if (id === requestId.current && !silent) setIsLoading(false);
      }
    },
    [applyResult, fetchUsers]
  );

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load, reloadToken]);

  const retry = useCallback(() => {
    setIsLoading(true);
    setReloadToken((token) => token + 1);
  }, []);

  const refresh = useCallback(async () => {
    await load({ silent: true });
  }, [load]);

  const updateUser = async (id: string, data: AdminUserUpdate) => {
    if (pendingId) return false;

    setPendingId(id);

    try {
      await updateAdminUser(id, data);
      toast.success('User updated');
      await load({ silent: true });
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
      await load({ silent: true });
      return true;
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update role'));
      return false;
    } finally {
      setPendingId(null);
    }
  };

  return {
    users,
    total,
    totalPages,
    isLoading,
    error,
    retry,
    refresh,
    pendingId,
    updateUser,
    updateUserRole,
  };
}
