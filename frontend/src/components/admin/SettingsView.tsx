import { useState } from 'react';
import {
  KeyRoundIcon,
  Loader2Icon,
  MailIcon,
  PhoneIcon,
  ShieldCheckIcon,
  UserIcon,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { getApiErrorMessage } from '@/utils/api-error';
import { toast } from 'sonner';

interface ProfileErrors {
  name?: string;
  phone?: string;
}

interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

type PasswordErrors = Partial<Record<keyof PasswordForm, string>>;

const PHONE_PATTERN = /^\+?[0-9]{10,15}$/;
const PASSWORD_PATTERN =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$/;

const emptyPasswordForm: PasswordForm = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-destructive">{message}</p>;
}

export function SettingsView() {
  const { user, updateProfile, updatePassword } = useAuth();

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({});
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] =
    useState<PasswordForm>(emptyPasswordForm);
  const [passwordErrors, setPasswordErrors] = useState<PasswordErrors>({});
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  if (!user) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-[340px] w-full" />
        <Skeleton className="h-[360px] w-full" />
      </div>
    );
  }

  const isProfileDirty =
    name.trim() !== user.name || phone.trim() !== (user.phone ?? '');

  const handleProfileSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const errors: ProfileErrors = {};
    if (!name.trim()) {
      errors.name = 'Name is required.';
    }
    if (phone.trim() && !PHONE_PATTERN.test(phone.trim())) {
      errors.phone = 'Enter 10-15 digits, optionally starting with +.';
    }
    if (!phone.trim() && user.phone) {
      errors.phone = 'Enter a phone number; an existing phone cannot be cleared.';
    }

    setProfileErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const updates: { name?: string; phone?: string } = {};
    if (name.trim() !== user.name) updates.name = name.trim();
    if (phone.trim() && phone.trim() !== (user.phone ?? '')) {
      updates.phone = phone.trim();
    }

    if (Object.keys(updates).length === 0) return;

    setIsSavingProfile(true);
    try {
      await updateProfile(updates);
      toast.success('Profile updated successfully.');
      setProfileErrors({});
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update profile'));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordChange = (field: keyof PasswordForm, value: string) => {
    setPasswordForm((current) => ({ ...current, [field]: value }));
    setPasswordErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handlePasswordSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const errors: PasswordErrors = {};

    if (!passwordForm.currentPassword) {
      errors.currentPassword = 'Current password is required.';
    }

    if (!passwordForm.newPassword) {
      errors.newPassword = 'New password is required.';
    } else if (!PASSWORD_PATTERN.test(passwordForm.newPassword)) {
      errors.newPassword =
        'Use at least 8 characters with uppercase, lowercase, a number and a special character.';
    } else if (passwordForm.newPassword === passwordForm.currentPassword) {
      errors.newPassword = 'New password must differ from the current password.';
    }

    if (passwordForm.confirmPassword !== passwordForm.newPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setPasswordErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsChangingPassword(true);
    try {
      await updatePassword(
        passwordForm.currentPassword,
        passwordForm.newPassword
      );
      toast.success('Password changed successfully.');
      setPasswordForm(emptyPasswordForm);
      setPasswordErrors({});
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to change password'));
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl animate-in flex-col gap-6 fade-in duration-300">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your administrator profile and sign-in password.
        </p>
      </div>

      <Card className="border shadow-none">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UserIcon className="size-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold">Admin profile</CardTitle>
              <CardDescription>
                Your name and phone number appear in admin activity records.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(event) => void handleProfileSubmit(event)}
            className="flex flex-col gap-5"
          >
            <div className="grid gap-2">
              <Label htmlFor="admin-name">Name</Label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="admin-name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setProfileErrors((current) => ({
                      ...current,
                      name: undefined,
                    }));
                  }}
                  aria-invalid={Boolean(profileErrors.name)}
                  className="h-11 bg-muted/30 pl-10"
                />
              </div>
              <FieldError message={profileErrors.name} />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="admin-email">Email</Label>
              <div className="relative">
                <MailIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="admin-email"
                  value={user.email}
                  readOnly
                  disabled
                  className="h-11 cursor-not-allowed bg-muted/30 pl-10 text-muted-foreground"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Email addresses cannot be changed from the admin console.
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="admin-phone">Phone</Label>
              <div className="relative">
                <PhoneIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="admin-phone"
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    setProfileErrors((current) => ({
                      ...current,
                      phone: undefined,
                    }));
                  }}
                  placeholder="10-15 digits, optionally starting with +"
                  aria-invalid={Boolean(profileErrors.phone)}
                  className="h-11 bg-muted/30 pl-10"
                />
              </div>
              <FieldError message={profileErrors.phone} />
            </div>

            <div className="flex justify-end border-t pt-5">
              <Button
                type="submit"
                disabled={isSavingProfile || !isProfileDirty}
                className="h-11 px-8 font-bold"
              >
                {isSavingProfile ? (
                  <Loader2Icon className="mr-2 size-4 animate-spin" />
                ) : (
                  <ShieldCheckIcon className="mr-2 size-4" />
                )}
                Save changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border shadow-none">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <KeyRoundIcon className="size-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold">Change password</CardTitle>
              <CardDescription>
                Use at least 8 characters with uppercase, lowercase, a number
                and a special character.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(event) => void handlePasswordSubmit(event)}
            className="flex flex-col gap-5"
          >
            <div className="grid gap-2">
              <Label htmlFor="current-password">Current password</Label>
              <Input
                id="current-password"
                type="password"
                value={passwordForm.currentPassword}
                onChange={(event) =>
                  handlePasswordChange('currentPassword', event.target.value)
                }
                aria-invalid={Boolean(passwordErrors.currentPassword)}
                className="h-11 bg-muted/30"
              />
              <FieldError message={passwordErrors.currentPassword} />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                value={passwordForm.newPassword}
                onChange={(event) =>
                  handlePasswordChange('newPassword', event.target.value)
                }
                aria-invalid={Boolean(passwordErrors.newPassword)}
                className="h-11 bg-muted/30"
              />
              <FieldError message={passwordErrors.newPassword} />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(event) =>
                  handlePasswordChange('confirmPassword', event.target.value)
                }
                aria-invalid={Boolean(passwordErrors.confirmPassword)}
                className="h-11 bg-muted/30"
              />
              <FieldError message={passwordErrors.confirmPassword} />
            </div>

            <div className="flex justify-end border-t pt-5">
              <Button
                type="submit"
                disabled={isChangingPassword}
                className="h-11 px-8 font-bold"
              >
                {isChangingPassword ? (
                  <Loader2Icon className="mr-2 size-4 animate-spin" />
                ) : (
                  <KeyRoundIcon className="mr-2 size-4" />
                )}
                Update password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
