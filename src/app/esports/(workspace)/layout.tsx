import {esportsShellData} from "@/lib/esports/page-projection";
import { EsportsWorkspaceShell } from "@/components/esports/esports-workspace-shell";
import { publicStudioRankingNavigation } from "@/lib/esports/studio-server";
import { publishedOngoingCompetitionPaths } from "@/lib/esports/automation-server";

export default async function EsportsWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const [rankings, ongoingCompetitionPaths] = await Promise.all([
    publicStudioRankingNavigation(), publishedOngoingCompetitionPaths(),
  ]);
  return <EsportsWorkspaceShell data={esportsShellData({ rankings })} ongoingCompetitionPaths={ongoingCompetitionPaths}>
    {children}
  </EsportsWorkspaceShell>;
}
