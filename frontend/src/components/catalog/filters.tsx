import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/utils/catalog';

interface FilterSectionProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Tighter spacing for narrow filter panels. */
  compact?: boolean;
}

/** Consistent heading/spacing for every catalog filter group. */
export function FilterSection({
  title,
  action,
  children,
  className,
  compact = false,
}: FilterSectionProps) {
  return (
    <div className={cn(compact ? 'border-t pt-3' : 'border-t pt-4', className)}>
      <div
        className={cn(
          'flex items-center justify-between gap-2',
          compact ? 'mb-2' : 'mb-3'
        )}
      >
        <h3
          className={cn(
            'font-bold uppercase tracking-wider text-foreground',
            compact ? 'text-[11px]' : 'text-sm'
          )}
        >
          {title}
        </h3>
        {action}
      </div>
      {children}
    </div>
  );
}

interface FilterCheckboxProps {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** Checkbox + label pair with a unique id per rendered instance. */
export function FilterCheckbox({
  label,
  checked,
  onCheckedChange,
  disabled = false,
}: FilterCheckboxProps) {
  const id = useId();

  return (
    <div className="flex items-center gap-2.5">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        disabled={disabled}
      />
      <label
        htmlFor={id}
        className={cn(
          'cursor-pointer select-none text-xs font-bold leading-none text-muted-foreground/90',
          disabled && 'cursor-not-allowed opacity-60'
        )}
      >
        {label}
      </label>
    </div>
  );
}

interface FilterChipProps {
  label: string;
  onRemove: () => void;
  disabled?: boolean;
}

/** Removable chip summarizing an active URL filter. */
export function FilterChip({ label, onRemove, disabled }: FilterChipProps) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
      {label}
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${label} filter`}
        className="rounded-full text-primary/70 transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}

interface PriceRangeFilterProps {
  initialMin: string;
  initialMax: string;
  bounds: { min: number; max: number };
  disabled?: boolean;
  onApply: (min: number | undefined, max: number | undefined) => void;
}

function parsePrice(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;

  return Math.round(parsed * 100) / 100;
}

/**
 * Draft price inputs with an explicit Apply action. The caller remounts this
 * component with a key derived from the URL so reset/back-forward stay in sync
 * without effect-driven state writes.
 */
export function PriceRangeFilter({
  initialMin,
  initialMax,
  bounds,
  disabled = false,
  onApply,
}: PriceRangeFilterProps) {
  const [minValue, setMinValue] = useState(initialMin);
  const [maxValue, setMaxValue] = useState(initialMax);
  const [error, setError] = useState<string | null>(null);

  const handleApply = () => {
    const min = parsePrice(minValue);
    const max = parsePrice(maxValue);

    if (minValue.trim() && min === undefined) {
      setError('Enter a valid minimum price.');
      return;
    }
    if (maxValue.trim() && max === undefined) {
      setError('Enter a valid maximum price.');
      return;
    }
    if (min !== undefined && max !== undefined && min > max) {
      setError('Minimum price cannot exceed maximum price.');
      return;
    }

    setError(null);
    onApply(min, max);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid grid-cols-2 gap-2">
        <Input
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          placeholder={bounds.max > 0 ? String(bounds.min) : 'Min'}
          value={minValue}
          onChange={(event) => setMinValue(event.target.value)}
          disabled={disabled}
          aria-label="Minimum price"
          className="h-9 bg-background text-xs"
        />
        <Input
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          placeholder={bounds.max > 0 ? String(bounds.max) : 'Max'}
          value={maxValue}
          onChange={(event) => setMaxValue(event.target.value)}
          disabled={disabled}
          aria-label="Maximum price"
          className="h-9 bg-background text-xs"
        />
      </div>

      {bounds.max > 0 ? (
        <p className="text-[10px] font-semibold text-muted-foreground">
          Menu prices: {formatCurrency(bounds.min)} – {formatCurrency(bounds.max)}
        </p>
      ) : null}

      {error ? (
        <p className="text-[10px] font-semibold text-destructive">{error}</p>
      ) : null}

      <Button
        type="button"
        variant="outline"
        onClick={handleApply}
        disabled={disabled}
        className="h-8 w-full text-[11px] font-bold"
      >
        Apply price range
      </Button>
    </div>
  );
}
