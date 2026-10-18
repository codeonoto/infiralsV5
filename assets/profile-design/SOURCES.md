# Owner dashboard design assets

12 October 2026. Local design-preview assets only, not a configured cloud asset service. No generated character is used or copied into the project. The image-generation request initiated before the owner's correction had already completed; its output was excluded. The owner selected favourite-game assets from a future cloud library instead.

## Character catalog samples

Public catalog metadata: `https://valorant-api.com/v1/agents?isPlayableCharacter=true`. Catalog documentation: [Valorant-API](https://valorant-api.com/). This is a non-official catalog and is not endorsed by Riot; no account information or gameplay statistics were fetched from it.

| Character | Original source / local original | Dashboard export |
| --- | --- | --- |
| Jett | [Catalog PNG](https://media.valorant-api.com/agents/add6443a-41bd-e414-f6ad-e58d267f4e95/fullportrait.png), `assets/profile-design/jett-catalog.png` | `public/assets/profile-design/jett.webp`, 408×780, 71,022 bytes |
| Killjoy | [Catalog PNG](https://media.valorant-api.com/agents/1e58de9c-4950-5125-93e9-a0aee9f98746/fullportrait.png), `assets/profile-design/killjoy-catalog.png` | `public/assets/profile-design/killjoy.webp`, 444×780, 92,834 bytes |

Optimized using the project's existing transitive Sharp installation: trim transparent margins, resize to 780px tall, WebP quality 88. Both exports retain alpha with measured minimum 0 and maximum 255. No background generation/removal or character modification. Production library choice, coverage, sourcing and permitted use remain to be reviewed before a release; these local samples are not that completed service.

Riot's [official Jett page](https://playvalorant.com/en-us/agents/jett/) was inspected during source discovery. Its banner was not a suitable transparent cutout; the two unused discovery images were removed from this task's local assets. No existing owner asset was removed.

## Game card images

Headers were read from the games' actual Steam store image links on this date and saved locally. No game/player account was accessed. These are game-cover images, not a claim that the sample member owns or has played the games.

| Game | Store source | Image URL / local preview file |
| --- | --- | --- |
| Cyberpunk 2077 | [Steam](https://store.steampowered.com/app/1091500/Cyberpunk_2077/) | `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/e9047d8ec47ae3d94bb8b464fb0fc9e9972b4ac7/header.jpg?t=1784714077` → `public/assets/profile-design/games/cyberpunk.jpg` |
| Red Dead Redemption 2 | [Steam](https://store.steampowered.com/app/1174180/Red_Dead_Redemption_2/) | `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1174180/header.jpg?t=1759502961` → `public/assets/profile-design/games/red-dead.jpg` |
| Elden Ring | [Steam](https://store.steampowered.com/app/1245620/ELDEN_RING/) | `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1245620/header.jpg?t=1790290043` → `public/assets/profile-design/games/elden-ring.jpg` |
| Hades | [Steam](https://store.steampowered.com/app/1145360/Hades/) | `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1145360/header.jpg?t=1758127023` → `public/assets/profile-design/games/hades.jpg` |

Spotify record illustration is CSS geometry, not generated media or an actual album cover. Platform logos use the existing Font Awesome Brands wrapper. Functional UI icons use Phosphor. No new package or external embed/tracker was installed.
