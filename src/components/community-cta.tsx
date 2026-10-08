import { Button } from "@/components/ui/button";
import { discordUrl } from "@/content/site";
import { Icon } from "./icon";
export function CommunityCTA({ title = "Find your people." }: { title?: string }) {
  return <section className="community-cta shell reveal"><div className="community-inner"><Icon name="discord" size={48} /><h2>{title}</h2><p>Different games. Different talents. A shared place to belong.<br className="desktop-break" /> The next chapter starts with the community.</p><Button asChild size="lg"><a href={discordUrl} target="_blank" rel="noopener noreferrer">Join INFIRALS on Discord <Icon name="arrow" /></a></Button></div><span className="community-watermark" aria-hidden="true">INFIRALS</span></section>;
}
