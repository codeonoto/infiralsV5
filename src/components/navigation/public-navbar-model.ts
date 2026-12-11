import { navigation, xSkillLaunchPath } from "@/content/site";
import { contentNavigationLinks } from "@/lib/content/discovery";
import type { ContentNavigation } from "@/lib/content/types";
export const publicNavbarDesktopQuery = "(min-width:1301px)";
export function publicNavbarLinks(content: ContentNavigation) {
  const primary = navigation.slice(0,3);
  const editorial = contentNavigationLinks(content).map(link => link.href === "/news" ? { ...link, label: "Gaming News" } : link);
  if (content.minecraftGuides) editorial.push({ label: "Minecraft Guides", href: "/guides/minecraft" });
  const groups = [
    {label:"Explore",items:[{label:"xStudio",href:"/xstudios"},{label:"xSkill",href:xSkillLaunchPath}]},
    {label:"Discover",items:[...editorial,{label:"Blogs",href:"/blog"},{label:"About us",href:"/about"},{label:"Our Team",href:"/about#team"},{label:"Careers",href:"/careers"}]},
  ];
  const trailing={label:"Store",href:"/store"};
  const mobile=[[{label:"Home",href:"/"},...primary],groups[0].items,groups[1].items,[trailing]];
  return {primary,groups,trailing,mobile};
}
