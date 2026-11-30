import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Category } from '../models/Category.js';
import { Restaurant } from '../models/Restaurant.js';
import { DEMO_LIMITS, categoryLimitMessage } from '../utils/demo-limits.js';

dotenv.config({ quiet: true });

/**
 * Adds the Home page shortcut categories to the demo restaurants.
 * Categories are restaurant-scoped, so they are distributed across the three
 * approved demo restaurants while staying inside the active-category cap.
 * The script is idempotent: existing names are left untouched, soft-deleted
 * ones are reactivated.
 */
const CATEGORY_ADDITIONS: Record<
  string,
  Array<{ name: string; description: string }>
> = {
  'Spice Route': [
    { name: 'North Indian', description: 'Rich gravies, tandoori breads and thalis' },
    { name: 'Dosa', description: 'Crispy South Indian crepes with chutneys' },
    { name: 'Paratha', description: 'Stuffed flatbreads with yogurt and pickle' },
    { name: 'Rolls', description: 'Wrapped street-food rolls and kathi classics' },
    { name: 'Chinese', description: 'Indo-Chinese favourites and wok classics' },
    { name: 'Sweets', description: 'Traditional mithai and Indian desserts' },
  ],
  'Bella Napoli': [
    { name: 'Salads', description: 'Fresh greens and light bowls' },
    { name: 'Ice Cream', description: 'Sundaes, scoops and frozen treats' },
    { name: 'Pastry', description: 'Cakes, pastries and baked desserts' },
    { name: 'Healthy', description: 'Wholesome bowls and better-for-you plates' },
  ],
  'Burger Barn': [
    { name: 'Drinks', description: 'Refreshing beverages and coolers' },
  ],
};

const run = async () => {
  await mongoose.connect(process.env.MongoDB_URL as string);

  let created = 0;
  let reactivated = 0;
  let skipped = 0;

  for (const [restaurantName, additions] of Object.entries(CATEGORY_ADDITIONS)) {
    const restaurant = await Restaurant.findOne({ name: restaurantName }).lean();

    if (!restaurant) {
      console.warn(`Skipping ${restaurantName}: restaurant not found`);
      skipped += additions.length;
      continue;
    }

    let activeCount = await Category.countDocuments({
      restaurantId: restaurant._id,
      isActive: true,
    });

    for (const { name, description } of additions) {
      const existing = await Category.findOne({
        restaurantId: restaurant._id,
        name,
      });

      if (existing?.isActive) {
        console.log(`Exists     ${restaurantName} / ${name}`);
        skipped += 1;
        continue;
      }

      if (activeCount >= DEMO_LIMITS.categoriesPerRestaurant) {
        console.warn(`Cap hit    ${restaurantName} / ${name}: ${categoryLimitMessage()}`);
        skipped += 1;
        continue;
      }

      if (existing) {
        existing.isActive = true;
        existing.description = description;
        await existing.save();
        console.log(`Reactivated ${restaurantName} / ${name}`);
        reactivated += 1;
      } else {
        await Category.create({
          restaurantId: restaurant._id,
          name,
          description,
          isActive: true,
        });
        console.log(`Created    ${restaurantName} / ${name}`);
        created += 1;
      }

      activeCount += 1;
    }
  }

  console.log(
    `\nDone: ${created} created, ${reactivated} reactivated, ${skipped} skipped.`
  );
  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
