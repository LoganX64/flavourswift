import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  BellIcon,
  CheckCheckIcon,
  CheckCircle2Icon,
  ClockIcon,
  InfoIcon,
  Loader2Icon,
  TagIcon,
  Trash2Icon,
} from "lucide-react"
import { notificationApi, type Notification } from "@/api/notification.api"
import { toast } from "sonner"
import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog"
import { getApiErrorMessage } from "@/utils/api-error"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 20;

const TYPE_TILE: Record<Notification["type"], string> = {
  success: "bg-emerald-50 text-emerald-600",
  warning: "bg-amber-50 text-amber-600",
  promotion: "bg-primary/10 text-primary",
  info: "bg-blue-50 text-blue-600",
}

function getIcon(type: Notification["type"]) {
  switch (type) {
    case "success":   return <CheckCircle2Icon className="size-4.5" />
    case "warning":   return <ClockIcon className="size-4.5" />
    case "promotion": return <TagIcon className="size-4.5" />
    default:          return <InfoIcon className="size-4.5" />
  }
}

export function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [markingAll, setMarkingAll] = useState(false)

  useEffect(() => {
    notificationApi.getAll({ page: 1, limit: PAGE_SIZE })
      .then((result) => {
        setNotifications(result.notifications)
        setTotal(result.total)
        setPage(1)
      })
      .catch((err) => toast.error(getApiErrorMessage(err, "Failed to load notifications")))
      .finally(() => setLoading(false))
  }, [])

  const handleLoadMore = async () => {
    const nextPage = page + 1
    setLoadingMore(true)

    try {
      const result = await notificationApi.getAll({ page: nextPage, limit: PAGE_SIZE })
      setNotifications((prev) => {
        const seen = new Set(prev.map((n) => n._id))
        return [...prev, ...result.notifications.filter((n) => !seen.has(n._id))]
      })
      setTotal(result.total)
      setPage(nextPage)
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load more notifications"))
    } finally {
      setLoadingMore(false)
    }
  }

  const handleMarkRead = async (id: string) => {
    try {
      await notificationApi.markAsRead(id)
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      )
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to mark as read"))
    }
  }

  const handleMarkAllRead = async () => {
    try {
      setMarkingAll(true)
      await notificationApi.markAllAsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
      toast.success("All notifications marked as read")
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to mark all as read"))
    } finally {
      setMarkingAll(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await notificationApi.remove(id)
      setNotifications((prev) => prev.filter((n) => n._id !== id))
      setTotal((prev) => Math.max(0, prev - 1))
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to delete notification"))
    }
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", {
      month: "short", day: "numeric", year: "numeric",
    })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">Notifications</h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            Stay updated with your orders and offers
            {unreadCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/10 px-1.5 text-[10px] font-bold text-primary">
                {unreadCount} new
              </span>
            )}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            onClick={handleMarkAllRead}
            disabled={markingAll}
            className="h-10 shrink-0 gap-2 rounded-lg font-semibold"
          >
            <CheckCheckIcon className="size-4" />
            {markingAll ? "Marking…" : "Mark all as read"}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-card py-16 text-center shadow-sm">
          <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BellIcon className="size-8" />
          </span>
          <div>
            <p className="font-bold text-foreground">No notifications yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              You're all caught up — order updates and offers will show up here.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => !n.isRead && handleMarkRead(n._id)}
              className={cn(
                "flex flex-col rounded-2xl bg-card p-4 shadow-sm transition-colors",
                !n.isRead && "cursor-pointer hover:bg-muted/40"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full",
                      TYPE_TILE[n.type] ?? TYPE_TILE.info
                    )}
                  >
                    {getIcon(n.type)}
                  </span>
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <h3
                      className={cn(
                        "text-sm font-bold tracking-tight",
                        n.isRead && "font-semibold text-muted-foreground"
                      )}
                    >
                      {n.title}
                    </h3>
                    {!n.isRead && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                        New
                      </span>
                    )}
                  </div>
                </div>
                <div
                  className="flex shrink-0 items-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  {!n.isRead && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:bg-primary/10 hover:text-primary"
                      onClick={() => handleMarkRead(n._id)}
                      aria-label={`Mark ${n.title} as read`}
                      title="Mark as read"
                    >
                      <CheckCheckIcon className="size-3.5" />
                    </Button>
                  )}
                  <ConfirmDeleteDialog
                    onConfirm={() => handleDelete(n._id)}
                    title="Delete Notification?"
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Delete ${n.title}`}
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </ConfirmDeleteDialog>
                </div>
              </div>

              <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{n.message}</p>
              <p className="mt-2 text-xs text-muted-foreground">{formatDate(n.createdAt)}</p>
            </div>
          ))}
        </div>
      )}

      {!loading && notifications.length < total && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="h-10 gap-2 rounded-lg font-semibold"
          >
            {loadingMore && <Loader2Icon className="size-4 animate-spin" />}
            {loadingMore ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </div>
  )
}
