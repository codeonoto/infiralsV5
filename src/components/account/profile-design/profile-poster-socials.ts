import { belongsInSocialHub } from "./profile-connection-categories";
import type { ProfilePoster } from "./profile-poster";

/** Same eligible accounts and platform order in the artwork and selection box. */
export function posterSocialConnections(connections: ProfilePoster["connections"]) {
  const order = ["youtube", "instagram", "x", "linkedin", "twitch"];
  return [...order, ...connections.map(link => link.provider).filter(id => !order.includes(id))]
    .flatMap(id => {
      const link = connections.find(link => link.provider === id);
      return link && (link.subscriberCountHidden || belongsInSocialHub(id, link) && typeof link.count === "number" && Number.isFinite(link.count)) ? [link] : [];
    }).slice(0, 4);
}
