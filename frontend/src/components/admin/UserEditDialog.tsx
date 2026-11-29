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
import type {
  AdminUser,
  AdminUserRole,
  AdminUserRoleUpdate,
  AdminUserUpdate,
} from '@/api/admin.api';

interface UserEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: AdminUser | null;
  currentUserId: string;
  isSaving: boolean;
  onSave: (id: string, data: AdminUserUpdate) => Promise<boolean>;
  onSaveRole: (id: string, data: AdminUserRoleUpdate) => Promise<boolean>;
}

type Step = 'form' | 'confirm';

const PHONE_PATTERN = /^\+?[0-9]{10,15}$/;

export function UserEditDialog({
  open,
  onOpenChange,
  user,
  currentUserId,
  isSaving,
  onSave,
  onSaveRole,
}: UserEditDialogProps) {
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [role, setRole] = useState<AdminUserRole>(user?.role ?? 'customer');
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [step, setStep] = useState<Step>('form');
  const [pendingProfile, setPendingProfile] = useState<AdminUserUpdate>({});
  const [pendingRole, setPendingRole] = useState<AdminUserRole | null>(null);
  const [pendingIsActive, setPendingIsActive] = useState<boolean | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  if (!user) return null;

  const isSelf = user._id === currentUserId;
  const roleChanged = !isSelf && role !== user.role;
  const statusChanged = !isSelf && isActive !== user.isActive;

  const isDirty =
    name.trim() !== user.name ||
    phone.trim() !== (user.phone ?? '') ||
    roleChanged ||
    statusChanged;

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

    const profile: AdminUserUpdate = {};

    if (name.trim() !== user.name) profile.name = name.trim();
    if (phone.trim() && phone.trim() !== (user.phone ?? '')) {
      profile.phone = phone.trim();
    }

    if (!profile.name && !profile.phone && !roleChanged && !statusChanged) {
      onOpenChange(false);
      return;
    }

    setPendingProfile(profile);
    setPendingRole(roleChanged ? role : null);
    setPendingIsActive(statusChanged ? isActive : null);
    setCurrentPassword('');
    setPasswordError(null);

    if (roleChanged || statusChanged) {
      setStep('confirm');
      return;
    }

    void submitProfile(profile);
  };

  const submitProfile = async (update: AdminUserUpdate) => {
    const success = await onSave(user._id, update);
    if (success) {
      onOpenChange(false);
    }
  };

  /**
   * Privilege-plane changes require the acting admin to re-enter their own
   * password. Profile details are saved first, then the role, so a failed role
   * change leaves the account's permissions untouched.
   */
  const handleConfirm = async () => {
    if (!currentPassword.trim()) {
      setPasswordError('Enter your password to continue');
      return;
    }

    const profileUpdate: AdminUserUpdate = { ...pendingProfile };
    if (pendingIsActive !== null) {
      profileUpdate.isActive = pendingIsActive;
      profileUpdate.currentPassword = currentPassword;
    }

    if (Object.keys(profileUpdate).length > 0) {
      const success = await onSave(user._id, profileUpdate);
      if (!success) return;
    }

    if (pendingRole) {
      const success = await onSaveRole(user._id, {
        role: pendingRole,
        currentPassword,
      });
      if (!success) return;
    }

    onOpenChange(false);
  };

  const handleDialogChange = (next: boolean) => {
    if (isSaving) return;
    onOpenChange(next);
  };

  const confirmTitle = roleChanged
    ? statusChanged
      ? 'Update this user’s access?'
      : 'Change this user’s role?'
    : isActive
      ? 'Reactivate this user?'
      : 'Deactivate this user?';

  const confirmDescription = roleChanged
    ? `This changes ${user.name} from ${getRoleLabel(user.role)} to ${getRoleLabel(
        role
      )}. Access permissions update immediately.`
    : isActive
      ? `${user.name} will be able to sign in again with their existing credentials.`
      : `${user.name} will no longer be able to sign in. Their data is preserved and the account can be reactivated later.`;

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
              <DialogTitle>{confirmTitle}</DialogTitle>
              <DialogDescription>{confirmDescription}</DialogDescription>
            </DialogHeader>

            <div className="grid gap-2">
              <Label htmlFor="admin-user-current-password">Your password</Label>
              <Input
                id="admin-user-current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => {
                  setCurrentPassword(event.target.value);
                  if (passwordError) setPasswordError(null);
                }}
                aria-invalid={Boolean(passwordError)}
              />
              <p className="text-xs text-muted-foreground">
                Role and status changes require your own password so a stolen
                session alone cannot change access.
              </p>
              {passwordError ? (
                <p className="text-xs text-destructive">{passwordError}</p>
              ) : null}
            </div>

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setCurrentPassword('');
                  setPasswordError(null);
                  setStep('form');
                }}
                disabled={isSaving}
              >
                Back
              </Button>
              <Button
                variant={!roleChanged && !isActive ? 'destructive' : 'default'}
                onClick={() => void handleConfirm()}
                disabled={isSaving}
              >
                {isSaving
                  ? 'Working…'
                  : roleChanged
                    ? 'Confirm role change'
                    : isActive
                      ? 'Reactivate user'
                      : 'Deactivate user'}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
