import { RestaurantLoginForm } from "@/components/restaurant/RestaurantLoginForm"
import { DemoCredentials } from "@/components/demo-credentials"

export default function RestaurantLogin() {
  return (
    <div className="flex min-h-[calc(100svh-64px)] w-full items-center justify-center p-6 md:p-10 bg-gradient-to-br from-background via-muted/20 to-background">
      <div className="flex w-full max-w-4xl flex-col gap-6">
        <RestaurantLoginForm />
        <DemoCredentials role="restaurantOwner" />
      </div>
    </div>
  )
}
