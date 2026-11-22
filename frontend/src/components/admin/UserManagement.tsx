import { useMemo, useState } from 'react';
import { PencilIcon, SearchIcon, UsersIcon } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AdminEmptyState,
  AdminErrorState,
} from '@/components/admin/AdminFeedback';
import {
  RoleBadge,
  UserStatusBadge,
} from '@/components/admin/AdminStatusBadge';
import { UserEditDialog } from '@/components/admin/UserEditDialog';
import { useAdminUsers } from '@/hooks/useAdminUsers';
import { useAuth } from '@/hooks/useAuth';
import type { AdminUser, AdminUserRole } from '@/api/admin.api';
import { formatOrderDate } from '@/utils/order-status';

type RoleFilter = 'all' | AdminUserRole;
type StatusFilter = 'all' | 'active' | 'inactive';

const ROLE_OPTIONS: Array<{ value: RoleFilter; label: string }> = [
  { value: 'all', label: 'All roles' },
  { value: 'customer', label: 'Customer' },
  { value: 'restaurantOwner', label: 'Restaurant Owner' },
  { value: 'admin', label: 'Admin' },
];

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export function UserManagement() {
  const { user: currentUser } = useAuth();
  const {
    users,
    isLoading,
    error,
    retry,
    pendingId,
    updateUser,
  } = useAdminUsers();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...users]
      .filter((user) => {
        if (
          query &&
          !user.name.toLowerCase().includes(query) &&
          !user.email.toLowerCase().includes(query)
        ) {
          return false;
        }

        if (roleFilter !== 'all' && user.role !== roleFilter) {
          return false;
        }

        if (statusFilter === 'active' && !user.isActive) {
          return false;
        }

        if (statusFilter === 'inactive' && user.isActive) {
          return false;
        }

        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [roleFilter, search, statusFilter, users]);

  const hasFilters =
    search.trim().length > 0 ||
    roleFilter !== 'all' ||
    statusFilter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setRoleFilter('all');
    setStatusFilter('all');
  };

  return (
    <div className="flex animate-in flex-col gap-6 fade-in duration-300">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Users</h1>
        <p className="text-sm text-muted-foreground">
          Manage customer, restaurant owner and administrator accounts.
        </p>
      </div>

      {error ? (
        <AdminErrorState message={error} onRetry={retry} />
      ) : (
        <Card className="border shadow-none">
          <CardHeader className="flex flex-col gap-4 border-b">
            <div className="flex flex-col gap-1">
              <CardTitle className="text-sm font-bold">User directory</CardTitle>
              <CardDescription className="text-xs">
                {isLoading
                  ? 'Loading registered accounts…'
                  : `${filteredUsers.length} of ${users.length} user${users.length === 1 ? '' : 's'} shown`}
              </CardDescription>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative min-w-[220px] flex-1">
                <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name or email…"
                  className="h-9 w-full pl-9"
                  aria-label="Search users"
                />
              </div>

              <Select
                value={roleFilter}
                onValueChange={(value) => setRoleFilter(value as RoleFilter)}
              >
                <SelectTrigger
                  className="h-9 w-full sm:w-44"
                  aria-label="Filter by role"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={statusFilter}
                onValueChange={(value) =>
                  setStatusFilter(value as StatusFilter)
                }
              >
                <SelectTrigger
                  className="h-9 w-full sm:w-40"
                  aria-label="Filter by account status"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {hasFilters ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="text-muted-foreground"
                >
                  Clear
                </Button>
              ) : null}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex flex-col gap-3 p-4">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full" />
                ))}
              </div>
            ) : filteredUsers.length === 0 ? (
              <AdminEmptyState
                icon={UsersIcon}
                title={
                  hasFilters ? 'No users match your filters' : 'No users found'
                }
                description={
                  hasFilters
                    ? 'Try a different search term, role or status.'
                    : 'Registered accounts will appear here.'
                }
                action={
                  hasFilters ? (
                    <Button variant="outline" size="sm" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow className="text-[10px] uppercase text-muted-foreground hover:bg-transparent">
                    <TableHead className="px-4 py-3">User</TableHead>
                    <TableHead className="hidden lg:table-cell">Phone</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden md:table-cell">Joined</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((user) => (
                    <TableRow key={user._id} className="text-xs">
                      <TableCell className="px-4 py-3">
                        <div className="flex flex-col">
                          <span className="flex items-center gap-2 font-semibold">
                            {user.name}
                            {user._id === currentUser?._id ? (
                              <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary">
                                You
                              </span>
                            ) : null}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {user.email}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground lg:table-cell">
                        {user.phone || '—'}
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={user.role} />
                      </TableCell>
                      <TableCell>
                        <UserStatusBadge isActive={user.isActive} />
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap text-muted-foreground md:table-cell">
                        {formatOrderDate(user.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5"
                          onClick={() => setEditingUser(user)}
                          disabled={pendingId === user._id}
                        >
                          <PencilIcon className="size-3.5" />
                          Edit
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      <UserEditDialog
        key={editingUser?._id ?? 'no-user'}
        open={Boolean(editingUser)}
        onOpenChange={(open) => {
          if (!open) setEditingUser(null);
        }}
        user={editingUser}
        currentUserId={currentUser?._id ?? ''}
        isSaving={pendingId === editingUser?._id}
        onSave={updateUser}
      />
    </div>
  );
}
