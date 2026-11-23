import { useState } from 'react';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { DEMO_ACCOUNTS, type DemoAccountRole } from '@/utils/demo-accounts';

const ROLE_LABELS: Record<DemoAccountRole, string> = {
  customer: 'Demo customer account',
  restaurantOwner: 'Demo restaurant owner account',
  admin: 'Demo admin account',
};

interface DemoCredentialsProps {
  role: DemoAccountRole;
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

function CredentialRow({
  label,
  value,
  monospace = true,
}: {
  label: string;
  value: string;
  monospace?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await copyText(value, label);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2">
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          {label}
        </p>
        <p
          className={
            monospace
              ? 'truncate font-mono text-sm text-foreground'
              : 'truncate text-sm text-foreground'
          }
        >
          {value}
        </p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 shrink-0"
        onClick={() => void handleCopy()}
        title={`Copy ${label.toLowerCase()}`}
        aria-label={`Copy ${label.toLowerCase()}`}
      >
        {copied ? (
          <CheckIcon className="size-3.5 text-primary" />
        ) : (
          <CopyIcon className="size-3.5" />
        )}
      </Button>
    </div>
  );
}

export function DemoCredentials({ role }: DemoCredentialsProps) {
  const account = DEMO_ACCOUNTS[role];

  return (
    <Card size="sm" className="w-full border-dashed shadow-none">
      <CardHeader>
        <CardTitle className="text-sm">{ROLE_LABELS[role]}</CardTitle>
        <CardDescription className="text-xs">
          Demo accounts are created by{' '}
          <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">
            npm run seed:demo
          </code>{' '}
          in <code className="font-mono text-[11px]">backend/</code>.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2">
        <CredentialRow label="Email" value={account.email} />
        <CredentialRow label="Password" value={account.password} />
      </CardContent>
    </Card>
  );
}
