import type { Competition } from "./competition";

export type ProgressionEdge = {
  from: string; to: string; label: string; places?: number; scope?: "stage" | "group" | "day"; teamIds?: string[];
};

export type ProgressionBranch = { edge: ProgressionEdge; incoming: ProgressionBranch[] };

export type DestinationPaths = { id: string; incoming: ProgressionBranch[]; confirmed: number };

export function progressionPaths(nodes: readonly string[], edges: readonly ProgressionEdge[], preferred: readonly string[] = []): DestinationPaths[] {
  const ids = new Set(nodes);
  const incoming = new Map<string, ProgressionEdge[]>();
  const outgoing = new Set<string>();
  for (const edge of edges) {
    if (edge.from === edge.to || !ids.has(edge.from) || !ids.has(edge.to)) continue;
    const group = incoming.get(edge.to);
    if (group) group.push(edge);
    else incoming.set(edge.to, [edge]);
    outgoing.add(edge.from);
  }
  const terminals = nodes.filter(id => incoming.has(id) && !outgoing.has(id));
  const named = terminals.filter(id => preferred.includes(id));
  const destinations = preferred.length ? named : terminals.length === 1 ? terminals : [];

  return destinations.map(id => {
    const expanded = new Set([id]);
    const ancestors = new Set<string>();
    function build(target: string): ProgressionBranch[] {
      ancestors.add(target);
      const branches = (incoming.get(target) ?? []).filter(edge => !ancestors.has(edge.from)).map(edge => {
        if (expanded.has(edge.from)) return { edge, incoming: [] };
        expanded.add(edge.from);
        return { edge, incoming: build(edge.from) };
      });
      ancestors.delete(target);
      return branches;
    }
    const branches = build(id);
    const confirmed = new Set(branches.flatMap(({ edge }) => edge.teamIds ?? [])).size;
    return { id, incoming: branches, confirmed };
  });
}

export function competitionStageEdges(stages: Competition["stages"]): ProgressionEdge[] {
  const names = new Map(stages.map(stage => [stage.name.trim().toLowerCase(), stage.id]));
  return stages.flatMap<ProgressionEdge>(stage => {
    if (stage.advancement?.length) return stage.advancement.map(route => ({
      from:stage.id, to:route.targetStageId, label:route.label, places:route.places, scope:route.scope, teamIds:route.teamIds,
    }));
    // Older archives store published ranking rules as "Group · Rank · Destination".
    const published = new Map<string, string[]>();
    for (const rule of stage.rules) {
      const parts = rule.split(" · ");
      if (parts.length < 2) continue;
      const publishedDestination = parts.pop()!.trim();
      const destination = publishedDestination.toLowerCase();
      const target = names.get(destination) ?? names.get(destination.replace(/\s+[-–—]\s+group\s+[\w-]+$/, ""));
      if (!target || target === stage.id) continue;
      const labels = published.get(target) ?? [];
      labels.push(parts.join(" · ") + (names.has(destination) ? "" : ` → ${publishedDestination}`));
      published.set(target, labels);
    }
    return [...published].map(([to, labels]): ProgressionEdge => ({
      from:stage.id, to, label:[...new Set(labels)].join(" / "),
    }));
  });
}

export function competitionStagePaths(stages: Competition["stages"], finalStageId?: string) {
  const finalName = /^(grand\s+)?finals?\b/i;
  return progressionPaths(stages.map(stage => stage.id), competitionStageEdges(stages),
    finalStageId ? [finalStageId] : stages.filter(stage => finalName.test(stage.name.trim())).map(stage => stage.id));
}
