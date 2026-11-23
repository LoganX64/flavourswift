import { LoginForm } from "@/components/login-form"
import { DemoCredentials } from "@/components/demo-credentials"

export default function Login() {
  return (
    <div className="flex min-h-[calc(100svh-64px)] w-full items-center justify-center p-6 md:p-10">
      <div className="flex w-full max-w-4xl flex-col gap-6">
        <LoginForm />
        <DemoCredentials role="customer" />
      </div>
    </div>
  )
}
