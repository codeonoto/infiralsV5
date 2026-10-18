# Profile music

Updated 15 October 2026. Current trial: Audius search on the left, SoundCloud links on the right. Earlier YouTube link work is retained below as history.
No paid subscription, search API, website deployment or Git commit/push.

Add music opens two provider sub-cards: YouTube / YouTube Music on the left,
SoundCloud on the right, stacked on mobile. Both accept a song or playlist
link. Music uses explicit Save changes, Cancel and Remove song controls.
One selection is active; unsaved links never play on Overview. Music is excluded
from automatic theme/connection/favourite saves and identity/character saves. Short on.soundcloud.com links must be opened and their full
soundcloud.com destination copied. The native SoundCloud player shows artwork
and audio controls. YouTube selections use its visible native player, at least
200 by 200 pixels. The editor explains that videos may appear, including from
YouTube Music links; static artwork requires choosing source content that
already shows album artwork. SoundCloud is the audio-only alternative. Existing Spotify selections remain compatible.

The existing spotify JSON slot also accepts soundcloud_track and
soundcloud_playlist with validated permalink paths. Owner and visitor use the
same safe URL conversion. No account connection is required for this embed.

Playback attempts autoplay when the player is ready, more than half visible,
and the tab is active. Visitors can press the native Play control if blocked.
Single tracks repeat; playlists restart after the last track. Hiding the tab
pauses playback and leaving the view removes the player and listeners. Track
availability, embedding restrictions, ads and premium previews are controlled
by SoundCloud. Free full playback of every song is not guaranteed.

Database migration: 20261015175002_member_profile_soundcloud_music.sql.
Applied using node scripts/profile-youtube-music-db.mjs --apply --soundcloud.
The helper checked six valid selections and five invalid selections and
confirmed member records, revisions, release settings and permissions were
preserved. Earlier YouTube compatibility migration remains required.

TypeScript, targeted ESLint and four music parser tests passed. No browser,
visual or actual playback checks or screenshots were run, per owner request.

References:
- https://developers.soundcloud.com/docs/api/html5-widget
- https://help.soundcloud.com/hc/en-us/articles/115003453587

Save changes and Cancel are disabled until the music draft changes. Remove song
is enabled when a draft or saved selection exists and removes saved music only
on that explicit action. Buttons stay visible, centered, using compact shared
profile action styling. The music card grows with its controls; favourites fill
the remainder below. Public API metadata does not reliably distinguish moving
video from static artwork, so no title, category or hostname heuristic is used
to reject otherwise valid YouTube links.


## Audius trial replacing the YouTube input

Owner-authorized on 15 October 2026. The left source card now searches Audius
songs/artists and playlists. SoundCloud remains on the right. Selecting a result
updates only the music draft and loads a custom-player preview. Save changes,
Cancel and Remove song retain their explicit behavior. Existing saved YouTube
and Spotify selections remain readable; no member music is deleted implicitly.

Audius search and metadata use /api/profile-music/audius. Upstream requests have
12-second timeouts, bounded query/result sizes and short public metadata caching.
Only available public, ungated, API-streamable tracks are returned. Playlists
support up to 100 source tracks and play their eligible tracks. Unavailable
selections fail with a visible error rather than sample/fabricated audio. New
Audius saves are revalidated server-side; unchanged selections do not make other
profile saves dependent on Audius availability. Request receipt replays remain
before upstream validation so retries preserve their saved outcome.

The existing MusicPlayer renders actual title, artist and artwork with play,
pause, seek, volume, repeat and playlist navigation. Uploads are disabled for
profile playback. Autoplay is attempted when visible; the Play control remains
available when browsers block it. No YouTube video is used for Audius tracks.
Audio streams directly from Audius rather than being copied into site storage.

Persisted values are audius_track or audius_playlist plus a bounded encoded ID.
The owner draft uses an internal audius:track:ID or audius:playlist:ID reference;
external credit links come from sanitized Audius permalinks. Migration
20261015182426_member_profile_audius_music.sql was applied using
node scripts/profile-youtube-music-db.mjs --apply --audius. Eight valid selections
and seven invalid selections were checked; member data, revisions, release
settings and normalization permissions were preserved.

AUDIUS_API_KEY is optional in this trial. Without it public anonymous API access
is used; the 500,000/month app-key quota is not assumed for anonymous access.
Only the public app key is supported; no Audius user login or bearer token is
required. No paid account, deployment or Git commit/push was performed.

Validation: 15 music/save/API-focused tests and seven existing boundary tests
passed. Live public API and localhost:3001 search returned eligible results, and
a selected track returned HTTP 206 audio/mpeg. Browser UI, actual listening,
visual checks and screenshots were not run, per owner instruction.


## Three-provider local trial, 16 October 2026

Owner rejected Audius and explicitly selected both screenshot approaches while
keeping SoundCloud. The editor now contains YouTube / YouTube Music links,
JioSaavn song/playlist search, and SoundCloud links. Provider cards scroll inside
the fitted Music area, with centered Save changes, Cancel and Remove song.
Audius search/stream implementation was removed; its old endpoint returns 410.
Previously saved Audius values are retained in storage and display an empty music
state until explicitly replaced or removed. No member selection was overwritten.

YouTube uses the IFrame API with the existing player visual language: thumbnail,
actual title/author, seek, volume, play/pause, repeat and playlist navigation.
The underlying iframe is positioned off-screen for this owner-requested trial.
This conflicts with YouTube's visible embedded-player requirements and is not an
approved production integration. Browser differences or provider changes can
prevent playback. No claim of browser playback verification has been made.
https://developers.google.com/youtube/terms/required-minimum-functionality

JioSaavn uses the unofficial sumitkolhe/jiosaavn-api project's public endpoint
https://saavn.sumit.co/api/ through fixed-host server requests. No credentials,
downloader installation or decryption implementation was added. Search returns
sanitized title, artist, artwork and stream metadata; audio URLs are restricted
to HTTPS saavncdn.com hosts. Audio streams directly rather than being stored.
Songs and playlists up to 100 tracks work through the custom MusicPlayer.
The unofficial service's uptime and future compatibility are not guaranteed.

New JioSaavn selections are revalidated before save; receipt replay runs first.
Migration 20261015183624_member_profile_jiosaavn_music.sql was applied with
node scripts/profile-youtube-music-db.mjs --apply --jiosaavn. Eight valid and
seven invalid selections passed; member records/revisions/settings/grants were
unchanged. Existing SoundCloud and other saved values remain compatible.

Checks: TypeScript, targeted ESLint and 16 music/save tests passed. Local search
returned 12 Kesariya results; local selection returned a playable track. A public
sample stream returned HTTP 206 audio/mp4. Audius endpoint returned 410 as expected.
No browser verification, screenshots, deployment or Git commit/push.


## JioSaavn-only selection, 16 October 2026

Owner selected JioSaavn only. YouTube and SoundCloud editor UI and overview
playback branches are disabled. The old editor and playback branches are retained
in profile-music-providers.disabled.txt, with restoration comments in the active
components. The original player component files and database validation remain
available. Existing non-JioSaavn saved selections are preserved and shown as an
empty music state until replaced or explicitly removed. No live DB change.

The single-provider editor has Songs/Playlists tabs, one search bar, scrollable
artwork results with a selected checkmark, and a separate custom-player preview.
Save changes, Cancel and Remove song remain centered and explicit. The music
panel retains its internal scrolling and the favourite-games area remains below.
No browser verification, screenshots, deployment or Git commit/push.


## Song-only layout and theme refinement, 16 October 2026

Playlist creation/search selection is removed from the active music editor.
Search always requests tracks; the search endpoint rejects playlist queries.
Previously persisted playlist data is retained for compatibility, not deleted.

The desktop right column is Music, Edit fav games, then profile gradient/theme.
Connections spans the area below Character and has six rows with two columns,
12 accounts per page. The identity/profile details card stays in the left column.
Music has a smaller fitted panel with internal content scrolling and a separate
non-scrolling action row. Save/Cancel/Remove controls have at least 92px width,
38px height and 9px/16px inner padding. Search results align left with artwork,
title, artist and the selected checkmark. No fabricated demo content was added.

Music and favourites use transparent theme-start/theme-end mixed surfaces;
the action footer's opaque cream background was removed. Other profile cards
and their shared design tokens are preserved.

International catalog check: live searches for Taylor Swift, Blinding Lights,
Ed Sheeran and BTS returned mostly covers, unrelated titles or remixes. Original
popular international releases were not confirmed. Owner explicitly rejected
preview-only results. No extra provider or misleading short-preview fallback
was added; a new full-song source remains unresolved. JioSaavn does carry
international content, but availability through this unofficial endpoint is
not equivalent to its whole licensed catalog.

TypeScript, targeted lint and 10 API/save regression tests passed. No browser
verification, screenshots, deployment or Git commit/push.
