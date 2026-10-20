import type { PosterLayerId } from "@/lib/member-profile/poster-layout.mjs";
import type { ProfilePoster } from "./profile-poster";
import { posterSocialConnections } from "./profile-poster-socials";
import { posterConnections } from "./profile-poster-connections";

/** Empty cards are omitted independently of an owner's manual visibility choice. */
export function posterLayerHasContent(value: ProfilePoster, id: PosterLayerId) {
  switch (id) {
    case "favourites": return value.favourites.length > 0;
    case "socials": return posterSocialConnections(value.connections).length > 0;
    case "connections": return posterConnections(value.connections).length > 0;
    case "music": return Boolean(value.spotify);
    case "character": return Boolean(value.characterURL);
    case "levels": return Boolean(value.progress);
    case "stats": case "activities": return value.gameActivities.available && Boolean(value.gameActivities.records?.length);
    case "identity": return Boolean(value.displayName || value.username || value.bio);
  }
}
