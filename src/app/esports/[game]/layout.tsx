import {esportsShellData} from "@/lib/esports/page-projection";
import { notFound } from "next/navigation";
import { EsportsWorkspaceShell } from "@/components/esports/esports-workspace-shell";
import { esportsPageData } from "@/lib/esports/page-data";
import { esportsGame } from "@/lib/esports/section-navigation";

export default async function GameEsportsLayout({children,params}:{children:React.ReactNode;params:Promise<{game:string}>}) {
  const game=esportsGame((await params).game);
  if(!game)notFound();
  const {data}=await esportsPageData({designPreview:true});
  return <EsportsWorkspaceShell initialGame={game} data={esportsShellData(data)}>{children}</EsportsWorkspaceShell>;
}
