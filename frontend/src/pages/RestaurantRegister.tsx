import { RestaurantRegisterForm } from "@/components/restaurant/RestaurantRegisterForm";
import { MotionReveal } from "@/components/MotionReveal";

export default function RestaurantRegister() {
  return (
    <div className="flex min-h-[calc(100svh-64px)] w-full items-center justify-center bg-linear-to-br from-background via-muted/20 to-background p-4 md:p-6">
      <MotionReveal y={16} className="w-full max-w-4xl">
        <RestaurantRegisterForm />
      </MotionReveal>
    </div>
  );
}
