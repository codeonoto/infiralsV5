import design from "@/components/ui/page-design.module.css";
import Link from "next/link";
import {notFound} from "next/navigation";
import {headers} from "next/headers";
export const metadata={title:"Development previews",robots:{index:false,follow:false}};
export default async function DevelopmentDirectory(){
 if(process.env.NODE_ENV!=="development"||!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test((await headers()).get('host')??''))notFound();
 const pages=[['/dev/esports-poster','Esports posters','Approved standard and Smash posters, light/dark themes and accent controls.'],['/dev/content-c1','Content preview','Editorial content design workspace.'],['/dev/content-c1/news','News preview','News feed design.'],['/dev/content-c1/guide','Guide preview','Guide article design.'],['/dev/content-c1/foundation','Content foundation','Shared editorial design previews.'],['/dev/content-c1/review','Draft review','Local editorial draft review workspace.'],['/preview-missing-page','404 preview','Approved missing-page design.']];
 return <main className={design.page} style={{padding:'140px var(--page-gutter) 64px',minHeight:'70vh'}}><h1>Development previews</h1><p>Local design previews. These pages are unavailable in production.</p><ul>{pages.map(([href,title,description])=><li key={href} style={{marginBlock:24}}><Link href={href}>{title}</Link><p>{description}</p></li>)}</ul><h2>Development asset endpoints</h2><p>These routes serve assets and tools rather than preview pages.</p><ul>{['/dev/esports-artwork/[asset]','/dev/esports-studio-media/[asset]','/dev/content-c1/artwork/[asset]','/dev/profile-design/rank-badges','/dev/profile-design/game-search','/dev/profile-design/game-artwork','/dev/profile-design/game-icon/[appid]'].map(route=><li key={route}><code>{route}</code></li>)}</ul></main>;
}
