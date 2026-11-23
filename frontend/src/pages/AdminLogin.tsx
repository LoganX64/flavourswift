import { AdminLoginForm } from "@/components/admin/AdminLoginForm"
import { DemoCredentials } from "@/components/demo-credentials"

export default function AdminLogin() {
  return (
    <div className="flex min-h-[calc(100svh-64px)] w-full items-center justify-center p-6 md:p-10 bg-gradient-to-br from-background via-muted/30 to-zinc-900/5">
      <div className="flex w-full max-w-4xl flex-col gap-6">
        <AdminLoginForm />
        <DemoCredentials role="admin" />
      </div>
    </div>
  )
}
