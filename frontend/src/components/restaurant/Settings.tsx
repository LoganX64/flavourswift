import { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import {
  EyeIcon,
  EyeOffIcon,
  Loader2,
  LockIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  StoreIcon,
} from 'lucide-react';
import {
  getRestaurantMe,
  updateRestaurantMe,
  type Restaurant,
} from '@/api/restaurant.api';
import { authApi } from '@/api/auth.api';
import { updateMyPassword, updateMyProfile } from '@/api/user.api';
import { addressApi, type Address } from '@/api/address.api';
import { getApiErrorMessage } from '@/utils/api-error';
import { toast } from 'sonner';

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
  userName: '',
  userEmail: '',
  userPhone: '',
  restaurantName: '',
  restaurantDescription: '',
  cuisines: '',
  imageUrl: '',
  deliveryFee: '2.99',
  estimatedDeliveryTime: '30',
  addressLine: '',
  city: '',
  state: '',
  pincode: '',
};

const emptyPasswordForm: PasswordFormState = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

const PHONE_PATTERN = /^\+?[0-9]{10,15}$/;
const PINCODE_PATTERN = /^[A-Za-z0-9 -]{3,10}$/;
const PASSWORD_PATTERN =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$/;

function parseCuisines(value: string): string[] {
  const seen = new Set<string>();
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => {
      if (!entry) return false;
      const key = entry.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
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

  const [formData, setFormData] = useState<ProfileFormState>(emptyProfileForm);
  const [initialData, setInitialData] = useState<ProfileFormState | null>(null);
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({});

  const [passwordForm, setPasswordForm] =
    useState<PasswordFormState>(emptyPasswordForm);
  const [passwordErrors, setPasswordErrors] = useState<PasswordErrors>({});

  const fetchData = async () => {
    try {
      const [currentUser, currentRestaurant, addresses] = await Promise.all([
        authApi.getMe(),
        getRestaurantMe().catch(() => null),
        addressApi.getAll(),
      ]);

      const existingAddress = addresses.length > 0 ? addresses[0] : null;

      setRestaurant(currentRestaurant);
      setAddress(existingAddress);

      const data: ProfileFormState = {
        userName: currentUser.name || '',
        userEmail: currentUser.email || '',
        userPhone: currentUser.phone || '',
        restaurantName: currentRestaurant?.name || '',
        restaurantDescription: currentRestaurant?.description || '',
        cuisines: (currentRestaurant?.cuisines ?? []).join(', '),
        imageUrl: currentRestaurant?.imageUrl || '',
        deliveryFee: String(currentRestaurant?.deliveryFee ?? 2.99),
        estimatedDeliveryTime: String(
          currentRestaurant?.estimatedDeliveryTime ?? 30
        ),
        addressLine:
          existingAddress?.addressLine || currentRestaurant?.addressLine || '',
        city: existingAddress?.city || currentRestaurant?.city || '',
        state: existingAddress?.state || currentRestaurant?.state || '',
        pincode: existingAddress?.pincode || currentRestaurant?.pincode || '',
      };

      setFormData(data);
      setInitialData(data);
      setProfileErrors({});
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to load details'));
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
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { id, value } = event.target;
    setFormData((current) => ({ ...current, [id]: value }));
    setProfileErrors((current) => ({ ...current, [id]: undefined }));
  };

  const addressRequired =
    Boolean(restaurant) ||
    Boolean(address) ||
    [formData.addressLine, formData.city, formData.state, formData.pincode].some(
      (value) => value.trim().length > 0
    );

  const validateProfile = (): ProfileErrors => {
    const errors: ProfileErrors = {};

    if (!formData.userName.trim()) {
      errors.userName = 'Owner name is required.';
    }

    if (!PHONE_PATTERN.test(formData.userPhone.trim())) {
      errors.userPhone = 'Enter 10–15 digits, optionally starting with +.';
    }

    if (restaurant && !formData.restaurantName.trim()) {
      errors.restaurantName = 'Restaurant name is required.';
    }

    if (restaurant) {
      const cuisines = parseCuisines(formData.cuisines);
      if (cuisines.length > 10) {
        errors.cuisines = 'Add at most 10 cuisines.';
      } else if (cuisines.some((cuisine) => cuisine.length > 40)) {
        errors.cuisines = 'Each cuisine must be 40 characters or fewer.';
      }

      if (formData.imageUrl.trim() && !isValidHttpUrl(formData.imageUrl.trim())) {
        errors.imageUrl = 'Enter a valid http(s) image URL.';
      }

      const deliveryFee = Number(formData.deliveryFee);
      if (
        formData.deliveryFee.trim() === '' ||
        !Number.isFinite(deliveryFee) ||
        deliveryFee < 0
      ) {
        errors.deliveryFee = 'Delivery fee must be 0 or more.';
      }

      const deliveryTime = Number(formData.estimatedDeliveryTime);
      if (
        formData.estimatedDeliveryTime.trim() === '' ||
        !Number.isInteger(deliveryTime) ||
        deliveryTime < 1 ||
        deliveryTime > 240
      ) {
        errors.estimatedDeliveryTime =
          'Delivery time must be a whole number between 1 and 240 minutes.';
      }
    }

    if (addressRequired) {
      if (!formData.addressLine.trim()) {
        errors.addressLine = 'Street address is required.';
      }
      if (!formData.city.trim()) errors.city = 'City is required.';
      if (!formData.state.trim()) errors.state = 'State is required.';
      if (!PINCODE_PATTERN.test(formData.pincode.trim())) {
        errors.pincode = 'Enter a valid pincode.';
      }
    }

    return errors;
  };

  const handleSave = async () => {
    const errors = validateProfile();
    if (Object.keys(errors).length > 0) {
      setProfileErrors(errors);
      toast.error('Please fix the highlighted fields.');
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
          label: 'home' as const,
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
      toast.success('Profile updated successfully.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update profile'));
    } finally {
      setIsSaving(false);
    }
  };

  const validatePassword = (): PasswordErrors => {
    const errors: PasswordErrors = {};

    if (!passwordForm.currentPassword) {
      errors.currentPassword = 'Current password is required.';
    }

    if (!passwordForm.newPassword) {
      errors.newPassword = 'New password is required.';
    } else if (!PASSWORD_PATTERN.test(passwordForm.newPassword)) {
      errors.newPassword =
        'Use at least 8 characters with uppercase, lowercase, a number and a special character.';
    }

    if (passwordForm.confirmPassword !== passwordForm.newPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    return errors;
  };

  const handleChangePassword = async () => {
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
      toast.success('Password changed successfully.');
      setPasswordForm(emptyPasswordForm);
      setPasswordErrors({});
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to change password'));
    } finally {
      setIsChangingPassword(false);
    }
  };

  const hasChanges = initialData
    ? (Object.keys(formData) as Array<keyof ProfileFormState>).some(
        (key) => formData[key] !== initialData[key]
      )
    : false;

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-[420px] w-full" />
        <Skeleton className="h-[360px] w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-10 animate-in fade-in duration-300">
      <Card className="overflow-hidden border shadow-none">
        <CardHeader className="bg-muted/40">
          <div className="flex flex-col items-center gap-5 md:flex-row">
            <Avatar className="size-20 border-4 border-background shadow-lg">
              <AvatarImage src={restaurant?.imageUrl || ''} />
              <AvatarFallback className="bg-primary text-2xl font-bold text-primary-foreground">
                {restaurant?.name?.substring(0, 2).toUpperCase() || 'RE'}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-1 text-center md:text-left">
              <CardTitle className="text-2xl font-bold tracking-tight">
                {restaurant?.name || 'Restaurant Name'}
              </CardTitle>
              <CardDescription>
                Manage your restaurant profile and account settings.
              </CardDescription>
              <div className="mt-2 flex flex-wrap justify-center gap-2 md:justify-start">
                <Badge
                  variant="secondary"
                  className="border-none bg-emerald-500/10 px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-400"
                >
                  {restaurant?.isApproved ? 'Verified Partner' : 'Pending Approval'}
                </Badge>
                {restaurant?.isActive && (
                  <Badge
                    variant="secondary"
                    className="border-none bg-blue-500/10 px-2.5 py-1 font-semibold text-blue-700 dark:text-blue-400"
                  >
                    Store Open
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Card className="border shadow-none">
        <CardHeader>
          <CardTitle className="text-lg font-bold">Account & Restaurant</CardTitle>
          <CardDescription>
            Update your contact details, restaurant profile and address.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-8">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-primary">
                <StoreIcon className="size-4" />
                Profile
              </h3>

              <div className="flex flex-col gap-2">
                <Label htmlFor="userName">Owner Name</Label>
                <Input
                  id="userName"
                  value={formData.userName}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(profileErrors.userName)}
                  className="h-11 bg-muted/30"
                />
                <FieldError message={profileErrors.userName} />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="userEmail">Login Email</Label>
                <div className="relative">
                  <MailIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="userEmail"
                    disabled
                    value={formData.userEmail}
                    className="h-11 cursor-not-allowed bg-muted/30 pl-10 text-muted-foreground"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="userPhone">Contact Phone</Label>
                <div className="relative">
                  <PhoneIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="userPhone"
                    value={formData.userPhone}
                    onChange={handleInputChange}
                    aria-invalid={Boolean(profileErrors.userPhone)}
                    className="h-11 bg-muted/30 pl-10"
                  />
                </div>
                <FieldError message={profileErrors.userPhone} />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="restaurantName">Restaurant Name</Label>
                <Input
                  id="restaurantName"
                  value={formData.restaurantName}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(profileErrors.restaurantName)}
                  className="h-11 bg-muted/30"
                />
                <FieldError message={profileErrors.restaurantName} />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="restaurantDescription">Restaurant Description</Label>
                <Textarea
                  id="restaurantDescription"
                  value={formData.restaurantDescription}
                  onChange={handleInputChange}
                  placeholder="Tell customers about your restaurant"
                  className="min-h-[90px] resize-none bg-muted/30"
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="cuisines">Cuisines</Label>
                <Input
                  id="cuisines"
                  value={formData.cuisines}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(profileErrors.cuisines)}
                  placeholder="Pizza, Italian, Fast Food"
                  className="h-11 bg-muted/30"
                />
                <p className="text-xs text-muted-foreground">
                  Separate cuisines with commas. Maximum 10.
                </p>
                <FieldError message={profileErrors.cuisines} />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="imageUrl">Cover Image URL</Label>
                <Input
                  id="imageUrl"
                  value={formData.imageUrl}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(profileErrors.imageUrl)}
                  placeholder="https://res.cloudinary.com/..."
                  className="h-11 bg-muted/30"
                />
                <p className="text-xs text-muted-foreground">
                  Paste an HTTPS image URL. Leave empty to use the placeholder.
                </p>
                <FieldError message={profileErrors.imageUrl} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="deliveryFee">Delivery Fee ($)</Label>
                  <Input
                    id="deliveryFee"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.deliveryFee}
                    onChange={handleInputChange}
                    aria-invalid={Boolean(profileErrors.deliveryFee)}
                    className="h-11 bg-muted/30"
                  />
                  <FieldError message={profileErrors.deliveryFee} />
                </div>
                <div className="flex flex-col gap-2">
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
                    className="h-11 bg-muted/30"
                  />
                  <FieldError message={profileErrors.estimatedDeliveryTime} />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-primary">
                <MapPinIcon className="size-4" />
                Address
              </h3>

              <div className="flex flex-col gap-2">
                <Label htmlFor="addressLine">Street Address</Label>
                <Input
                  id="addressLine"
                  value={formData.addressLine}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(profileErrors.addressLine)}
                  className="h-11 bg-muted/30"
                />
                <FieldError message={profileErrors.addressLine} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    aria-invalid={Boolean(profileErrors.city)}
                    className="h-11 bg-muted/30"
                  />
                  <FieldError message={profileErrors.city} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    aria-invalid={Boolean(profileErrors.state)}
                    className="h-11 bg-muted/30"
                  />
                  <FieldError message={profileErrors.state} />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="pincode">Zip Code</Label>
                <Input
                  id="pincode"
                  value={formData.pincode}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(profileErrors.pincode)}
                  className="h-11 bg-muted/30"
                />
                <FieldError message={profileErrors.pincode} />
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t pt-6">
            <Button
              onClick={() => void handleSave()}
              disabled={isSaving || !hasChanges}
              className="h-11 px-8 font-bold"
            >
              {isSaving && <Loader2 className="mr-2 size-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border shadow-none">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
              <LockIcon className="size-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold">Change Password</CardTitle>
              <CardDescription>
                Use at least 8 characters with uppercase, lowercase, a number
                and a special character.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex max-w-md flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="currentPassword">Current Password</Label>
              <div className="relative">
                <Input
                  id="currentPassword"
                  type={showCurrentPassword ? 'text' : 'password'}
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
                  className="h-11 bg-muted/30 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword((current) => !current)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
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

            <div className="flex flex-col gap-2">
              <Label htmlFor="newPassword">New Password</Label>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showNewPassword ? 'text' : 'password'}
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
                  className="h-11 bg-muted/30 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((current) => !current)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showNewPassword ? (
                    <EyeOffIcon className="size-4" />
                  ) : (
                    <EyeIcon className="size-4" />
                  )}
                </button>
              </div>
              <FieldError message={passwordErrors.newPassword} />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <Input
                id="confirmPassword"
                type="password"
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
                className="h-11 bg-muted/30"
              />
              <FieldError message={passwordErrors.confirmPassword} />
            </div>
          </div>

          <div className="flex justify-end border-t pt-4">
            <Button
              onClick={() => void handleChangePassword()}
              disabled={isChangingPassword}
              className="h-11 px-8 font-bold"
            >
              {isChangingPassword && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Update Password
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
