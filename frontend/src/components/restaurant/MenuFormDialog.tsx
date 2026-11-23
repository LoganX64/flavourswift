import { useEffect, useMemo, useState } from 'react';
import { ImagePlusIcon, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import type { Category } from '@/api/category.api';
import type { MenuItem } from '@/api/menu.api';

interface MenuFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  item?: MenuItem | null;
  initialCategoryName?: string;
  isSaving: boolean;
  onSubmit: (formData: FormData) => Promise<boolean>;
}

interface MenuFormContentProps {
  categories: Category[];
  item?: MenuItem | null;
  initialCategoryName?: string;
  isSaving: boolean;
  onSubmit: (formData: FormData) => Promise<boolean>;
  onClose: () => void;
}

interface FormState {
  name: string;
  price: string;
  description: string;
  categoryName: string;
  isVeg: boolean;
  tags: string;
}

const emptyForm: FormState = {
  name: '',
  price: '',
  description: '',
  categoryName: '',
  isVeg: false,
  tags: '',
};

function buildInitialForm(
  item: MenuItem | null | undefined,
  initialCategoryName: string | undefined,
  categories: Category[]
): FormState {
  if (item) {
    return {
      name: item.name,
      price: item.price.toString(),
      description: item.description || '',
      categoryName: item.category,
      isVeg: item.isVeg === true,
      tags: (item.tags ?? []).join(', '),
    };
  }

  return {
    ...emptyForm,
    categoryName: initialCategoryName || categories[0]?.name || '',
  };
}

function MenuFormContent({
  categories,
  item,
  initialCategoryName,
  isSaving,
  onSubmit,
  onClose,
}: MenuFormContentProps) {
  const [form, setForm] = useState<FormState>(() =>
    buildInitialForm(item, initialCategoryName, categories)
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [error, setError] = useState('');

  const previewUrl = useMemo(() => {
    if (imageFile) return URL.createObjectURL(imageFile);
    return item?.image || '';
  }, [imageFile, item]);

  useEffect(() => {
    if (!imageFile || !previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [imageFile, previewUrl]);

  const canSubmit =
    form.name.trim().length > 0 &&
    Number(form.price) > 0 &&
    form.categoryName.trim().length > 0;

  const handleSubmit = async () => {
    if (!canSubmit) {
      setError('Name, a valid price and a category are required.');
      return;
    }

    const tags = form.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (tags.length > 5) {
      setError('Add at most 5 tags.');
      return;
    }
    if (tags.some((tag) => tag.length > 24)) {
      setError('Each tag must be 24 characters or fewer.');
      return;
    }

    const formData = new FormData();
    formData.append('name', form.name.trim());
    formData.append('price', form.price);
    formData.append('description', form.description.trim());
    formData.append('category', form.categoryName);
    formData.append('isVeg', form.isVeg ? 'true' : 'false');
    formData.append('tags', JSON.stringify(tags));
    if (imageFile) {
      formData.append('image', imageFile);
    }

    const success = await onSubmit(formData);
    if (success) {
      onClose();
    }
  };

  return (
    <DialogContent className="sm:max-w-[500px]">
      <DialogHeader>
        <DialogTitle>{item ? 'Edit Item' : 'Add New Item'}</DialogTitle>
        <DialogDescription>
          {item
            ? 'Update the details of this dish.'
            : 'Add a new dish to your menu.'}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 py-2">
        <div className="flex justify-center">
          <label
            htmlFor="menu-item-image"
            className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-dashed border-border transition-colors hover:border-primary/40 hover:bg-muted/50"
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Menu item preview"
                className="size-full object-cover"
              />
            ) : (
              <>
                <ImagePlusIcon className="size-6 text-muted-foreground/60" />
                <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/60">
                  Photo
                </span>
              </>
            )}
          </label>
          <input
            id="menu-item-image"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) =>
              setImageFile(event.target.files?.[0] || null)
            }
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="item-name">Item Name</Label>
            <Input
              id="item-name"
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="e.g. Crispy Wings"
              className="bg-muted/40"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="item-price">Price ($)</Label>
            <Input
              id="item-price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  price: event.target.value,
                }))
              }
              placeholder="10.00"
              className="bg-muted/40 font-mono"
            />
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label>Category</Label>
          {categories.length > 0 ? (
            <Select
              value={form.categoryName}
              onValueChange={(value) =>
                setForm((current) => ({ ...current, categoryName: value }))
              }
            >
              <SelectTrigger className="bg-muted/40">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category._id} value={category.name}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <p className="text-sm text-muted-foreground">
              Create a category before adding menu items.
            </p>
          )}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="item-description">Description</Label>
          <Textarea
            id="item-description"
            value={form.description}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                description: event.target.value,
              }))
            }
            placeholder="What makes this dish special?"
            className="min-h-[90px] resize-none bg-muted/40"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/40 px-3 py-2">
            <div>
              <Label htmlFor="item-veg">Vegetarian</Label>
              <p className="text-xs text-muted-foreground">
                Show a veg badge on this dish.
              </p>
            </div>
            <Switch
              id="item-veg"
              checked={form.isVeg}
              onCheckedChange={(checked) =>
                setForm((current) => ({ ...current, isVeg: checked }))
              }
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="item-tags">Tags</Label>
            <Input
              id="item-tags"
              value={form.tags}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  tags: event.target.value,
                }))
              }
              placeholder="Popular, Spicy"
              className="bg-muted/40"
            />
            <p className="text-xs text-muted-foreground">
              Separate tags with commas. Maximum 5.
            </p>
          </div>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <DialogFooter className="gap-2">
        <Button
          variant="outline"
          onClick={onClose}
          disabled={isSaving}
        >
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={isSaving || !canSubmit}>
          {isSaving && <Loader2 className="mr-2 size-4 animate-spin" />}
          {item ? 'Update Item' : 'Save Item'}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

export function MenuFormDialog({
  open,
  onOpenChange,
  categories,
  item,
  initialCategoryName,
  isSaving,
  onSubmit,
}: MenuFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <MenuFormContent
          key={item?._id ?? 'new'}
          categories={categories}
          item={item}
          initialCategoryName={initialCategoryName}
          isSaving={isSaving}
          onSubmit={onSubmit}
          onClose={() => onOpenChange(false)}
        />
      ) : null}
    </Dialog>
  );
}
