const CATEGORY_IMAGE_PATH = "/categories";

export type Category = {
  id: string;
  name: string;
  image?: string;
};

export const CATEGORIES: Category[] = [
  {
    id: "pizza",
    name: "Pizza",
    image: `${CATEGORY_IMAGE_PATH}/Stretchy Pepperoni Pizza on Wooden Board.webp`,
  },
  {
    id: "burgers",
    name: "Burgers",
    image: `${CATEGORY_IMAGE_PATH}/Classic Cheeseburger Category Icon.webp`,
  },
  {
    id: "pasta",
    name: "Pasta",
    image: `${CATEGORY_IMAGE_PATH}/Classic Tomato Basil Pasta.webp`,
  },
  {
    id: "desserts",
    name: "Desserts",
    image: `${CATEGORY_IMAGE_PATH}/Decadent Chocolate Cake Desserts.webp`,
  },
  {
    id: "drinks",
    name: "Drinks",
    image: `${CATEGORY_IMAGE_PATH}/Refreshing Drinks Trio.webp`,
  },
  {
    id: "healthy",
    name: "Healthy",
    image: `${CATEGORY_IMAGE_PATH}/Healthy Grilled Chicken Nourish Bowl.webp`,
  },
  {
    id: "north-indian",
    name: "North Indian",
    image: `${CATEGORY_IMAGE_PATH}/North Indian Thali Feast.webp`,
  },
  {
    id: "chinese",
    name: "Chinese",
    image: `${CATEGORY_IMAGE_PATH}/Chinese Takeout Feast.webp`,
  },
  {
    id: "dosa",
    name: "Dosa",
    image: `${CATEGORY_IMAGE_PATH}/Golden Dosa with Chutneys.webp`,
  },
  {
    id: "paratha",
    name: "Paratha",
    image: `${CATEGORY_IMAGE_PATH}/Golden Paratha with Yogurt and Pickle.webp`,
  },
  {
    id: "rolls",
    name: "Rolls",
    image: `${CATEGORY_IMAGE_PATH}/Golden Crispy Rolls with Dipping Sauce.webp`,
  },
  {
    id: "biryani",
    name: "Biryani",
    image: `${CATEGORY_IMAGE_PATH}/Copper Bowl Chicken Biryani.webp`,
  },
  {
    id: "sweets",
    name: "Sweets",
    image: `${CATEGORY_IMAGE_PATH}/Indian Mithai Sweets Platter.webp`,
  },
  {
    id: "salads",
    name: "Salads",
    image: `${CATEGORY_IMAGE_PATH}/Fresh Garden Salad.webp`,
  },
  {
    id: "ice-cream",
    name: "Ice Cream",
    image: `${CATEGORY_IMAGE_PATH}/Ice Cream Sundae with Fresh Garnishes.webp`,
  },
  {
    id: "pastry",
    name: "Pastry",
    image: `${CATEGORY_IMAGE_PATH}/Strawberry Kiwi Cream Pastry.webp`,
  },
];
