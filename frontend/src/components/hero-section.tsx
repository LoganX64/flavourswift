import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, MapPin, Search } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent } from './ui/card';
import { Label } from './ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { useDeliveryLocation } from '@/hooks/useDeliveryLocation';
import heroImage from '@/assets/hero.png';

const PINCODE_PATTERN = /^[A-Za-z0-9 -]{3,10}$/;

export const HeroSection = () => {
  const navigate = useNavigate();
  const { location, setLocation, clearLocation } = useDeliveryLocation();

  const [search, setSearch] = useState('');
  const [locationOpen, setLocationOpen] = useState(false);
  const [pincodeDraft, setPincodeDraft] = useState('');
  const [locationError, setLocationError] = useState<string | null>(null);

  const openLocationDialog = () => {
    setPincodeDraft(location?.pincode ?? '');
    setLocationError(null);
    setLocationOpen(true);
  };

  const savePincode = () => {
    const pincode = pincodeDraft.trim();

    if (!pincode) {
      clearLocation();
      setLocationOpen(false);
      return;
    }

    if (!PINCODE_PATTERN.test(pincode)) {
      setLocationError('Enter a valid pincode (3–10 letters or numbers).');
      return;
    }

    setLocation(pincode);
    setLocationOpen(false);
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const query = search.trim();
    if (query) {
      navigate(`/menus?search=${encodeURIComponent(query)}`);
      return;
    }

    document
      .getElementById('restaurants')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="container mx-auto px-4 mt-4 md:mt-4">
      {/* Mobile Version - Hidden on Desktop */}
      <div className="md:hidden flex-col gap-4 pt-2 pb-2">
        <button
          type="button"
          onClick={openLocationDialog}
          className="flex items-center gap-3 px-1 text-left"
        >
          <MapPin className="size-5 text-primary" />
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-muted-foreground tracking-[0.1em] uppercase leading-none mb-1">
              Delivering to
            </span>
            <div className="flex items-center gap-1">
              <span className="text-xl font-bold text-foreground tracking-tight leading-tight">
                {location ? location.label : 'Set delivery location'}
              </span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </div>
          </div>
        </button>

        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search for restaurants, dishes"
            aria-label="Search dishes"
            className="pl-12 pr-28 h-12 bg-muted border-none focus-visible:ring-0 focus-visible:ring-offset-0 text-sm rounded-xl placeholder:text-muted-foreground/60 shadow-none"
          />
          <Button
            type="submit"
            size="sm"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 font-bold"
          >
            Find Food
          </Button>
        </form>
      </div>

      {/* Desktop Version - Hidden on Mobile */}
      <div className="hidden md:flex relative w-full h-[500px] lg:h-[600px] items-center justify-center overflow-hidden rounded-xl shadow-xl">
        {/* Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform duration-700 hover:scale-105"
          style={{ backgroundImage: `url(${heroImage})` }}
        >
          <div className="absolute inset-0 bg-black/40" />
        </div>

        {/* Content Card */}
        <div className="relative z-10 w-full px-4">
          <Card className="max-w-3xl mx-auto border-none shadow-2xl bg-background/95 backdrop-blur-sm">
            <CardContent className="p-6 md:p-10 flex flex-col gap-6">
              <div className="flex-col gap-2 text-center md:text-left">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-foreground capitalize leading-tight">
                  discover your next craving
                </h1>
                <p className="text-muted-foreground text-lg">
                  Fresh ingredients, bold flavors, and unforgettable meals await.
                </p>
              </div>

              <form
                onSubmit={handleSearchSubmit}
                className="flex flex-col md:flex-row gap-3"
              >
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search for dishes..."
                    aria-label="Search dishes"
                    className="pl-10 h-12 border-muted-foreground/20 focus-visible:ring-primary"
                  />
                </div>

                <button
                  type="button"
                  onClick={openLocationDialog}
                  className="relative flex h-12 flex-1 items-center gap-2 rounded-md border border-muted-foreground/20 bg-background px-3 text-left transition-colors hover:bg-muted/50"
                >
                  <MapPin className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate text-sm font-medium text-foreground">
                    {location ? location.label : 'Select your location'}
                  </span>
                  <ChevronDown className="ml-auto size-4 shrink-0 text-muted-foreground" />
                </button>

                <Button
                  type="submit"
                  className="h-12 px-8 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold"
                >
                  Find Food
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={locationOpen} onOpenChange={setLocationOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delivery location</DialogTitle>
            <DialogDescription>
              Enter a delivery pincode to filter restaurant discovery. You can
              browse without setting one.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-2">
            <Label htmlFor="hero-pincode">Pincode</Label>
            <Input
              id="hero-pincode"
              value={pincodeDraft}
              onChange={(event) => {
                setPincodeDraft(event.target.value);
                setLocationError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  savePincode();
                }
              }}
              placeholder="e.g. 110001"
              autoFocus
            />
            {locationError ? (
              <p className="text-xs font-semibold text-destructive">
                {locationError}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                This is used for browsing only. Checkout uses a saved address.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                clearLocation();
                setLocationOpen(false);
              }}
            >
              Clear
            </Button>
            <Button type="button" onClick={savePincode}>
              Save location
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
};
