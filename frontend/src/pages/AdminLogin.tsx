import { AdminLoginForm } from "@/components/admin/AdminLoginForm"
import { DemoCredentials } from "@/components/demo-credentials"

export default function AdminLogin() {
  return (
    <div className="flex min-h-[calc(100svh-64px)] w-full items-center justify-center bg-gradient-to-br from-background via-muted/30 to-zinc-900/5 p-4 md:p-6">
      <div className="grid w-full grid-cols-1 gap-4 xl:grid-cols-[minmax(250px,1fr)_minmax(0,960px)_minmax(250px,1fr)] xl:items-start">
        <AdminLoginForm className="order-1 w-full max-w-[640px] justify-self-center lg:max-w-[700px] xl:order-none xl:col-start-2 xl:row-start-1 xl:max-w-none" />
        <DemoCredentials
          role="admin"
          className="order-2 w-full max-w-[280px] justify-self-center xl:order-none xl:col-start-1 xl:row-start-1 xl:w-[230px] xl:max-w-none xl:justify-self-end"
        />
        <div className="hidden xl:col-start-3 xl:row-start-1 xl:block" aria-hidden="true" />
      </div>
    </div>
  )
}
