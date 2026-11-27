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
import { Textarea } from "@/components/ui/textarea"
import {
  BriefcaseIcon,
  HomeIcon,
  MapPinIcon,
  PencilIcon,
  PlusIcon,
  StarIcon,
  Trash2Icon,
} from "lucide-react"
import { addressApi, type Address } from "@/api/address.api"
import { toast } from "sonner"
import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog"
import { getApiErrorMessage } from "@/utils/api-error"
import { cn } from "@/lib/utils"

const LABEL_OPTIONS = [
  { value: "home", label: "Home", icon: HomeIcon },
  { value: "work", label: "Work", icon: BriefcaseIcon },
  { value: "other", label: "Other", icon: MapPinIcon },
] as const

type AddressLabel = Address["label"]

const initialFormState: Omit<Address, "_id" | "userId" | "isActive" | "createdAt"> = {
  label: "home",
  addressLine: "",
  city: "",
  state: "",
  pincode: "",
  isDefault: false,
}

export function SavedAddresses() {
  const [addresses, setAddresses] = useState<Address[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(initialFormState)

  useEffect(() => {
    addressApi.getAll()
      .then(setAddresses)
      .catch((err) => toast.error(getApiErrorMessage(err, "Failed to load addresses")))
      .finally(() => setLoading(false))
  }, [])

  const handleOpenDialog = (address?: Address) => {
    if (address) {
      setEditingId(address._id)
      setForm({
        label: address.label,
        addressLine: address.addressLine,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
        isDefault: address.isDefault,
      })
    } else {
      setEditingId(null)
      setForm(initialFormState)
    }
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.addressLine.trim() || !form.city.trim() || !form.state.trim() || !form.pincode.trim()) {
      toast.error("Please fill all required fields")
      return
    }

    try {
      setSaving(true)
      if (editingId) {
        const updated = await addressApi.update(editingId, form)
        setAddresses((prev) => {
          const newList = form.isDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev
          return newList.map((a) => (a._id === editingId ? updated : a))
        })
        toast.success("Address updated successfully")
      } else {
        const created = await addressApi.create(form)
        setAddresses((prev) => {
          const newList = form.isDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev
          return [created, ...newList]
        })
        toast.success("Address added successfully")
      }
      setDialogOpen(false)
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save address"))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string, label: string) => {
    try {
      await addressApi.remove(id)
      setAddresses((prev) => prev.filter((a) => a._id !== id))
      toast.success(`${label} address removed`)
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to remove address"))
    }
  }

  const handleSetDefault = async (id: string) => {
    try {
      await addressApi.update(id, { isDefault: true })
      setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a._id === id })))
      toast.success("Default address updated")
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update default address"))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">Saved Addresses</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your delivery locations for faster checkout
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => handleOpenDialog()}
              className="h-10 shrink-0 gap-2 rounded-lg font-semibold"
            >
              <PlusIcon className="size-4" /> Add New Address
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] gap-4 overflow-y-auto p-5 sm:max-w-md">
            <DialogHeader className="gap-1.5">
              <DialogTitle>Set your delivery location</DialogTitle>
              <DialogDescription>
                Make sure your order reaches the right place.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="addr-line">Address Line</Label>
                <Textarea
                  id="addr-line"
                  value={form.addressLine}
                  onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
                  placeholder="House no., street, area, landmark"
                  className="min-h-20 resize-none"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Label</span>
                <div
                  role="radiogroup"
                  aria-label="Address label"
                  className="grid grid-cols-3 gap-2"
                >
                  {LABEL_OPTIONS.map((option) => {
                    const OptionIcon = option.icon
                    const active = form.label === option.value
                    return (
                      <label
                        key={option.value}
                        className={cn(
                          "flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-sm font-medium transition-colors",
                          active
                            ? "border-primary bg-primary/5 text-primary"
                            : "border-input text-muted-foreground hover:bg-muted/50"
                        )}
                      >
                        <input
                          type="radio"
                          name="addr-label"
                          value={option.value}
                          checked={active}
                          onChange={() =>
                            setForm({ ...form, label: option.value as AddressLabel })
                          }
                          className="sr-only"
                        />
                        <OptionIcon className="size-4" />
                        {option.label}
                      </label>
                    )
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="addr-city">City</Label>
                  <Input
                    id="addr-city"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="City"
                    className="h-9"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="addr-state">State</Label>
                  <Input
                    id="addr-state"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    placeholder="State"
                    className="h-9"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="addr-pincode">Pincode</Label>
                <Input
                  id="addr-pincode"
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  placeholder="Postal Code"
                  className="h-9"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                  className="size-4 rounded border-border accent-primary focus:ring-primary"
                />
                Set as default delivery address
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
                onClick={handleSave}
                disabled={saving}
                className="h-9 rounded-lg font-semibold"
              >
                {saving ? "Saving…" : "Save Address"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : addresses.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-card py-16 text-center shadow-sm">
          <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <MapPinIcon className="size-8" />
          </span>
          <div>
            <p className="font-bold text-foreground">No addresses saved</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add an address so we know where to deliver.
            </p>
          </div>
          <Button
            onClick={() => handleOpenDialog()}
            className="h-10 gap-2 rounded-lg font-semibold"
          >
            <PlusIcon className="size-4" /> Add your first address
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {addresses.map((address) => {
            const labelOption =
              LABEL_OPTIONS.find((option) => option.value === address.label) ??
              LABEL_OPTIONS[2]
            const LabelIcon = labelOption.icon

            return (
              <div
                key={address._id}
                className="flex flex-col rounded-2xl bg-card p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <LabelIcon className="size-4.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-bold capitalize tracking-tight">
                          {address.label}
                        </h3>
                        {address.isDefault && (
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                            Default
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center">
                    {!address.isDefault && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:bg-primary/10 hover:text-primary"
                        onClick={() => handleSetDefault(address._id)}
                        aria-label={`Set ${address.label} as default address`}
                        title="Set as default"
                      >
                        <StarIcon className="size-3.5" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:bg-primary/10 hover:text-primary"
                      onClick={() => handleOpenDialog(address)}
                      aria-label={`Edit ${address.label} address`}
                    >
                      <PencilIcon className="size-3.5" />
                    </Button>
                    <ConfirmDeleteDialog
                      onConfirm={() => handleDelete(address._id, address.label)}
                      title={`Delete ${address.label} address?`}
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Delete ${address.label} address`}
                      >
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </ConfirmDeleteDialog>
                  </div>
                </div>

                <div className="mt-3">
                  <p className="text-sm font-medium text-foreground">
                    {address.addressLine}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {address.city}, {address.state} {address.pincode}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
