# Twitch follower statistics (15 October 2026)

The owner and sanitized visitor connection DTO now attach Twitch's actual total follower count for verified matching saved Twitch identities. Read through the existing Twitch developer app, with an app access token in server memory; no additional user consent, paid service or database migration.

The reader validates the saved Twitch URL, resolves the matching channel with the fixed official Users endpoint and requests only the follower total. Raw follower data, app credentials and tokens are never returned. Requests are deduplicated with a 256-entry cache, 60-second success retention and 15-second failure backoff. Real zero is preserved; missing/malformed/upstream failures remain unavailable. Counts refresh on the next profile request after cache expiry, rather than a permanent browser polling loop.

Kick remains connected and verified, but is displayed in the lower Connections card instead of the follower Social hub. This applies to owners and visitors. Discord remains first and Spotify's reserved position second.

Validation: eight statistics tests, TypeScript and focused ESLint; direct production statistics adapter against the actual connected Twitch channel returned 1 follower. Evidence: `evidence/twitch-followers-20261015.json`. Browser visual validation remains pending because the earlier browser approval gate was blocked by usage limits. No commit, push, deployment or account disconnection.

Official endpoint: https://dev.twitch.tv/docs/api/reference/#get-channel-followers
