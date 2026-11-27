import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { CreditCardIcon, PlusIcon, ShieldCheckIcon, StarIcon, Trash2Icon } from "lucide-react"
import { paymentMethodApi, type PaymentMethod } from "@/api/paymentMethod.api"
import { toast } from "sonner"
import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog"
import { getApiErrorMessage } from "@/utils/api-error"
import { cn } from "@/lib/utils"

const PROVIDERS = ["Visa", "Mastercard", "UPI", "NetBanking", "Amex"] as const

const initialForm = { provider: "Visa", last4: "", token: "", isDefault: false }

export function PaymentMethods() {
  const [methods, setMethods] = useState<PaymentMethod[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(initialForm)

  useEffect(() => {
    paymentMethodApi.getAll()
      .then(setMethods)
      .catch((err) => toast.error(getApiErrorMessage(err, "Failed to load payment methods")))
      .finally(() => setLoading(false))
  }, [])

  const handleAdd = async () => {
    if (!form.token.trim()) { toast.error("Reference/token is required"); return }
    if (form.last4 && !/^\d{4}$/.test(form.last4)) { toast.error("Last 4 must be exactly 4 digits"); return }
    try {
      setSaving(true)
      const created = await paymentMethodApi.create({
        provider: form.provider,
        last4: form.last4 || undefined,
        token: form.token.trim(),
        isDefault: form.isDefault,
      })
      setMethods((prev) => {
        const updated = form.isDefault ? prev.map((m) => ({ ...m, isDefault: false })) : prev
        return [created, ...updated]
      })
      toast.success(`${form.provider} payment method added`)
      setDialogOpen(false)
      setForm(initialForm)
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to add payment method"))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string, provider: string) => {
    try {
      await paymentMethodApi.remove(id)
      setMethods((prev) => prev.filter((m) => m._id !== id))
      toast.success(`${provider} removed`)
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to remove"))
    }
  }

  const handleSetDefault = async (id: string) => {
    try {
      await paymentMethodApi.update(id, { isDefault: true })
      setMethods((prev) => prev.map((m) => ({ ...m, isDefault: m._id === id })))
      toast.success("Default updated")
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update"))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">Payment Methods</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Securely manage your cards and payment options
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="h-10 shrink-0 gap-2 rounded-lg font-semibold">
              <PlusIcon className="size-4" /> Add New Card
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] gap-4 overflow-y-auto p-5 sm:max-w-md">
            <DialogHeader className="gap-1.5">
              <DialogTitle>Add a payment method</DialogTitle>
              <DialogDescription>
                Save a card or UPI reference for faster checkout.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Provider</span>
                <div
                  role="radiogroup"
                  aria-label="Payment provider"
                  className="grid grid-cols-3 gap-2"
                >
                  {PROVIDERS.map((provider) => {
                    const active = form.provider === provider
                    return (
                      <label
                        key={provider}
                        className={cn(
                          "flex cursor-pointer items-center justify-center rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors",
                          active
                            ? "border-primary bg-primary/5 text-primary"
                            : "border-input text-muted-foreground hover:bg-muted/50"
                        )}
                      >
                        <input
                          type="radio"
                          name="pm-provider"
                          value={provider}
                          checked={active}
                          onChange={() => setForm((f) => ({ ...f, provider }))}
                          className="sr-only"
                        />
                        {provider}
                      </label>
                    )
                  })}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pm-last4">Last 4 Digits (optional)</Label>
                <Input
                  id="pm-last4"
                  value={form.last4}
                  maxLength={4}
                  placeholder="4242"
                  className="h-9"
                  onChange={(e) => setForm((f) => ({ ...f, last4: e.target.value.slice(0, 4) }))}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pm-token">Reference / Token *</Label>
                <Input
                  id="pm-token"
                  value={form.token}
                  placeholder="tok_visa_xxx"
                  className="h-9"
                  onChange={(e) => setForm((f) => ({ ...f, token: e.target.value }))}
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
                  className="size-4 rounded border-border accent-primary focus:ring-primary"
                />
                Set as default payment method
              </label>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={saving}
                className="h-9 rounded-lg"
              >
                Cancel
              </Button>
              <Button
                onClick={handleAdd}
                disabled={saving}
                className="h-9 rounded-lg font-semibold"
              >
                {saving ? "Adding…" : "Add Method"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : methods.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-card py-16 text-center shadow-sm">
          <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CreditCardIcon className="size-8" />
          </span>
          <div>
            <p className="font-bold text-foreground">No payment methods saved</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add a card or UPI reference to get started.
            </p>
          </div>
          <Button
            onClick={() => {
              setForm(initialForm)
              setDialogOpen(true)
            }}
            className="h-10 gap-2 rounded-lg font-semibold"
          >
            <PlusIcon className="size-4" /> Add your first card
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {methods.map((method) => (
            <div key={method._id} className="rounded-2xl bg-card p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <CreditCardIcon className="size-4.5" />
                  </span>
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <h3 className="text-sm font-bold tracking-tight">{method.provider}</h3>
                    {method.isDefault && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                        Default
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center">
                  {!method.isDefault && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:bg-primary/10 hover:text-primary"
                      onClick={() => handleSetDefault(method._id)}
                      aria-label={`Set ${method.provider} as default`}
                      title="Set as default"
                    >
                      <StarIcon className="size-3.5" />
                    </Button>
                  )}
                  <ConfirmDeleteDialog
                    onConfirm={() => handleDelete(method._id, method.provider)}
                    title={`Remove ${method.provider}?`}
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Remove ${method.provider}`}
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </ConfirmDeleteDialog>
                </div>
              </div>

              <div className="mt-3">
                {method.last4 && (
                  <p className="font-mono text-base font-semibold tracking-widest">
                    **** **** **** {method.last4}
                  </p>
                )}
                <p className="mt-0.5 break-all font-mono text-xs text-muted-foreground">
                  {method.token}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3 rounded-2xl bg-primary/5 p-4 shadow-sm">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-primary">
          <ShieldCheckIcon className="size-5" />
        </span>
        <div>
          <p className="text-sm font-semibold text-primary">Secure Payments</p>
          <p className="text-xs text-muted-foreground">
            Only safe references are stored. Full card details are never saved.
          </p>
        </div>
      </div>
    </div>
  )
}
