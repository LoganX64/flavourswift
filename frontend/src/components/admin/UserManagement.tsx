import { useMemo, useState } from "react";
import {
  MoreHorizontalIcon,
  PencilIcon,
  RotateCwIcon,
  SearchIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DataTableColumnToggle,
  DataTableFilters,
  DataTablePagination,
  DataTableSurface,
  DataTableToolbar,
} from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AdminEmptyState,
  AdminErrorState,
} from "@/components/admin/AdminFeedback";
import {
  RoleBadge,
  UserStatusBadge,
} from "@/components/admin/AdminStatusBadge";
import { UserEditDialog } from "@/components/admin/UserEditDialog";
import { useAdminUsers } from "@/hooks/useAdminUsers";
import { useAuth } from "@/hooks/useAuth";
import type { AdminUser, AdminUserRole } from "@/api/admin.api";
import { formatOrderDate } from "@/utils/order-status";
import { getInitials } from "@/utils/initials";
import { cn } from "@/lib/utils";

type RoleFilter = "all" | AdminUserRole;
type StatusFilter = "all" | "active" | "inactive";
type UserColumn = "phone" | "role" | "status" | "joined";

const ROLE_OPTIONS: Array<{ value: RoleFilter; label: string }> = [
  { value: "all", label: "All roles" },
  { value: "customer", label: "Customer" },
  { value: "restaurantOwner", label: "Restaurant Owner" },
  { value: "admin", label: "Admin" },
];

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export function UserManagement() {
  const { user: currentUser } = useAuth();
  const { users, isLoading, error, retry, pendingId, updateUser, updateUserRole } =
    useAdminUsers();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [visibleColumns, setVisibleColumns] = useState<
    Record<UserColumn, boolean>
  >({
    phone: true,
    role: true,
    status: true,
    joined: true,
  });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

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

        if (roleFilter !== "all" && user.role !== roleFilter) {
          return false;
        }

        if (statusFilter === "active" && !user.isActive) {
          return false;
        }

        if (statusFilter === "inactive" && user.isActive) {
          return false;
        }

        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  }, [roleFilter, search, statusFilter, users]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedUsers = useMemo(
    () =>
      filteredUsers.slice(
        (safePage - 1) * pageSize,
        (safePage - 1) * pageSize + pageSize,
      ),
    [filteredUsers, pageSize, safePage],
  );

  const hasFilters =
    search.trim().length > 0 || roleFilter !== "all" || statusFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setRoleFilter("all");
    setStatusFilter("all");
    setPage(1);
  };

  const toggleColumn = (columnId: string) => {
    setVisibleColumns((current) => ({
      ...current,
      [columnId as UserColumn]: !current[columnId as UserColumn],
    }));
  };

  const pageUserIds = pagedUsers.map((user) => user._id);
  const allOnPageSelected =
    pageUserIds.length > 0 && pageUserIds.every((id) => selectedIds.has(id));
  const someOnPageSelected = pageUserIds.some((id) => selectedIds.has(id));

  const toggleAllOnPage = (checked: boolean | "indeterminate") => {
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const id of pageUserIds) {
        if (checked === true) {
          next.add(id);
        } else {
          next.delete(id);
        }
      }
      return next;
    });
  };

  const toggleRowSelection = (
    userId: string,
    checked: boolean | "indeterminate",
  ) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked === true) {
        next.add(userId);
      } else {
        next.delete(userId);
      }
      return next;
    });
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
        <div className="flex flex-col gap-4">
          <DataTableToolbar>
            <DataTableFilters>
              <div className="relative w-full sm:w-70">
                <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by name or email…"
                  className="h-9 w-full pl-9"
                  aria-label="Search users"
                />
              </div>

              <Select
                value={roleFilter}
                onValueChange={(value) => {
                  setRoleFilter(value as RoleFilter);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  className="h-9 w-full sm:w-40"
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
                onValueChange={(value) => {
                  setStatusFilter(value as StatusFilter);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  className="h-9 w-full sm:w-36"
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
                  className="h-9 gap-1.5 text-muted-foreground"
                >
                  Reset
                  <XIcon className="size-3.5" />
                </Button>
              ) : null}
            </DataTableFilters>

            <div className="flex items-center gap-2">
              <DataTableColumnToggle
                columns={[
                  {
                    id: "phone",
                    label: "Phone",
                    visible: visibleColumns.phone,
                  },
                  { id: "role", label: "Role", visible: visibleColumns.role },
                  {
                    id: "status",
                    label: "Status",
                    visible: visibleColumns.status,
                  },
                  {
                    id: "joined",
                    label: "Joined",
                    visible: visibleColumns.joined,
                  },
                ]}
                onToggle={toggleColumn}
              />
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-2"
                onClick={retry}
                disabled={isLoading}
              >
                <RotateCwIcon
                  className={cn("size-4", isLoading && "animate-spin")}
                />
                Refresh
              </Button>
            </div>
          </DataTableToolbar>

          {isLoading ? (
            <DataTableSurface>
              <div className="flex flex-col gap-3 p-4">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full" />
                ))}
              </div>
            </DataTableSurface>
          ) : filteredUsers.length === 0 ? (
            <DataTableSurface>
              <AdminEmptyState
                icon={UsersIcon}
                title={
                  hasFilters ? "No users match your filters" : "No users found"
                }
                description={
                  hasFilters
                    ? "Try a different search term, role or status."
                    : "Registered accounts will appear here."
                }
                action={
                  hasFilters ? (
                    <Button variant="outline" size="sm" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            </DataTableSurface>
          ) : (
            <>
              <DataTableSurface>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <Checkbox
                          checked={
                            allOnPageSelected ||
                            (someOnPageSelected && "indeterminate")
                          }
                          onCheckedChange={toggleAllOnPage}
                          aria-label="Select all users on this page"
                        />
                      </TableHead>
                      <TableHead>User</TableHead>
                      {visibleColumns.phone ? (
                        <TableHead>Phone</TableHead>
                      ) : null}
                      {visibleColumns.role ? <TableHead>Role</TableHead> : null}
                      {visibleColumns.status ? (
                        <TableHead>Status</TableHead>
                      ) : null}
                      {visibleColumns.joined ? (
                        <TableHead>Joined</TableHead>
                      ) : null}
                      <TableHead className="w-12 text-right">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagedUsers.map((user) => (
                      <TableRow
                        key={user._id}
                        data-state={
                          selectedIds.has(user._id) ? "selected" : undefined
                        }
                      >
                        <TableCell>
                          <Checkbox
                            checked={selectedIds.has(user._id)}
                            onCheckedChange={(checked) =>
                              toggleRowSelection(user._id, checked)
                            }
                            aria-label={`Select ${user.name}`}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                              {getInitials(user.name)}
                            </span>
                            <div className="flex flex-col gap-0.5">
                              <span className="flex items-center gap-2 text-sm font-medium">
                                {user.name}
                                {user._id === currentUser?._id ? (
                                  <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary">
                                    You
                                  </span>
                                ) : null}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {user.email}
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        {visibleColumns.phone ? (
                          <TableCell className="text-sm text-muted-foreground">
                            {user.phone || "—"}
                          </TableCell>
                        ) : null}
                        {visibleColumns.role ? (
                          <TableCell>
                            <RoleBadge role={user.role} />
                          </TableCell>
                        ) : null}
                        {visibleColumns.status ? (
                          <TableCell>
                            <UserStatusBadge isActive={user.isActive} />
                          </TableCell>
                        ) : null}
                        {visibleColumns.joined ? (
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                            {formatOrderDate(user.createdAt)}
                          </TableCell>
                        ) : null}
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                disabled={pendingId === user._id}
                                aria-label={`Actions for ${user.name}`}
                              >
                                <MoreHorizontalIcon className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem
                                disabled={pendingId === user._id}
                                onSelect={() => setEditingUser(user)}
                              >
                                <PencilIcon className="size-4" />
                                Edit user
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableSurface>

              <DataTablePagination
                page={safePage}
                totalPages={totalPages}
                total={filteredUsers.length}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
                itemLabel="user"
                selectedCount={selectedIds.size}
              />
            </>
          )}
        </div>
      )}

      <UserEditDialog
        key={editingUser?._id ?? "no-user"}
        open={Boolean(editingUser)}
        onOpenChange={(open) => {
          if (!open) setEditingUser(null);
        }}
        user={editingUser}
        currentUserId={currentUser?._id ?? ""}
        isSaving={pendingId === editingUser?._id}
        onSave={updateUser}
        onSaveRole={updateUserRole}
      />
    </div>
  );
}
