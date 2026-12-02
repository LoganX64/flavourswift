/**
 * Inline notice shown in place of an editable password form when the signed-in
 * account is a shared demo account. The backend rejects every password-update
 * path for these accounts; this explains why the control is disabled.
 */
export function DemoAccountNotice() {
  return (
    <p className="mt-3 rounded-xl border border-dashed border-primary/30 bg-primary/5 p-3 text-xs text-muted-foreground">
      Password changes are disabled for shared demo accounts.
    </p>
  );
}
