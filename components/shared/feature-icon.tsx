import { Calendar03Icon, Clock01Icon, DeliveryTruck01Icon, FavouriteIcon, GiftIcon, PaintBrush01Icon, RulerIcon, Shield01Icon, SparklesIcon, StarIcon } from "@hugeicons/core-free-icons";
import type { FEATURE_ICONS } from "@/features/content/registry";
import { Icon } from "./icon";

const icons: Record<(typeof FEATURE_ICONS)[number], typeof StarIcon> = {
  heart: FavouriteIcon, brush: PaintBrush01Icon, shield: Shield01Icon, clock: Clock01Icon, sparkles: SparklesIcon,
  gift: GiftIcon, calendar: Calendar03Icon, truck: DeliveryTruck01Icon, star: StarIcon, ruler: RulerIcon,
};

export const FeatureIcon = ({ name }: { name: string }) => (
  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary">
    <Icon icon={icons[name as keyof typeof icons] ?? SparklesIcon} className="size-6" />
  </span>
);
