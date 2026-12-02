import { useState, useContext } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CheckIcon, EyeIcon, EyeOffIcon, LockIcon, ShieldIcon } from "lucide-react"
import { AuthContext } from "@/context/auth-context"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/utils/api-error"
import { isDemoAccountEmail } from "@/utils/demo-accounts"
import { DemoAccountNotice } from "@/components/demo-account-notice"
import { cn } from "@/lib/utils"

const PASSWORD_RULES = [
  { label: "Minimum 8 characters", test: (p: string) => p.length >= 8 },
  { label: "At least one uppercase letter (A–Z)", test: (p: string) => /[A-Z]/.test(p) },
  { label: "At least one lowercase letter (a–z)", test: (p: string) => /[a-z]/.test(p) },
  { label: "At least one number (0–9)", test: (p: string) => /[0-9]/.test(p) },
  { label: "At least one special character (!@#$ etc.)", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
] as const

export function SecurityTab() {
  const { user, updatePassword } = useContext(AuthContext)!
  const isDemoAccount = isDemoAccountEmail(user?.email)

  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  })
  const [show, setShow] = useState({
    current: false,
    newPwd: false,
    confirm: false,
  })
  const [saving, setSaving] = useState(false)

  const toggle = (field: keyof typeof show) =>
    setShow((s) => ({ ...s, [field]: !s[field] }))

  const validate = () => {
    if (!form.currentPassword) { toast.error("Current password is required"); return false }
    for (const rule of PASSWORD_RULES) {
      if (!rule.test(form.newPassword)) {
        toast.error(`New password must include: ${rule.label.toLowerCase()}`)
        return false
      }
    }
    if (form.newPassword !== form.confirmPassword) { toast.error("Passwords do not match"); return false }
    if (form.newPassword === form.currentPassword) { toast.error("New password must differ from current password"); return false }
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isDemoAccount) {
      toast.error("Password changes are disabled for demo accounts.")
      return
    }
    if (!validate()) return
    try {
      setSaving(true)
      await updatePassword(form.currentPassword, form.newPassword)
      toast.success("Password updated successfully")
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" })
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update password"))
    } finally {
      setSaving(false)
    }
  }

  const strength = PASSWORD_RULES.reduce(
    (score, rule) => (rule.test(form.newPassword) ? score + 1 : score),
    0
  )

  const strengthLabel = ["", "Very Weak", "Weak", "Fair", "Strong", "Very Strong"][strength]
  const strengthColor = ["", "bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-blue-500", "bg-green-500"][strength]

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight">Security</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your password and keep your account safe
        </p>
      </div>

      <div className="w-full max-w-2xl rounded-2xl bg-card p-4 shadow-sm sm:p-5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <LockIcon className="size-4.5" />
          </span>
          <div>
            <h3 className="text-sm font-bold tracking-tight">Change Password</h3>
            <p className="text-xs text-muted-foreground">
              Update your password to keep your account secure.
            </p>
          </div>
        </div>

        {isDemoAccount && <DemoAccountNotice />}

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="current-password">Current Password</Label>
            <div className="relative">
              <Input
                id="current-password"
                type={show.current ? "text" : "password"}
                value={form.currentPassword}
                onChange={(e) => setForm((f) => ({ ...f, currentPassword: e.target.value }))}
                placeholder="Enter current password"
                disabled={isDemoAccount}
                className="h-9 pr-10"
              />
              <button
                type="button"
                onClick={() => toggle("current")}
                aria-label={show.current ? "Hide current password" : "Show current password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              >
                {show.current ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="new-password">New Password</Label>
            <div className="relative">
              <Input
                id="new-password"
                type={show.newPwd ? "text" : "password"}
                value={form.newPassword}
                onChange={(e) => setForm((f) => ({ ...f, newPassword: e.target.value }))}
                placeholder="Enter new password"
                disabled={isDemoAccount}
                className="h-9 pr-10"
              />
              <button
                type="button"
                onClick={() => toggle("newPwd")}
                aria-label={show.newPwd ? "Hide new password" : "Show new password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              >
                {show.newPwd ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
              </button>
            </div>
            {form.newPassword && (
              <div className="flex flex-col gap-1 pt-0.5">
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className={cn(
                        "h-1.5 flex-1 rounded-full transition-all",
                        i <= strength ? strengthColor : "bg-muted"
                      )}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Strength: <span className="font-medium">{strengthLabel}</span>
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="confirm-password">Confirm New Password</Label>
            <div className="relative">
              <Input
                id="confirm-password"
                type={show.confirm ? "text" : "password"}
                value={form.confirmPassword}
                onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                placeholder="Confirm new password"
                disabled={isDemoAccount}
                className={cn(
                  "h-9 pr-10",
                  form.confirmPassword &&
                    form.confirmPassword !== form.newPassword &&
                    "border-destructive focus-visible:ring-destructive"
                )}
              />
              <button
                type="button"
                onClick={() => toggle("confirm")}
                aria-label={show.confirm ? "Hide confirm password" : "Show confirm password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              >
                {show.confirm ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
              </button>
            </div>
            {form.confirmPassword && form.confirmPassword !== form.newPassword && (
              <p className="text-xs text-destructive">Passwords do not match</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={saving || isDemoAccount}
            className="mt-1 h-10 w-full gap-2 rounded-lg font-semibold"
          >
            <LockIcon className="size-4" />
            {saving ? "Updating…" : "Update Password"}
          </Button>
        </form>

        <div className="mt-4 rounded-xl bg-primary/5 p-3.5">
          <div className="flex items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-background text-primary">
              <ShieldIcon className="size-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-primary">Password Requirements</p>
              <p className="text-[11px] text-muted-foreground">A strong password should have:</p>
            </div>
          </div>

          <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
            {PASSWORD_RULES.map((rule) => {
              const met = rule.test(form.newPassword)
              return (
                <li
                  key={rule.label}
                  className={cn(
                    "flex items-start gap-2 text-xs transition-colors",
                    met ? "text-emerald-600" : "text-muted-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full transition-colors",
                      met ? "bg-emerald-100 text-emerald-600" : "bg-muted text-muted-foreground"
                    )}
                  >
                    <CheckIcon className="size-2.5" />
                  </span>
                  {rule.label}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}
