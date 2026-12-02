import { useState } from "react";
import {
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  Loader2Icon,
  MailIcon,
  PhoneIcon,
  ShieldCheckIcon,
  ShieldIcon,
  UserIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/utils/api-error";
import { isDemoAccountEmail } from "@/utils/demo-accounts";
import { DemoAccountNotice } from "@/components/demo-account-notice";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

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
const PASSWORD_RULES = [
  { label: "Minimum 8 characters", test: (value: string) => value.length >= 8 },
  {
    label: "At least one uppercase letter (A–Z)",
    test: (value: string) => /[A-Z]/.test(value),
  },
  {
    label: "At least one lowercase letter (a–z)",
    test: (value: string) => /[a-z]/.test(value),
  },
  {
    label: "At least one number (0–9)",
    test: (value: string) => /[0-9]/.test(value),
  },
  {
    label: "At least one special character (!@#$ etc.)",
    test: (value: string) => /[^A-Za-z0-9]/.test(value),
  },
] as const;

const emptyPasswordForm: PasswordForm = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-destructive">{message}</p>;
}

export function SettingsView() {
  const { user, updateProfile, updatePassword } = useAuth();
  const isDemoAccount = isDemoAccountEmail(user?.email);

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({});
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] =
    useState<PasswordForm>(emptyPasswordForm);
  const [passwordErrors, setPasswordErrors] = useState<PasswordErrors>({});
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  if (!user) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-90 w-full rounded-2xl" />
      </div>
    );
  }

  const isProfileDirty =
    name.trim() !== user.name || phone.trim() !== (user.phone ?? "");

  const passwordStrength = PASSWORD_RULES.reduce(
    (score, rule) => (rule.test(passwordForm.newPassword) ? score + 1 : score),
    0,
  );
  const passwordStrengthLabel = [
    "",
    "Very Weak",
    "Weak",
    "Fair",
    "Strong",
    "Very Strong",
  ][passwordStrength];
  const passwordStrengthColor = [
    "",
    "bg-red-500",
    "bg-orange-500",
    "bg-yellow-500",
    "bg-blue-500",
    "bg-green-500",
  ][passwordStrength];

  const handleProfileSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const errors: ProfileErrors = {};
    if (!name.trim()) {
      errors.name = "Name is required.";
    }
    if (phone.trim() && !PHONE_PATTERN.test(phone.trim())) {
      errors.phone = "Enter 10-15 digits, optionally starting with +.";
    }
    if (!phone.trim() && user.phone) {
      errors.phone =
        "Enter a phone number; an existing phone cannot be cleared.";
    }

    setProfileErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const updates: { name?: string; phone?: string } = {};
    if (name.trim() !== user.name) updates.name = name.trim();
    if (phone.trim() && phone.trim() !== (user.phone ?? "")) {
      updates.phone = phone.trim();
    }

    if (Object.keys(updates).length === 0) return;

    setIsSavingProfile(true);
    try {
      await updateProfile(updates);
      toast.success("Profile updated successfully.");
      setProfileErrors({});
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to update profile"));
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

    if (isDemoAccount) {
      toast.error("Password changes are disabled for demo accounts.");
      return;
    }

    const errors: PasswordErrors = {};

    if (!passwordForm.currentPassword) {
      errors.currentPassword = "Current password is required.";
    }

    if (!passwordForm.newPassword) {
      errors.newPassword = "New password is required.";
    } else if (
      !PASSWORD_RULES.every((rule) => rule.test(passwordForm.newPassword))
    ) {
      errors.newPassword =
        "Use at least 8 characters with uppercase, lowercase, a number and a special character.";
    } else if (passwordForm.newPassword === passwordForm.currentPassword) {
      errors.newPassword =
        "New password must differ from the current password.";
    }

    if (passwordForm.confirmPassword !== passwordForm.newPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    setPasswordErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsChangingPassword(true);
    try {
      await updatePassword(
        passwordForm.currentPassword,
        passwordForm.newPassword,
      );
      toast.success("Password changed successfully.");
      setPasswordForm(emptyPasswordForm);
      setPasswordErrors({});
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to change password"));
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl animate-in flex-col gap-4 pb-10 fade-in duration-300">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your administrator profile and sign-in password.
        </p>
      </div>

      <section className="rounded-2xl bg-card p-4 shadow-sm sm:p-5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserIcon className="size-4.5" />
          </span>
          <div>
            <h2 className="text-sm font-bold tracking-tight">Admin profile</h2>
            <p className="text-xs text-muted-foreground">
              Your name and phone number appear in admin activity records.
            </p>
          </div>
        </div>

        <form
          onSubmit={(event) => void handleProfileSubmit(event)}
          className="mt-4 flex flex-col gap-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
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
                  className="pl-9"
                />
              </div>
              <FieldError message={profileErrors.name} />
            </div>

            <div className="flex flex-col gap-1.5">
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
                  className="pl-9"
                />
              </div>
              <FieldError message={profileErrors.phone} />
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="admin-email">Email</Label>
              <div className="relative">
                <MailIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="admin-email"
                  value={user.email}
                  readOnly
                  disabled
                  className="cursor-not-allowed bg-muted/50 pl-9 text-muted-foreground"
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Email addresses cannot be changed from the admin console.
              </p>
            </div>
          </div>

          <div className="mt-1 flex justify-end border-t pt-4">
            <Button
              type="submit"
              disabled={isSavingProfile || !isProfileDirty}
              className="h-10 gap-2 rounded-lg px-5 font-semibold"
            >
              {isSavingProfile ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : (
                <ShieldCheckIcon className="size-4" />
              )}
              Save changes
            </Button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl bg-card p-4 shadow-sm sm:p-5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <KeyRoundIcon className="size-4.5" />
          </span>
          <div>
            <h2 className="text-sm font-bold tracking-tight">
              Change password
            </h2>
            <p className="text-xs text-muted-foreground">
              Update your password to keep your account secure.
            </p>
          </div>
        </div>

        {isDemoAccount && <DemoAccountNotice />}

        <form
          onSubmit={(event) => void handlePasswordSubmit(event)}
          className="mt-4 flex flex-col gap-3"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="current-password">Current password</Label>
            <div className="relative">
              <Input
                id="current-password"
                type={showCurrentPassword ? "text" : "password"}
                value={passwordForm.currentPassword}
                onChange={(event) =>
                  handlePasswordChange("currentPassword", event.target.value)
                }
                disabled={isDemoAccount}
                aria-invalid={Boolean(passwordErrors.currentPassword)}
                placeholder="Enter current password"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword((current) => !current)}
                aria-label={
                  showCurrentPassword
                    ? "Hide current password"
                    : "Show current password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              >
                {showCurrentPassword ? (
                  <EyeOffIcon className="size-4" />
                ) : (
                  <EyeIcon className="size-4" />
                )}
              </button>
            </div>
            <FieldError message={passwordErrors.currentPassword} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="new-password">New password</Label>
            <div className="relative">
              <Input
                id="new-password"
                type={showNewPassword ? "text" : "password"}
                value={passwordForm.newPassword}
                onChange={(event) =>
                  handlePasswordChange("newPassword", event.target.value)
                }
                disabled={isDemoAccount}
                aria-invalid={Boolean(passwordErrors.newPassword)}
                placeholder="Enter new password"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((current) => !current)}
                aria-label={
                  showNewPassword ? "Hide new password" : "Show new password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              >
                {showNewPassword ? (
                  <EyeOffIcon className="size-4" />
                ) : (
                  <EyeIcon className="size-4" />
                )}
              </button>
            </div>
            {passwordForm.newPassword && (
              <div className="flex flex-col gap-1 pt-0.5">
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((step) => (
                    <div
                      key={step}
                      className={cn(
                        "h-1.5 flex-1 rounded-full transition-all",
                        step <= passwordStrength
                          ? passwordStrengthColor
                          : "bg-muted",
                      )}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Strength:{" "}
                  <span className="font-medium">{passwordStrengthLabel}</span>
                </p>
              </div>
            )}
            <FieldError message={passwordErrors.newPassword} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <div className="relative">
              <Input
                id="confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                value={passwordForm.confirmPassword}
                onChange={(event) =>
                  handlePasswordChange("confirmPassword", event.target.value)
                }
                disabled={isDemoAccount}
                aria-invalid={Boolean(passwordErrors.confirmPassword)}
                placeholder="Re-enter new password"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((current) => !current)}
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              >
                {showConfirmPassword ? (
                  <EyeOffIcon className="size-4" />
                ) : (
                  <EyeIcon className="size-4" />
                )}
              </button>
            </div>
            {passwordForm.confirmPassword &&
              passwordForm.confirmPassword !== passwordForm.newPassword &&
              !passwordErrors.confirmPassword && (
                <p className="text-xs text-destructive">
                  Passwords do not match
                </p>
              )}
            <FieldError message={passwordErrors.confirmPassword} />
          </div>

          <Button
            type="submit"
            disabled={isChangingPassword || isDemoAccount}
            className="mt-1 h-10 w-full gap-2 rounded-lg font-semibold"
          >
            {isChangingPassword ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <KeyRoundIcon className="size-4" />
            )}
            {isChangingPassword ? "Updating…" : "Update password"}
          </Button>
        </form>

        <div className="mt-4 rounded-xl bg-primary/5 p-3.5">
          <div className="flex items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-background text-primary">
              <ShieldIcon className="size-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-primary">
                Password requirements
              </p>
              <p className="text-[11px] text-muted-foreground">
                A strong password should have:
              </p>
            </div>
          </div>

          <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
            {PASSWORD_RULES.map((rule) => {
              const met = rule.test(passwordForm.newPassword);
              return (
                <li
                  key={rule.label}
                  className={cn(
                    "flex items-start gap-2 text-xs transition-colors",
                    met ? "text-emerald-600" : "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full transition-colors",
                      met
                        ? "bg-emerald-100 text-emerald-600"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    <CheckIcon className="size-2.5" />
                  </span>
                  {rule.label}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
