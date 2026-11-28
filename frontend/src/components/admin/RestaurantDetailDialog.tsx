import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { RestaurantStatusBadge } from "@/components/admin/AdminStatusBadge";
import type { AdminRestaurant } from "@/api/admin.api";
import { formatOrderDate } from "@/utils/order-status";

interface RestaurantDetailDialogProps {
  restaurant: AdminRestaurant | null;
  onClose: () => void;
}

export function RestaurantDetailDialog({
  restaurant,
  onClose,
}: RestaurantDetailDialogProps) {
  return (
    <Dialog
      open={Boolean(restaurant)}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {restaurant ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">
                {restaurant.name}
                <RestaurantStatusBadge restaurant={restaurant} />
              </DialogTitle>
              <DialogDescription>
                Restaurant profile and owner contact details.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Owner
                </p>
                <p className="mt-2 text-sm font-semibold">
                  {restaurant.ownerId?.name ?? "Unknown owner"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {restaurant.ownerId?.email ?? "No email available"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {restaurant.ownerId?.phone ?? "No phone available"}
                </p>
              </div>

              <div className="rounded-lg border p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Address
                </p>
                <p className="mt-2 text-sm font-medium">
                  {restaurant.addressLine}
                </p>
                <p className="text-sm text-muted-foreground">
                  {restaurant.city}
                  {restaurant.state ? `, ${restaurant.state}` : ""} ·{" "}
                  {restaurant.pincode}
                </p>
              </div>
            </div>

            <div className="rounded-lg border p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                About
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {restaurant.description || "No description provided."}
              </p>
            </div>

            <Separator />

            <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
              <p>
                <span className="font-semibold text-foreground">Rating:</span>{" "}
                {restaurant.rating.toFixed(1)} / 5
              </p>
              <p>
                <span className="font-semibold text-foreground">Joined:</span>{" "}
                {formatOrderDate(restaurant.createdAt)}
              </p>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
