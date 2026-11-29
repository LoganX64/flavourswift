import { Check, XCircle } from "lucide-react";
import type { Order } from "@/api/order.api";
import { cn } from "@/lib/utils";
import {
  CUSTOMER_ORDER_TIMELINE,
  getCustomerOrderStatusLabel,
  getCustomerOrderTimelineIndex,
} from "@/utils/order-status";

export function OrderStatusTimeline({ order }: { order: Order }) {
  if (order.status === "rejected" || order.status === "cancelled") {
    const isRejected = order.status === "rejected";

    return (
      <div
        className={cn(
          "rounded-2xl border p-4",
          isRejected
            ? "border-destructive/20 bg-destructive/5"
            : "border-border bg-muted/50",
        )}
      >
        <div className="flex items-start gap-3">
          <XCircle
            className={cn(
              "mt-0.5 size-5 shrink-0",
              isRejected ? "text-destructive" : "text-muted-foreground",
            )}
          />
          <div>
            <p
              className={cn(
                "font-bold",
                isRejected ? "text-destructive" : "text-foreground",
              )}
            >
              {getCustomerOrderStatusLabel(order.status)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {isRejected
                ? order.rejectionReason ||
                  "The restaurant could not fulfil this order."
                : "This unpaid order was cancelled before payment."}
            </p>
            {isRejected && order.rejectionNote ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {order.rejectionNote}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const currentIndex = getCustomerOrderTimelineIndex(order.status);

  return (
    <ol
      className="flex w-full min-w-0 items-start overflow-x-auto pb-2"
      aria-label="Order status timeline"
    >
      {CUSTOMER_ORDER_TIMELINE.map((step, index) => {
        const isCompleted = index <= currentIndex;
        const isCurrent = index === currentIndex;
        const isFirst = index === 0;
        const isLast = index === CUSTOMER_ORDER_TIMELINE.length - 1;

        return (
          <li
            key={step.status}
            className="flex min-w-20.5 flex-1 flex-col items-center gap-1.5 text-center"
          >
            <div className="flex w-full items-center">
              <span
                className={cn(
                  "h-0.5 flex-1",
                  isFirst
                    ? "bg-transparent"
                    : isCompleted
                      ? "bg-primary"
                      : "bg-border",
                )}
              />
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold",
                  isCompleted
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground",
                  isCurrent && "ring-4 ring-primary/15",
                )}
              >
                {isCompleted ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span
                className={cn(
                  "h-0.5 flex-1",
                  isLast
                    ? "bg-transparent"
                    : index < currentIndex
                      ? "bg-primary"
                      : "bg-border",
                )}
              />
            </div>
            <span
              className={cn(
                "text-[10px] font-semibold leading-tight",
                isCompleted ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
