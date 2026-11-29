import { useState, useRef, useContext } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  CalendarDaysIcon,
  CameraIcon,
  CrownIcon,
  Edit2Icon,
  MailIcon,
  PhoneIcon,
  SaveIcon,
  UserIcon,
  XIcon,
} from "lucide-react"
import { AuthContext } from "@/context/auth-context"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

const ROLE_LABELS: Record<string, string> = {
  customer: "Customer",
  restaurantOwner: "Partner",
  admin: "Admin",
}

/** Keep the client in sync with the server's content-based upload allowlist. */
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]

export function PersonalInfo() {
  const auth = useContext(AuthContext)!
  const { user, updateProfile, uploadProfileImage } = auth

  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [form, setForm] = useState({ name: user?.name ?? "", phone: user?.phone ?? "" })
  const fileInputRef = useRef<HTMLInputElement>(null)

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "U"

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : "—"

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Name cannot be empty")
      return
    }
    try {
      setSaving(true)
      await updateProfile({ name: form.name.trim(), phone: form.phone.trim() || undefined })
      toast.success("Profile updated successfully")
      setEditing(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile")
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setForm({ name: user?.name ?? "", phone: user?.phone ?? "" })
    setEditing(false)
  }

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Please select a JPEG, PNG, WebP or GIF image")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5 MB")
      return
    }
    try {
      setUploading(true)
      await uploadProfileImage(file)
      toast.success("Profile image updated!")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload image")
    } finally {
      setUploading(false)
      e.target.value = ""
    }
  }

  if (!user) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    )
  }

  return (
    <Card className="h-full rounded-2xl shadow-sm">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserIcon className="size-5" />
          </span>
          <div>
            <CardTitle className="text-lg font-bold tracking-tight">
              Personal Information
            </CardTitle>
            <CardDescription className="text-xs">
              Manage your profile details
            </CardDescription>
          </div>
        </div>
        {!editing ? (
          <Button
            variant="ghost"
            size="icon"
            className="size-7 shrink-0 text-muted-foreground hover:bg-primary/10 hover:text-primary"
            onClick={() => setEditing(true)}
            aria-label="Edit profile"
            title="Edit profile"
          >
            <Edit2Icon className="size-3.5" />
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-7 gap-1 rounded-lg px-2.5 text-xs font-semibold"
              onClick={handleCancel}
              disabled={saving}
            >
              <XIcon className="size-3.5" /> Cancel
            </Button>
            <Button
              size="sm"
              className="h-7 gap-1 rounded-lg px-2.5 text-xs font-semibold"
              onClick={handleSave}
              disabled={saving}
            >
              <SaveIcon className="size-3.5" />
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        )}
      </CardHeader>

      <CardContent>
        <div className="flex flex-col items-center gap-5 pt-1 sm:flex-row sm:items-start sm:gap-6">
          {/* Avatar + upload */}
          <div className="relative shrink-0">
            <Avatar className="size-24 bg-primary/10 ring-1 ring-primary/10 sm:size-28">
              {uploading ? (
                <AvatarFallback className="bg-primary/10">
                  <div className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                </AvatarFallback>
              ) : (
                <>
                  <AvatarImage src={user.profileImage} alt={user.name} />
                  <AvatarFallback className="bg-primary/10 text-2xl font-bold text-primary sm:text-3xl">
                    {initials}
                  </AvatarFallback>
                </>
              )}
            </Avatar>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="absolute -bottom-0.5 -right-0.5 flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50"
              title="Change profile photo"
            >
              <CameraIcon className="size-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={handleImageChange}
            />
          </div>

          {/* View / edit share one grid cell so the card height stays fixed */}
          <div className="grid w-full flex-1">
            <div
              className={cn(
                "col-start-1 row-start-1 flex flex-col gap-4",
                !editing && "invisible"
              )}
              aria-hidden={!editing}
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="profile-name" className="flex items-center gap-1.5 text-sm font-medium">
                  <UserIcon className="size-3.5" /> Full Name
                </Label>
                <Input
                  id="profile-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Your full name"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="profile-phone" className="flex items-center gap-1.5 text-sm font-medium">
                  <PhoneIcon className="size-3.5" /> Phone Number
                </Label>
                <Input
                  id="profile-phone"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+1 (555) 000-0000"
                />
              </div>
            </div>

            <div
              className={cn(
                "col-start-1 row-start-1 flex flex-col items-center gap-2 text-center sm:items-start sm:text-left",
                editing && "invisible"
              )}
              aria-hidden={editing}
            >
              <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
                {user.name}
              </h3>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <MailIcon className="size-4 shrink-0" />
                <span className="truncate">{user.email}</span>
              </p>
              {user.phone ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <PhoneIcon className="size-4 shrink-0" />
                  {user.phone}
                </p>
              ) : null}
              <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                  <CrownIcon className="size-3.5" />
                  {ROLE_LABELS[user.role] ?? user.role}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                  <CalendarDaysIcon className="size-3.5" />
                  Member since {memberSince}
                </span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
