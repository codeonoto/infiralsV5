import {esportsShellData} from "@/lib/esports/page-projection";
import { EsportsWorkspaceShell } from "@/components/esports/esports-workspace-shell";
import { publicStudioRankingNavigation } from "@/lib/esports/studio-server";
import { publishedScheduledCompetitionPaths } from "@/lib/esports/automation-server";

export default async function EsportsWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const [rankings, scheduledCompetitionPaths] = await Promise.all([
    publicStudioRankingNavigation(), publishedScheduledCompetitionPaths(),
  ]);
  return <EsportsWorkspaceShell data={esportsShellData({ rankings })} scheduledCompetitionPaths={scheduledCompetitionPaths}>
    {children}
  </EsportsWorkspaceShell>;
}
