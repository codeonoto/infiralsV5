import { ArrowUpRightIcon, ArrowRightIcon, PlanetIcon, VideoCameraIcon, TrophyIcon, SparkleIcon, BookOpenIcon, BagIcon, PlusIcon } from "@phosphor-icons/react/dist/ssr";
import { DiscordLogoIcon } from "@/components/brand-icons";
const icons = { arrow: ArrowUpRightIcon, right: ArrowRightIcon, discord: DiscordLogoIcon, planet: PlanetIcon, video: VideoCameraIcon, trophy: TrophyIcon, spark: SparkleIcon, book: BookOpenIcon, bag: BagIcon, plus: PlusIcon };
export function Icon({ name, className = "", size = 22 }: { name: keyof typeof icons; className?: string; size?: number }) {
  const Component = icons[name];
  return <Component size={size} weight="regular" className={className} aria-hidden="true" />;
}
