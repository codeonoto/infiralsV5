import { belongsInSocialHub } from "./profile-connection-categories";
import type { ProfilePoster } from "./profile-poster";

/** Match the visitor Connections section; counted social profiles have their own card. */
export function posterConnections(connections: ProfilePoster["connections"]) {
  const gaming = new Set(["riot", "steam", "epic", "xbox", "playstation"]);
  const seen = new Set<string>();
  return connections.filter(link => {
    if (seen.has(link.provider) || !gaming.has(link.provider) && (link.subscriberCountHidden || belongsInSocialHub(link.provider, link))) return false;
    seen.add(link.provider);
    return true;
  }).slice(0, 15);
}
