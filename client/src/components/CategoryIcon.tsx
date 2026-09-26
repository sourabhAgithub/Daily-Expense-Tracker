import {
  Tags,
  Utensils,
  ShoppingBasket,
  Car,
  ShoppingBag,
  House,
  Receipt,
  Film,
  HeartPulse,
  PawPrint,
  BookOpen,
  Dumbbell,
  Coffee,
  Plane,
  Gift,
  BriefcaseBusiness,
} from "lucide-react";
export const categoryIcons = [
  { id: "tags", label: "General", Icon: Tags },
  { id: "utensils", label: "Food", Icon: Utensils },
  { id: "basket", label: "Groceries", Icon: ShoppingBasket },
  { id: "car", label: "Transport", Icon: Car },
  { id: "shopping", label: "Shopping", Icon: ShoppingBag },
  { id: "home", label: "Home", Icon: House },
  { id: "receipt", label: "Bills", Icon: Receipt },
  { id: "film", label: "Entertainment", Icon: Film },
  { id: "health", label: "Health", Icon: HeartPulse },
  { id: "pets", label: "Pets", Icon: PawPrint },
  { id: "book", label: "Education", Icon: BookOpen },
  { id: "fitness", label: "Fitness", Icon: Dumbbell },
  { id: "coffee", label: "Coffee", Icon: Coffee },
  { id: "plane", label: "Travel", Icon: Plane },
  { id: "gift", label: "Gifts", Icon: Gift },
  { id: "work", label: "Work", Icon: BriefcaseBusiness },
];
export const defaultCategoryIcons: Record<string, string> = {
  Food: "utensils",
  Groceries: "basket",
  Travel: "plane",
  Shopping: "shopping",
  Rent: "home",
  Bills: "receipt",
  Entertainment: "film",
  Health: "health",
  Other: "tags",
};
export function CategoryIcon({
  icon,
  size = 24,
}: {
  icon?: string;
  size?: number;
}) {
  const { Icon, label } =
    categoryIcons.find((item) => item.id === icon) || categoryIcons[0];
  return <Icon size={size} aria-label={`${label} icon`} role="img" />;
}
