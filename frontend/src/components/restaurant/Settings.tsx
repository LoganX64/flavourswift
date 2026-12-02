import { useEffect, useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  Loader2,
  LockIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  ShieldIcon,
  StoreIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getRestaurantMe,
  updateRestaurantMe,
  type Restaurant,
} from "@/api/restaurant.api";
import { authApi } from "@/api/auth.api";
import { updateMyPassword, updateMyProfile } from "@/api/user.api";
import { addressApi, type Address } from "@/api/address.api";
import { getApiErrorMessage } from "@/utils/api-error";
import { isDemoAccountEmail } from "@/utils/demo-accounts";
import { DemoAccountNotice } from "@/components/demo-account-notice";
import { isValidHttpUrl } from "@/utils/url";
import { toast } from "sonner";

interface ProfileFormState {
  userName: string;
  userEmail: string;
  userPhone: string;
  restaurantName: string;
  restaurantDescription: string;
  cuisines: string;
  imageUrl: string;
  deliveryFee: string;
  estimatedDeliveryTime: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
}

type ProfileErrors = Partial<Record<keyof ProfileFormState, string>>;

interface PasswordFormState {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

type PasswordErrors = Partial<Record<keyof PasswordFormState, string>>;

const emptyProfileForm: ProfileFormState = {
  userName: "",
  userEmail: "",
  userPhone: "",
  restaurantName: "",
  restaurantDescription: "",
  cuisines: "",
  imageUrl: "",
  deliveryFee: "2.99",
  estimatedDeliveryTime: "30",
  addressLine: "",
  city: "",
  state: "",
  pincode: "",
};

const emptyPasswordForm: PasswordFormState = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const PHONE_PATTERN = /^\+?[0-9]{10,15}$/;
const PINCODE_PATTERN = /^[A-Za-z0-9 -]{3,10}$/;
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

function parseCuisines(value: string): string[] {
  const seen = new Set<string>();
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => {
      if (!entry) return false;
      const key = entry.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-destructive">{message}</p>;
}

export function Settings() {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [address, setAddress] = useState<Address | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState<ProfileFormState>(emptyProfileForm);
  const [initialData, setInitialData] = useState<ProfileFormState | null>(null);
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({});

  const [passwordForm, setPasswordForm] =
    useState<PasswordFormState>(emptyPasswordForm);
  const [passwordErrors, setPasswordErrors] = useState<PasswordErrors>({});

  // Shared demo accounts cannot rotate their credentials.
  const isDemoAccount = isDemoAccountEmail(formData.userEmail);

  const fetchData = async () => {
    try {
      const [currentUser, currentRestaurant, addresses] = await Promise.all([
        authApi.getMe(),
        getRestaurantMe().catch(() => null),
        addressApi.getAll(),
      ]);

      const existingAddress = addresses.length > 0 ? addresses[0] : null;

      if (!currentUser) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      setRestaurant(currentRestaurant);
      setAddress(existingAddress);

      const data: ProfileFormState = {
        userName: currentUser.name || "",
        userEmail: currentUser.email || "",
        userPhone: currentUser.phone || "",
        restaurantName: currentRestaurant?.name || "",
        restaurantDescription: currentRestaurant?.description || "",
        cuisines: (currentRestaurant?.cuisines ?? []).join(", "),
        imageUrl: currentRestaurant?.imageUrl || "",
        deliveryFee: String(currentRestaurant?.deliveryFee ?? 2.99),
        estimatedDeliveryTime: String(
          currentRestaurant?.estimatedDeliveryTime ?? 30,
        ),
        addressLine:
          existingAddress?.addressLine || currentRestaurant?.addressLine || "",
        city: existingAddress?.city || currentRestaurant?.city || "",
        state: existingAddress?.state || currentRestaurant?.state || "",
        pincode: existingAddress?.pincode || currentRestaurant?.pincode || "",
      };

      setFormData(data);
      setInitialData(data);
      setProfileErrors({});
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to load details"));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void (async () => {
      await fetchData();
    })();
  }, []);

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { id, value } = event.target;
    setFormData((current) => ({ ...current, [id]: value }));
    setProfileErrors((current) => ({ ...current, [id]: undefined }));
  };

  const addressRequired =
    Boolean(restaurant) ||
    Boolean(address) ||
    [
      formData.addressLine,
      formData.city,
      formData.state,
      formData.pincode,
    ].some((value) => value.trim().length > 0);

  const validateProfile = (): ProfileErrors => {
    const errors: ProfileErrors = {};

    if (!formData.userName.trim()) {
      errors.userName = "Owner name is required.";
    }

    if (!PHONE_PATTERN.test(formData.userPhone.trim())) {
      errors.userPhone = "Enter 10–15 digits, optionally starting with +.";
    }

    if (restaurant && !formData.restaurantName.trim()) {
      errors.restaurantName = "Restaurant name is required.";
    }

    if (restaurant) {
      const cuisines = parseCuisines(formData.cuisines);
      if (cuisines.length > 10) {
        errors.cuisines = "Add at most 10 cuisines.";
      } else if (cuisines.some((cuisine) => cuisine.length > 40)) {
        errors.cuisines = "Each cuisine must be 40 characters or fewer.";
      }

      if (
        formData.imageUrl.trim() &&
        !isValidHttpUrl(formData.imageUrl.trim())
      ) {
        errors.imageUrl = "Enter a valid http(s) image URL.";
      }

      const deliveryFee = Number(formData.deliveryFee);
      if (
        formData.deliveryFee.trim() === "" ||
        !Number.isFinite(deliveryFee) ||
        deliveryFee < 0
      ) {
        errors.deliveryFee = "Delivery fee must be 0 or more.";
      }

      const deliveryTime = Number(formData.estimatedDeliveryTime);
      if (
        formData.estimatedDeliveryTime.trim() === "" ||
        !Number.isInteger(deliveryTime) ||
        deliveryTime < 1 ||
        deliveryTime > 240
      ) {
        errors.estimatedDeliveryTime =
          "Delivery time must be a whole number between 1 and 240 minutes.";
      }
    }

    if (addressRequired) {
      if (!formData.addressLine.trim()) {
        errors.addressLine = "Street address is required.";
      }
      if (!formData.city.trim()) errors.city = "City is required.";
      if (!formData.state.trim()) errors.state = "State is required.";
      if (!PINCODE_PATTERN.test(formData.pincode.trim())) {
        errors.pincode = "Enter a valid pincode.";
      }
    }

    return errors;
  };

  const handleSave = async () => {
    const errors = validateProfile();
    if (Object.keys(errors).length > 0) {
      setProfileErrors(errors);
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setIsSaving(true);

    try {
      await updateMyProfile({
        name: formData.userName.trim(),
        phone: formData.userPhone.trim(),
      });

      if (addressRequired) {
        const addressPayload = {
          label: "home" as const,
          addressLine: formData.addressLine.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          pincode: formData.pincode.trim(),
          isDefault: true,
        };

        if (address?._id) {
          await addressApi.update(address._id, addressPayload);
        } else {
          await addressApi.create(addressPayload);
        }
      }

      if (restaurant) {
        await updateRestaurantMe({
          name: formData.restaurantName.trim(),
          description: formData.restaurantDescription.trim(),
          cuisines: parseCuisines(formData.cuisines),
          imageUrl: formData.imageUrl.trim() || undefined,
          deliveryFee: Number(formData.deliveryFee),
          estimatedDeliveryTime: Number(formData.estimatedDeliveryTime),
          addressLine: formData.addressLine.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          pincode: formData.pincode.trim(),
        });
      }

      await fetchData();
      toast.success("Profile updated successfully.");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to update profile"));
    } finally {
      setIsSaving(false);
    }
  };

  const validatePassword = (): PasswordErrors => {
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
    }

    if (passwordForm.confirmPassword !== passwordForm.newPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    return errors;
  };

  const handleChangePassword = async () => {
    if (isDemoAccount) {
      toast.error("Password changes are disabled for demo accounts.");
      return;
    }

    const errors = validatePassword();
    if (Object.keys(errors).length > 0) {
      setPasswordErrors(errors);
      return;
    }

    setIsChangingPassword(true);

    try {
      await updateMyPassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success("Password changed successfully.");
      setPasswordForm(emptyPasswordForm);
      setPasswordErrors({});
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to change password"));
    } finally {
      setIsChangingPassword(false);
    }
  };

  const hasChanges = initialData
    ? (Object.keys(formData) as Array<keyof ProfileFormState>).some(
        (key) => formData[key] !== initialData[key],
      )
    : false;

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

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-105 w-full rounded-2xl" />
        <Skeleton className="h-90 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-10 animate-in fade-in duration-300">
      <section className="flex flex-col items-center gap-4 rounded-2xl bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:p-5">
        <Avatar className="size-16 shrink-0 border-2 border-background shadow-sm sm:size-20">
          <AvatarImage src={restaurant?.imageUrl || ""} />
          <AvatarFallback className="bg-primary/10 text-xl font-bold text-primary">
            {restaurant?.name?.substring(0, 2).toUpperCase() || "RE"}
          </AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col gap-1 text-center sm:text-left">
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
            {restaurant?.name || "Restaurant Name"}
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Manage your restaurant profile and account settings.
          </p>
          <div className="mt-1.5 flex flex-wrap justify-center gap-1.5 sm:justify-start">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                restaurant?.isApproved
                  ? "bg-emerald-500/10 text-emerald-700"
                  : "bg-amber-500/10 text-amber-700",
              )}
            >
              {restaurant?.isApproved ? "Verified Partner" : "Pending Approval"}
            </span>
            {restaurant?.isActive && (
              <span className="inline-flex items-center rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                Store Open
              </span>
            )}
          </div>
        </div>
      </section>

      <form
        className="rounded-2xl bg-card p-4 shadow-sm sm:p-5"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSave();
        }}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <StoreIcon className="size-4.5" />
          </span>
          <div>
            <h2 className="text-sm font-bold tracking-tight">
              Account & Restaurant
            </h2>
            <p className="text-xs text-muted-foreground">
              Update your contact details, restaurant profile and address.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-5">
          <div className="flex flex-col gap-3">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
              <StoreIcon className="size-3.5" />
              Profile
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="userName">Owner Name</Label>
                <Input
                  id="userName"
                  value={formData.userName}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(profileErrors.userName)}
                />
                <FieldError message={profileErrors.userName} />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="userEmail">Login Email</Label>
                <div className="relative">
                  <MailIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="userEmail"
                    disabled
                    value={formData.userEmail}
                    className="cursor-not-allowed bg-muted/50 pl-9 text-muted-foreground"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="userPhone">Contact Phone</Label>
                <div className="relative">
                  <PhoneIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="userPhone"
                    value={formData.userPhone}
                    onChange={handleInputChange}
                    aria-invalid={Boolean(profileErrors.userPhone)}
                    className="pl-9"
                  />
                </div>
                <FieldError message={profileErrors.userPhone} />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="restaurantName">Restaurant Name</Label>
                <Input
                  id="restaurantName"
                  value={formData.restaurantName}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(profileErrors.restaurantName)}
                />
                <FieldError message={profileErrors.restaurantName} />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="restaurantDescription">
                  Restaurant Description
                </Label>
                <Textarea
                  id="restaurantDescription"
                  value={formData.restaurantDescription}
                  onChange={handleInputChange}
                  placeholder="Tell customers about your restaurant"
                  className="min-h-20 resize-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cuisines">Cuisines</Label>
                <Input
                  id="cuisines"
                  value={formData.cuisines}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(profileErrors.cuisines)}
                  placeholder="Pizza, Italian, Fast Food"
                />
                <p className="text-xs text-muted-foreground">
                  Separate cuisines with commas. Maximum 10.
                </p>
                <FieldError message={profileErrors.cuisines} />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="imageUrl">Cover Image URL</Label>
                <Input
                  id="imageUrl"
                  value={formData.imageUrl}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(profileErrors.imageUrl)}
                  placeholder="https://res.cloudinary.com/..."
                />
                <p className="text-xs text-muted-foreground">
                  Paste an HTTPS image URL. Leave empty to use the placeholder.
                </p>
                <FieldError message={profileErrors.imageUrl} />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="deliveryFee">Delivery Fee ($)</Label>
                <Input
                  id="deliveryFee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.deliveryFee}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(profileErrors.deliveryFee)}
                />
                <FieldError message={profileErrors.deliveryFee} />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="estimatedDeliveryTime">
                  Delivery Time (min)
                </Label>
                <Input
                  id="estimatedDeliveryTime"
                  type="number"
                  min="1"
                  max="240"
                  step="1"
                  value={formData.estimatedDeliveryTime}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(profileErrors.estimatedDeliveryTime)}
                />
                <FieldError message={profileErrors.estimatedDeliveryTime} />
              </div>
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
              <MapPinIcon className="size-3.5" />
              Address
            </h3>

            <div className="mt-3 flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="addressLine">Street Address</Label>
                <Textarea
                  id="addressLine"
                  value={formData.addressLine}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(profileErrors.addressLine)}
                  placeholder="Street, building, area"
                  className="min-h-20 resize-none"
                />
                <FieldError message={profileErrors.addressLine} />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    aria-invalid={Boolean(profileErrors.city)}
                  />
                  <FieldError message={profileErrors.city} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    aria-invalid={Boolean(profileErrors.state)}
                  />
                  <FieldError message={profileErrors.state} />
                </div>
                <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
                  <Label htmlFor="pincode">Zip Code</Label>
                  <Input
                    id="pincode"
                    value={formData.pincode}
                    onChange={handleInputChange}
                    aria-invalid={Boolean(profileErrors.pincode)}
                  />
                  <FieldError message={profileErrors.pincode} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-end border-t pt-4">
          <Button
            type="submit"
            disabled={isSaving || !hasChanges}
            className="h-10 rounded-lg px-5 font-semibold"
          >
            {isSaving && <Loader2 className="mr-2 size-4 animate-spin" />}
            Save Changes
          </Button>
        </div>
      </form>

      <section className="rounded-2xl bg-card p-4 shadow-sm sm:p-5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <LockIcon className="size-4.5" />
          </span>
          <div>
            <h2 className="text-sm font-bold tracking-tight">
              Change Password
            </h2>
            <p className="text-xs text-muted-foreground">
              Update your password to keep your account secure.
            </p>
          </div>
        </div>

        {isDemoAccount && <DemoAccountNotice />}

        <form
          className="mt-4 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void handleChangePassword();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="currentPassword">Current Password</Label>
            <div className="relative">
              <Input
                id="currentPassword"
                type={showCurrentPassword ? "text" : "password"}
                value={passwordForm.currentPassword}
                onChange={(event) => {
                  setPasswordForm((current) => ({
                    ...current,
                    currentPassword: event.target.value,
                  }));
                  setPasswordErrors((current) => ({
                    ...current,
                    currentPassword: undefined,
                  }));
                }}
                placeholder="Enter current password"
                disabled={isDemoAccount}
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
            <Label htmlFor="newPassword">New Password</Label>
            <div className="relative">
              <Input
                id="newPassword"
                type={showNewPassword ? "text" : "password"}
                value={passwordForm.newPassword}
                onChange={(event) => {
                  setPasswordForm((current) => ({
                    ...current,
                    newPassword: event.target.value,
                  }));
                  setPasswordErrors((current) => ({
                    ...current,
                    newPassword: undefined,
                  }));
                }}
                placeholder="Enter new password"
                disabled={isDemoAccount}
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
            <Label htmlFor="confirmPassword">Confirm New Password</Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                value={passwordForm.confirmPassword}
                onChange={(event) => {
                  setPasswordForm((current) => ({
                    ...current,
                    confirmPassword: event.target.value,
                  }));
                  setPasswordErrors((current) => ({
                    ...current,
                    confirmPassword: undefined,
                  }));
                }}
                placeholder="Re-enter new password"
                disabled={isDemoAccount}
                className={cn(
                  "pr-10",
                  passwordForm.confirmPassword &&
                    passwordForm.confirmPassword !== passwordForm.newPassword &&
                    "border-destructive focus-visible:ring-destructive",
                )}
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
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LockIcon className="size-4" />
            )}
            {isChangingPassword ? "Updating…" : "Update Password"}
          </Button>
        </form>

        <div className="mt-4 rounded-xl bg-primary/5 p-3.5">
          <div className="flex items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-background text-primary">
              <ShieldIcon className="size-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-primary">
                Password Requirements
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
