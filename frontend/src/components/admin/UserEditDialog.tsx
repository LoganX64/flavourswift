import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getRoleLabel } from '@/utils/admin-status';
import type { AdminUser, AdminUserRole, AdminUserUpdate } from '@/api/admin.api';

interface UserEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: AdminUser | null;
  currentUserId: string;
  isSaving: boolean;
  onSave: (id: string, data: AdminUserUpdate) => Promise<boolean>;
}

type Step = 'form' | 'confirm-role' | 'confirm-deactivate';

const PHONE_PATTERN = /^\+?[0-9]{10,15}$/;

export function UserEditDialog({
  open,
  onOpenChange,
  user,
  currentUserId,
  isSaving,
  onSave,
}: UserEditDialogProps) {
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [role, setRole] = useState<AdminUserRole>(user?.role ?? 'customer');
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [step, setStep] = useState<Step>('form');
  const [pendingUpdate, setPendingUpdate] = useState<AdminUserUpdate | null>(null);

  if (!user) return null;

  const isSelf = user._id === currentUserId;

  const isDirty =
    name.trim() !== user.name ||
    phone.trim() !== (user.phone ?? '') ||
    (!isSelf && (role !== user.role || isActive !== user.isActive));

  const submit = async (update: AdminUserUpdate) => {
    const success = await onSave(user._id, update);
    if (success) {
      onOpenChange(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const nextErrors: { name?: string; phone?: string } = {};
    if (!name.trim()) nextErrors.name = 'Name is required';
    if (phone.trim() && !PHONE_PATTERN.test(phone.trim())) {
      nextErrors.phone = 'Phone must be 10-15 digits, optionally starting with +';
    }
    if (!phone.trim() && user.phone) {
      nextErrors.phone =
        'Enter a phone number; an existing phone cannot be cleared.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const update: AdminUserUpdate = {};

    if (name.trim() !== user.name) update.name = name.trim();
    if (phone.trim() && phone.trim() !== (user.phone ?? '')) {
      update.phone = phone.trim();
    }

    if (!isSelf) {
      if (role !== user.role) update.role = role;
      if (isActive !== user.isActive) update.isActive = isActive;
    }

    if (Object.keys(update).length === 0) {
      onOpenChange(false);
      return;
    }

    setPendingUpdate(update);

    if (update.role) {
      setStep('confirm-role');
    } else if (update.isActive === false) {
      setStep('confirm-deactivate');
    } else {
      void submit(update);
    }
  };

  const handleDialogChange = (next: boolean) => {
    if (isSaving) return;
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogChange}>
      <DialogContent className="sm:max-w-lg">
        {step === 'form' ? (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle>Edit user</DialogTitle>
              <DialogDescription>
                Update profile details, role and account status.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-2">
              <Label htmlFor="admin-user-name">Name</Label>
              <Input
                id="admin-user-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name ? (
                <p className="text-xs text-destructive">{errors.name}</p>
              ) : null}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="admin-user-email">Email</Label>
              <Input id="admin-user-email" value={user.email} readOnly disabled />
              <p className="text-xs text-muted-foreground">
                Email addresses cannot be changed from the admin console.
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="admin-user-phone">Phone</Label>
              <Input
                id="admin-user-phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="10-15 digits, optionally starting with +"
                aria-invalid={Boolean(errors.phone)}
              />
              {errors.phone ? (
                <p className="text-xs text-destructive">{errors.phone}</p>
              ) : null}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="admin-user-role">Role</Label>
              <Select
                value={role}
                onValueChange={(value) => setRole(value as AdminUserRole)}
                disabled={isSelf}
              >
                <SelectTrigger id="admin-user-role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="customer">{getRoleLabel('customer')}</SelectItem>
                  <SelectItem value="restaurantOwner">
                    {getRoleLabel('restaurantOwner')}
                  </SelectItem>
                  <SelectItem value="admin">{getRoleLabel('admin')}</SelectItem>
                </SelectContent>
              </Select>
              {isSelf ? (
                <p className="text-xs text-muted-foreground">
                  You cannot change your own role or active status.
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Active account</p>
                <p className="text-xs text-muted-foreground">
                  Inactive users cannot sign in.
                </p>
              </div>
              <Switch
                checked={isActive}
                onCheckedChange={setIsActive}
                disabled={isSelf}
                aria-label="Active account"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving || !isDirty}>
                {isSaving ? 'Saving…' : 'Save changes'}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <div className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle>
                {step === 'confirm-role' ? 'Change this user’s role?' : 'Deactivate this user?'}
              </DialogTitle>
              <DialogDescription>
                {step === 'confirm-role'
                  ? `This changes ${user.name} from ${getRoleLabel(user.role)} to ${getRoleLabel(role)}. Access permissions update immediately.`
                  : `${user.name} will no longer be able to sign in. Their data is preserved and the account can be reactivated later.`}
              </DialogDescription>
            </DialogHeader>

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => setStep('form')}
                disabled={isSaving}
              >
                Back
              </Button>
              <Button
                variant={step === 'confirm-deactivate' ? 'destructive' : 'default'}
                onClick={() => pendingUpdate && void submit(pendingUpdate)}
                disabled={isSaving}
              >
                {isSaving
                  ? 'Working…'
                  : step === 'confirm-role'
                    ? 'Confirm role change'
                    : 'Deactivate user'}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
