import { SignupForm } from "@/components/signup-form"
import { MotionReveal } from "@/components/MotionReveal"

export default function Register() {
  return (
    <div className="flex min-h-[calc(100svh-64px)] w-full items-center justify-center p-4 md:p-6">
      <MotionReveal y={16} className="w-full max-w-4xl">
        <SignupForm />
      </MotionReveal>
    </div>
  )
}
