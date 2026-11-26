import { useState } from 'react';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { DEMO_ACCOUNTS, type DemoAccountRole } from '@/utils/demo-accounts';

const ROLE_LABELS: Record<DemoAccountRole, string> = {
  customer: 'Demo customer account',
  restaurantOwner: 'Demo restaurant owner account',
  admin: 'Demo admin account',
};

interface DemoCredentialsProps {
  role: DemoAccountRole;
  className?: string;
}

async function copyText(value: string, label: string) {
  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error('Clipboard API is unavailable');
    }
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
  } catch {
    toast.error(`Could not copy ${label.toLowerCase()}`);
  }
}

function CredentialRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await copyText(value, label);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="rounded-md bg-muted/40 px-2 py-1">
      <div className="flex items-center justify-between gap-1">
        <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
          {label}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-6 shrink-0"
          onClick={() => void handleCopy()}
          title={`Copy ${label.toLowerCase()}`}
          aria-label={`Copy ${label.toLowerCase()}`}
        >
          {copied ? (
            <CheckIcon className="size-3 text-primary" />
          ) : (
            <CopyIcon className="size-3" />
          )}
        </Button>
      </div>
      <p className="truncate font-mono text-[10px] leading-tight text-foreground">
        {value}
      </p>
    </div>
  );
}

export function DemoCredentials({ role, className }: DemoCredentialsProps) {
  const account = DEMO_ACCOUNTS[role];

  return (
    <Card
      size="sm"
      className={cn('w-full gap-1.5 border-dashed p-2.5 shadow-sm', className)}
    >
      <p className="text-xs font-semibold leading-tight text-foreground">
        {ROLE_LABELS[role]}
      </p>
      <div className="grid gap-1">
        <CredentialRow label="Email" value={account.email} />
        <CredentialRow label="Password" value={account.password} />
      </div>
    </Card>
  );
}
