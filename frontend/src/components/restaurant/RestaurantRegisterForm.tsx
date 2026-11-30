import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  ChefHat,
  Mail,
  Lock,
  Store,
  ArrowRight,
  ArrowLeft,
  User,
  Phone,
  MapPin,
  Sparkles,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

type RestaurantRegisterFormProps = React.ComponentProps<"div">;

export function RestaurantRegisterForm({
  className,
  ...props
}: RestaurantRegisterFormProps) {
  const navigate = useNavigate();
  const { registerRestaurant } = useAuth();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    ownerName: "",
    email: "",
    password: "",
    confirmPassword: "",
    restaurantName: "",
    phone: "",
    cuisineType: "",
    city: "",
    state: "",
    pincode: "",
    address: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.id]: e.target.value,
    });
  };

  const handleSelectChange = (value: string) => {
    setFormData({
      ...formData,
      cuisineType: value,
    });
  };

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (
        !formData.ownerName ||
        !formData.email ||
        !formData.password ||
        !formData.confirmPassword
      ) {
        toast.error("Please fill all owner details");
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        toast.error("Passwords do not match");
        return;
      }
      // Just advance to step 2, no API call yet
      setStep(2);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formData.restaurantName ||
      !formData.phone ||
      !formData.city ||
      !formData.state ||
      !formData.pincode ||
      !formData.address
    ) {
      toast.error("Please fill all restaurant details");
      return;
    }

    setIsLoading(true);

    try {
      await registerRestaurant(
        {
          name: formData.ownerName,
          email: formData.email,
          password: formData.password,
          phone: formData.phone,
        },
        {
          name: formData.restaurantName,
          addressLine: formData.address,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode,
          cuisines: formData.cuisineType ? [formData.cuisineType] : [],
        },
      );

      toast.success("Application Submitted Successfully!", {
        description:
          "Your restaurant application is under review. Please log in.",
        icon: <Sparkles className="size-5 text-primary" />,
      });

      navigate("/restaurant/login", { replace: true });
    } catch (error) {
      toast.error("Restaurant Creation Failed", {
        description:
          error instanceof Error
            ? error.message
            : "Failed to submit restaurant details.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="w-full overflow-hidden p-0 shadow-sm">
        <CardContent className="grid p-0 md:grid-cols-2">
          {/* Left panel: Registration Flow */}
          <div className="flex flex-col justify-center p-5 sm:p-6">
            <div className="mb-5 flex flex-col items-center gap-1 text-center">
              <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <ChefHat className="size-5 animate-pulse" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-foreground font-heading">
                Partner Registration
              </h1>
              <p className="text-xs text-muted-foreground">
                Join our network of elite kitchens and boost your sales
              </p>

              {/* Progress Steps Indicators */}
              <div className="mt-3 flex w-full max-w-50 items-center justify-center gap-2">
                <div
                  className={cn(
                    "h-1 flex-1 rounded-full transition-all duration-300",
                    step >= 1 ? "bg-primary" : "bg-muted",
                  )}
                />
                <div
                  className={cn(
                    "h-1 flex-1 rounded-full transition-all duration-300",
                    step >= 2 ? "bg-primary" : "bg-muted",
                  )}
                />
              </div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground mt-1">
                Step {step} of 2:{" "}
                {step === 1 ? "Owner Profile" : "Restaurant Details"}
              </span>
            </div>

            {step === 1 ? (
              <form onSubmit={handleNext} className="grid gap-4">
                <div className="grid gap-2">
                  <Label
                    htmlFor="ownerName"
                    className="text-left font-semibold text-xs uppercase tracking-wider text-muted-foreground"
                  >
                    Full Name
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 size-4 text-muted-foreground/70" />
                    <Input
                      id="ownerName"
                      type="text"
                      placeholder="Chef John Doe"
                      value={formData.ownerName}
                      onChange={handleChange}
                      className="h-10 rounded-2xl border-muted-foreground/20 pl-10 focus-visible:ring-primary"
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label
                    htmlFor="email"
                    className="text-left font-semibold text-xs uppercase tracking-wider text-muted-foreground"
                  >
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 size-4 text-muted-foreground/70" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="john@restaurant.com"
                      value={formData.email}
                      onChange={handleChange}
                      className="h-10 rounded-2xl border-muted-foreground/20 pl-10 focus-visible:ring-primary"
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label
                    htmlFor="password"
                    className="text-left font-semibold text-xs uppercase tracking-wider text-muted-foreground"
                  >
                    Create Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 size-4 text-muted-foreground/70" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={formData.password}
                      onChange={handleChange}
                      className="h-10 rounded-2xl border-muted-foreground/20 pl-10 pr-10 focus-visible:ring-primary"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1 leading-tight">
                    Must be at least 8 chars, 1 uppercase, 1 lowercase, 1
                    number, 1 special char.
                  </p>
                </div>

                <div className="grid gap-2">
                  <Label
                    htmlFor="confirmPassword"
                    className="text-left font-semibold text-xs uppercase tracking-wider text-muted-foreground"
                  >
                    Confirm Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 size-4 text-muted-foreground/70" />
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      className="h-10 rounded-2xl border-muted-foreground/20 pl-10 pr-10 focus-visible:ring-primary"
                      required
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="mt-2 h-10 w-full rounded-2xl text-sm font-semibold"
                >
                  <span className="flex items-center justify-center gap-1.5">
                    Continue to Details
                    <ArrowRight className="size-4" />
                  </span>
                </Button>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="grid gap-3">
                <div className="grid gap-1.5">
                  <Label
                    htmlFor="restaurantName"
                    className="text-left font-semibold text-xs uppercase tracking-wider text-muted-foreground"
                  >
                    Restaurant Name
                  </Label>
                  <div className="relative">
                    <Store className="absolute left-3 top-3 size-4 text-muted-foreground/70" />
                    <Input
                      id="restaurantName"
                      type="text"
                      placeholder="The Gourmet Bistro"
                      value={formData.restaurantName}
                      onChange={handleChange}
                      className="h-10 rounded-2xl border-muted-foreground/20 pl-10 focus-visible:ring-primary"
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <Label
                    htmlFor="phone"
                    className="text-left font-semibold text-xs uppercase tracking-wider text-muted-foreground"
                  >
                    Contact Number
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 size-4 text-muted-foreground/70" />
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+1 (555) 000-0000"
                      value={formData.phone}
                      onChange={handleChange}
                      className="h-10 rounded-2xl border-muted-foreground/20 pl-10 focus-visible:ring-primary"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-1.5">
                    <Label
                      htmlFor="city"
                      className="text-left font-semibold text-xs uppercase tracking-wider text-muted-foreground"
                    >
                      City
                    </Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 size-4 text-muted-foreground/70" />
                      <Input
                        id="city"
                        type="text"
                        placeholder="Mumbai"
                        value={formData.city}
                        onChange={handleChange}
                        className="h-10 rounded-2xl border-muted-foreground/20 pl-10 focus-visible:ring-primary"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid gap-1.5">
                    <Label
                      htmlFor="state"
                      className="text-left font-semibold text-xs uppercase tracking-wider text-muted-foreground"
                    >
                      State
                    </Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 size-4 text-muted-foreground/70" />
                      <Input
                        id="state"
                        type="text"
                        placeholder="Maharashtra"
                        value={formData.state}
                        onChange={handleChange}
                        className="h-10 rounded-2xl border-muted-foreground/20 pl-10 focus-visible:ring-primary"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid gap-1.5">
                    <Label
                      htmlFor="cuisine"
                      className="text-left font-semibold text-xs uppercase tracking-wider text-muted-foreground"
                    >
                      Cuisine
                    </Label>
                    <Select
                      onValueChange={handleSelectChange}
                      defaultValue={formData.cuisineType}
                    >
                      <SelectTrigger className="h-10 rounded-2xl border-muted-foreground/20 text-left">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Italian">Italian</SelectItem>
                        <SelectItem value="Burgers">Burgers</SelectItem>
                        <SelectItem value="Asian">Asian</SelectItem>
                        <SelectItem value="Desserts">Desserts</SelectItem>
                        <SelectItem value="Healthy">Healthy</SelectItem>
                        <SelectItem value="Mexican">Mexican</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1.5">
                    <Label
                      htmlFor="pincode"
                      className="text-left font-semibold text-xs uppercase tracking-wider text-muted-foreground"
                    >
                      Pincode
                    </Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 size-4 text-muted-foreground/70" />
                      <Input
                        id="pincode"
                        type="text"
                        placeholder="110001"
                        value={formData.pincode}
                        onChange={handleChange}
                        className="h-10 rounded-2xl border-muted-foreground/20 pl-10 focus-visible:ring-primary"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <Label
                    htmlFor="address"
                    className="text-left font-semibold text-xs uppercase tracking-wider text-muted-foreground"
                  >
                    Full Restaurant Address
                  </Label>
                  <Input
                    id="address"
                    type="text"
                    placeholder="123 Main Street, Suite 400"
                    value={formData.address}
                    onChange={handleChange}
                    className="h-10 rounded-2xl border-muted-foreground/20 focus-visible:ring-primary"
                    required
                  />
                </div>

                <div className="mt-2 flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(1)}
                    className="h-10 flex-1 rounded-2xl text-sm font-semibold"
                  >
                    <span className="flex items-center justify-center gap-1">
                      <ArrowLeft className="size-4" />
                      Back
                    </span>
                  </Button>
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="h-10 flex-2 rounded-2xl text-sm font-semibold"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2 justify-center">
                        <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Submitting...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-1.5">
                        Submit Application
                        <ArrowRight className="size-4" />
                      </span>
                    )}
                  </Button>
                </div>
              </form>
            )}

            <div className="mt-5 text-center text-xs text-muted-foreground">
              Already registered as a partner?{" "}
              <Link
                to="/restaurant/login"
                className="font-semibold text-primary hover:underline underline-offset-4"
              >
                Partner Sign In
              </Link>
            </div>
          </div>

          {/* Right panel: Modern culinary imagery with overlay */}
          <div className="relative hidden md:block overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&q=80&w=1200"
              alt="Kitchen background"
              className="absolute inset-0 h-full w-full object-cover brightness-[0.7]"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black via-black/40 to-transparent flex flex-col justify-end p-6 text-white">
              <div className="mb-3 flex w-fit items-center gap-2 rounded-full border border-white/10 bg-primary/20 px-3 py-1.5 backdrop-blur-md">
                <Sparkles className="size-4 text-primary animate-spin" />
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  Join FlavorSwift
                </span>
              </div>
              <h2 className="mb-2 text-2xl font-bold font-heading leading-tight text-white">
                Increase Your Delivery & Takeout Orders
              </h2>
              <p className="max-w-sm text-xs text-neutral-300">
                Get access to thousands of hungry food lovers in your zip code.
                Optimize your cooking efficiency and watch your business expand
                with our marketing resources.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="text-center text-[11px] text-muted-foreground">
        By registering, you agree to FlavorSwift Partner{" "}
        <a href="#" className="underline underline-offset-4">
          Agreement
        </a>{" "}
        &{" "}
        <a href="#" className="underline underline-offset-4">
          Privacy Terms
        </a>
        .
      </div>
    </div>
  );
}
