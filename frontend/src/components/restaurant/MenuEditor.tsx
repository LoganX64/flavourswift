import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Loader2,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  UtensilsCrossedIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { ConfirmDeleteDialog } from '@/components/ConfirmDeleteDialog';
import { MenuFormDialog } from '@/components/restaurant/MenuFormDialog';
import { useMenuEditor } from '@/hooks/useMenuEditor';
import type { Category } from '@/api/category.api';
import type { MenuItem, MenuItemPayload } from '@/api/menu.api';
import { getApiErrorMessage } from '@/utils/api-error';
import { formatCurrency } from '@/utils/order-status';
import { toast } from 'sonner';

export function MenuEditor() {
  const {
    categories,
    items,
    isLoading,
    pendingItemId,
    createItem,
    updateItem,
    deleteItem,
    toggleAvailability,
    addCategory,
    removeCategory,
  } = useMenuEditor();

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isSavingItem, setIsSavingItem] = useState(false);

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDescription, setNewCategoryDescription] = useState('');
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  const createParam = searchParams.get('create');
  const isQuickCreate = createParam === '1';
  const isFormDialogOpen = formDialogOpen || isQuickCreate;

  const activeCategory =
    categories.find((category) => category._id === activeCategoryId) ||
    categories[0] ||
    null;

  const displayItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const scopedItems =
      categories.length === 0
        ? items
        : activeCategory
          ? items.filter((item) => item.category === activeCategory.name)
          : [];

    if (!query) return scopedItems;

    return scopedItems.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        (item.description || '').toLowerCase().includes(query)
    );
  }, [items, categories, activeCategory, searchQuery]);

  const handleSaveItem = async (payload: MenuItemPayload) => {
    setIsSavingItem(true);

    try {
      if (editingItem) {
        await updateItem(editingItem._id, payload);
      } else {
        await createItem(payload);
      }
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to save menu item'));
      return false;
    } finally {
      setIsSavingItem(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    try {
      await deleteItem(id);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to delete menu item'));
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.error('Category name is required');
      return;
    }

    setIsSavingCategory(true);

    try {
      const created = await addCategory({
        name: newCategoryName.trim(),
        description: newCategoryDescription.trim() || undefined,
      });
      setActiveCategoryId(created._id);
      setNewCategoryName('');
      setNewCategoryDescription('');
      setCategoryDialogOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to create category'));
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    try {
      await removeCategory(category._id);

      if (activeCategoryId === category._id) {
        const remaining = categories.filter(
          (entry) => entry._id !== category._id
        );
        setActiveCategoryId(remaining[0]?._id ?? null);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to delete category'));
    }
  };

  const openCreateDialog = () => {
    setEditingItem(null);
    setFormDialogOpen(true);
  };

  const openEditDialog = (item: MenuItem) => {
    setEditingItem(item);
    setFormDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="w-full shrink-0 space-y-2 lg:w-48">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
        <div className="flex flex-1 flex-col gap-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-10 w-32" />
          </div>
          <Skeleton className="h-10 w-full max-w-md" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[600px] flex-col gap-8 animate-in fade-in duration-300 lg:flex-row">
      {/* Categories */}
      <aside className="flex w-full shrink-0 flex-col gap-4 lg:w-48">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-baseline gap-2">
            <h2 className="text-lg font-bold tracking-tight">Categories</h2>
            <span
              className="font-mono text-xs text-muted-foreground"
              title="Active categories out of the demo cap"
            >
              {categories.length}/10
            </span>
          </div>
          <Dialog
            open={categoryDialogOpen}
            onOpenChange={setCategoryDialogOpen}
          >
            <DialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 rounded-full text-primary hover:bg-primary/10"
                title="Add category"
              >
                <PlusIcon className="size-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add Category</DialogTitle>
                <DialogDescription>
                  Create a new category to organise your menu.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-2">
                <div className="grid gap-2">
                  <Label htmlFor="category-name">Category Name</Label>
                  <Input
                    id="category-name"
                    value={newCategoryName}
                    onChange={(event) => setNewCategoryName(event.target.value)}
                    placeholder="e.g. Starters"
                    className="bg-muted/40"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="category-description">Description</Label>
                  <Textarea
                    id="category-description"
                    value={newCategoryDescription}
                    onChange={(event) =>
                      setNewCategoryDescription(event.target.value)
                    }
                    placeholder="Brief description of this category"
                    className="min-h-[80px] resize-none bg-muted/40"
                  />
                </div>
              </div>
              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  onClick={() => setCategoryDialogOpen(false)}
                  disabled={isSavingCategory}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddCategory}
                  disabled={isSavingCategory}
                >
                  {isSavingCategory && (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  )}
                  Save Category
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {categories.length === 0 ? (
          <div className="rounded-lg border border-dashed p-4 text-center">
            <p className="text-xs text-muted-foreground">
              No categories yet. Create one to organise your menu.
            </p>
          </div>
        ) : (
          <div className="flex gap-1 overflow-x-auto lg:flex-col">
            {categories.map((category) => {
              const isActive = activeCategory?._id === category._id;
              const hasItems = items.some(
                (item) => item.category === category.name
              );

              return (
                <div
                  key={category._id}
                  className={cn(
                    'group flex items-center justify-between gap-2 rounded-lg px-3 py-2 transition-colors',
                    isActive
                      ? 'bg-primary/10 font-semibold text-primary'
                      : 'font-medium text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setActiveCategoryId(category._id)}
                    className="min-w-0 flex-1 truncate text-left text-sm"
                  >
                    {category.name}
                  </button>

                  {isActive && (
                    <div className="flex shrink-0 items-center gap-1">
                      {hasItems ? (
                        <button
                          type="button"
                          title="Remove items before deleting"
                          onClick={() =>
                            toast.error(
                              'Remove all items from this category first'
                            )
                          }
                          className="opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          <Trash2Icon className="size-3 text-muted-foreground/60" />
                        </button>
                      ) : (
                        <ConfirmDeleteDialog
                          title="Delete Category?"
                          description={`Delete category "${category.name}"? This cannot be undone.`}
                          onConfirm={() => void handleDeleteCategory(category)}
                        >
                          <button
                            type="button"
                            title="Delete category"
                            className="opacity-0 transition-opacity group-hover:opacity-100"
                          >
                            <Trash2Icon className="size-3 text-destructive" />
                          </button>
                        </ConfirmDeleteDialog>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </aside>

      {/* Menu items */}
      <section className="flex flex-1 flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="text-2xl font-bold tracking-tight">
                {activeCategory?.name || 'All Items'}
              </h2>
              <span
                className="font-mono text-xs text-muted-foreground"
                title="Menu items out of the demo cap"
              >
                {items.length}/10
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              {activeCategory?.description || 'Manage your menu items.'}
            </p>
          </div>

          <Button
            onClick={openCreateDialog}
            disabled={categories.length === 0}
            className="w-fit gap-2"
            title={
              categories.length === 0
                ? 'Create a category first'
                : 'Add a menu item'
            }
          >
            <PlusIcon className="size-4" />
            Add New Item
          </Button>
        </div>

        <div className="relative w-full max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={`Search in ${activeCategory?.name || 'menu'}...`}
            className="h-10 bg-muted/40 pl-9"
          />
        </div>

        <div className="flex flex-col gap-3">
          {displayItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed bg-muted/10 py-16 text-center">
              <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
                {categories.length === 0 ? (
                  <UtensilsCrossedIcon className="size-5 text-muted-foreground" />
                ) : (
                  <SearchIcon className="size-5 text-muted-foreground" />
                )}
              </div>
              <div>
                <h3 className="font-semibold">
                  {categories.length === 0
                    ? 'Create a category first'
                    : 'No items found'}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {categories.length === 0
                    ? 'Categories keep your menu organised.'
                    : 'Try another search term or add a new item.'}
                </p>
              </div>
              {categories.length === 0 ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCategoryDialogOpen(true)}
                >
                  Add Category
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={openCreateDialog}>
                  Add Item
                </Button>
              )}
            </div>
          ) : (
            displayItems.map((item) => (
              <div
                key={item._id}
                className="group flex flex-col overflow-hidden rounded-xl border bg-card sm:flex-row"
              >
                <div className="relative flex aspect-video w-full shrink-0 items-center justify-center overflow-hidden border-b bg-muted/40 sm:aspect-square sm:w-32 sm:border-b-0 sm:border-r">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex size-12 items-center justify-center rounded-lg bg-card text-2xl shadow-sm">
                      🍽️
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-center gap-2 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h3 className="text-base font-semibold tracking-tight">
                          {item.name}
                        </h3>
                        <span className="font-semibold text-muted-foreground">
                          {formatCurrency(item.price)}
                        </span>
                      </div>
                      {item.description && (
                        <p className="mt-1 line-clamp-2 max-w-lg text-sm text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="secondary"
                      className="w-fit text-[10px] font-bold uppercase tracking-wider"
                    >
                      {item.category}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={cn(
                        'w-fit gap-1 text-[10px] font-bold uppercase tracking-wider',
                        item.isVeg
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-red-200 bg-red-50 text-red-700'
                      )}
                    >
                      <span
                        className={cn(
                          'size-1.5 rounded-full',
                          item.isVeg ? 'bg-emerald-500' : 'bg-red-500'
                        )}
                      />
                      {item.isVeg ? 'Veg' : 'Non-Veg'}
                    </Badge>
                    {(item.tags ?? []).map((tag) => (
                      <Badge
                        key={tag}
                        variant="secondary"
                        className="w-fit text-[10px] font-semibold"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 border-t bg-muted/20 p-4 sm:w-[132px] sm:flex-col sm:justify-center sm:border-l sm:border-t-0">
                  <div className="flex flex-col items-center gap-1.5">
                    <span
                      className={cn(
                        'text-[9px] font-bold uppercase tracking-widest',
                        item.isAvailable
                          ? 'text-primary'
                          : 'text-muted-foreground'
                      )}
                    >
                      {item.isAvailable ? 'Available' : 'Sold Out'}
                    </span>
                    <Switch
                      checked={item.isAvailable}
                      disabled={pendingItemId === item._id}
                      onCheckedChange={() => void toggleAvailability(item)}
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-8"
                      onClick={() => openEditDialog(item)}
                      title="Edit item"
                    >
                      <PencilIcon className="size-3.5" />
                    </Button>
                    <ConfirmDeleteDialog
                      title="Delete Menu Item?"
                      description={`Delete "${item.name}"? This cannot be undone.`}
                      onConfirm={() => void handleDeleteItem(item._id)}
                    >
                      <Button
                        variant="outline"
                        size="icon"
                        className="size-8 text-destructive hover:text-destructive"
                        title="Delete item"
                      >
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </ConfirmDeleteDialog>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <MenuFormDialog
        open={isFormDialogOpen}
        onOpenChange={(open) => {
          if (open) {
            setFormDialogOpen(true);
            return;
          }

          setFormDialogOpen(false);
          setEditingItem(null);

          if (isQuickCreate) {
            const nextParams = new URLSearchParams(searchParams);
            nextParams.delete('create');
            setSearchParams(nextParams, { replace: true });
          }
        }}
        categories={categories}
        item={editingItem}
        initialCategoryName={activeCategory?.name}
        isSaving={isSavingItem}
        onSubmit={handleSaveItem}
      />
    </div>
  );
}
