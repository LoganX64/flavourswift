import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  getAdminUsers,
  updateAdminUser,
  updateAdminUserRole,
  type AdminUser,
  type AdminUserRoleUpdate,
  type AdminUserUpdate,
} from '@/api/admin.api';
import { getApiErrorMessage } from '@/utils/api-error';

/**
 * Loads all users (client-side search/filtering is used for this screen) and
 * performs role/status/profile mutations.
 */
export function useAdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      try {
        const result = await getAdminUsers();
        setUsers(result);
        setError(null);
      } catch (err) {
        const message = getApiErrorMessage(err, 'Failed to load users');
        setError(message);
        toast.error(message);
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const result = await getAdminUsers();
        if (!cancelled) {
          setUsers(result);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          const message = getApiErrorMessage(err, 'Failed to load users');
          setError(message);
          toast.error(message);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadInitial();

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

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
    isLoading,
    error,
    retry,
    refresh,
    pendingId,
    updateUser,
    updateUserRole,
  };
}
