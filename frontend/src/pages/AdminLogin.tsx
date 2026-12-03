import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { MotionReveal } from "@/components/MotionReveal";

export default function AdminLogin() {
  return (
    <div className="flex min-h-[calc(100svh-64px)] w-full items-center justify-center bg-linear-to-brrom-background via-muted/30 to-zinc-900/5 p-4 md:p-6">
      <MotionReveal
        y={16}
        className="grid w-full grid-cols-1 gap-4 xl:grid-cols-[minmax(250px,1fr)_minmax(0,960px)_minmax(250px,1fr)] xl:items-start"
      >
        <AdminLoginForm className="order-1 w-full max-w-160 justify-self-center lg:max-w-175 xl:order-0 xl:col-start-2 xl:row-start-1 xl:max-w-none" />
        <div
          className="hidden xl:col-start-3 xl:row-start-1 xl:block"
          aria-hidden="true"
        />
      </MotionReveal>
    </div>
  );
}
