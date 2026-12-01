import {
  BookOpen,
  Briefcase,
  Car,
  Coffee,
  Dumbbell,
  Film,
  Gift,
  HeartPulse,
  Home,
  Music,
  PawPrint,
  Plane,
  Shapes,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Tag,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const CATEGORY_ICON_MAP: Record<string, { label: string; icon: LucideIcon }> = {
  utensils: { label: "Food", icon: Utensils },
  car: { label: "Transport", icon: Car },
  "shopping-bag": { label: "Shopping", icon: ShoppingBag },
  basket: { label: "Groceries", icon: ShoppingBasket },
  zap: { label: "Utilities", icon: Zap },
  film: { label: "Fun", icon: Film },
  "heart-pulse": { label: "Health", icon: HeartPulse },
  plane: { label: "Travel", icon: Plane },
  "book-open": { label: "Study", icon: BookOpen },
  shapes: { label: "Other", icon: Shapes },
  home: { label: "Home", icon: Home },
  coffee: { label: "Cafe", icon: Coffee },
  smartphone: { label: "Tech", icon: Smartphone },
  gift: { label: "Gift", icon: Gift },
  dumbbell: { label: "Fitness", icon: Dumbbell },
  briefcase: { label: "Work", icon: Briefcase },
  music: { label: "Music", icon: Music },
  "paw-print": { label: "Pets", icon: PawPrint },
  wallet: { label: "Finance", icon: Wallet },
  tag: { label: "Tag", icon: Tag },
};

export const CATEGORY_COLOR_MAP: Record<
  string,
  { label: string; badgeClass: string; barClass: string; chartHex: string }
> = {
  coral: {
    label: "Coral",
    badgeClass:
      "bg-orange-500/12 text-orange-700 dark:bg-orange-400/15 dark:text-orange-300 border-orange-500/20",
    barClass: "bg-orange-500",
    chartHex: "#f97316",
  },
  teal: {
    label: "Teal",
    badgeClass:
      "bg-teal-500/12 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300 border-teal-500/20",
    barClass: "bg-teal-600 dark:bg-teal-400",
    chartHex: "#0d9488",
  },
  blue: {
    label: "Blue",
    badgeClass:
      "bg-blue-500/12 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300 border-blue-500/20",
    barClass: "bg-blue-500",
    chartHex: "#3b82f6",
  },
  leaf: {
    label: "Leaf",
    badgeClass:
      "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300 border-emerald-500/20",
    barClass: "bg-emerald-500",
    chartHex: "#10b981",
  },
  amber: {
    label: "Amber",
    badgeClass:
      "bg-amber-500/12 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300 border-amber-500/20",
    barClass: "bg-amber-500",
    chartHex: "#f59e0b",
  },
  rose: {
    label: "Rose",
    badgeClass:
      "bg-rose-500/12 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300 border-rose-500/20",
    barClass: "bg-rose-500",
    chartHex: "#f43f5e",
  },
  mint: {
    label: "Mint",
    badgeClass:
      "bg-cyan-500/12 text-cyan-700 dark:bg-cyan-400/15 dark:text-cyan-300 border-cyan-500/20",
    barClass: "bg-cyan-500",
    chartHex: "#06b6d4",
  },
  sky: {
    label: "Sky",
    badgeClass: "bg-sky-500/12 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300 border-sky-500/20",
    barClass: "bg-sky-500",
    chartHex: "#0ea5e9",
  },
  indigo: {
    label: "Indigo",
    badgeClass:
      "bg-indigo-500/12 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300 border-indigo-500/20",
    barClass: "bg-indigo-500",
    chartHex: "#6366f1",
  },
  slate: {
    label: "Slate",
    badgeClass:
      "bg-slate-500/12 text-slate-700 dark:bg-slate-400/15 dark:text-slate-300 border-slate-500/20",
    barClass: "bg-slate-500",
    chartHex: "#64748b",
  },
};

export function getCategoryIcon(iconKey: string): LucideIcon {
  return CATEGORY_ICON_MAP[iconKey]?.icon ?? Shapes;
}

export function getCategoryColor(colorKey: string) {
  return CATEGORY_COLOR_MAP[colorKey] ?? CATEGORY_COLOR_MAP["slate"]!;
}

export function CategoryIconBadge({
  iconKey,
  colorKey,
  size = "md",
  className,
}: {
  iconKey: string;
  colorKey: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const Icon = getCategoryIcon(iconKey);
  const color = getCategoryColor(colorKey);
  const boxSizes =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
        ? "h-11 w-11 rounded-xl"
        : "h-9 w-9 rounded-xl";
  const iconSizes = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-5 w-5" : "h-4.5 w-4.5";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center border",
        boxSizes,
        color.badgeClass,
        className,
      )}
      aria-hidden="true"
    >
      <Icon className={iconSizes} />
    </span>
  );
}
