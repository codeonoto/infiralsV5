# Overview responsive changes, 17 October 2026

Applies to the shared `ProfileGlassOverview` used by persistent owner and visitor profiles.

- Mobile/coarse-pointer tablets show two social profiles per page in one row. Next cycles through every connected profile. Desktop retains four slots.
- Mobile character artwork is larger, with a shorter social strip leaving more of the artwork visible.
- Mobile music and activity cards stack at full width. Stats use two columns and three rows; metric values do not wrap.
- Compact music artwork no longer depends on size containment of the song row. Narrow cards adapt typography and controls using a card-width container query.
- SoundCloud loading failures retain a neutral title, offer Retry, and offer the original embedded player for direct interaction. Mobile/coarse-pointer devices do not attempt automatic SoundCloud playback.
- JioSaavn loading has a 20-second timeout and Retry/Change music recovery. Browser autoplay restrictions were already excluded from unavailable-track errors in the audio player.

## Verification

- TypeScript and focused ESLint checks passed.
- Production webpack build passed.
- 23 music selection, provider, save and SoundCloud cleanup tests passed with `node --conditions=react-server --test tests/profile-jiosaavn.test.mjs tests/profile-jiosaavn-backend.test.mjs tests/profile-music.test.mjs tests/profile-music-save.test.mjs tests/profile-soundcloud-lifecycle.test.mjs`.
- Local JioSaavn search: HTTP 200, 12 results. Selection: HTTP 200, one track. Audio range request: HTTP 206, `audio/mp4`, first 1024 bytes received.
- Browser control returned `Local browser use is disabled in Work settings`. Screen rendering, touch interaction, and audible playback on real mobile devices remain unverified. No screenshots were captured for these changes.
- SoundCloud documents that embedded players do not autoplay on mobile: https://help.soundcloud.com/hc/en-us/articles/115003566828-The-Visual-embedded-player-

No website deployment or Git publication was performed.
