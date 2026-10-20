# C3 evidence and remaining operator checks

19 October 2026. Yeh test plan hai, completed workflow evidence nahi. Personal worlds, OBS profiles/scenes, files aur accounts overwrite nahi karne. Native app/device control is session mein available nahi; no game/OBS UI was operated. Owner says Minecraft/OBS access exists, but OS/GPU/mic/client details and procedural evidence have not been supplied.

## Evidence actually obtained

- `evidence/c3/disposable-checks.json`: Windows 10.0.26300.0; Java command reports 26.0.1+8-34; OBS executable metadata reports 32.2.2. These are availability/version checks only.
- Separate GUID-named temporary folder: two synthetic text files copied to backup and then restored; SHA-256 values equal. The file named level.dat contains an explicit synthetic sentence, not Minecraft NBT. No world consistency or save/stop behavior established. Files retained at the recorded temp path.
- UTC conversion example independently calculated with DateTimeOffset: 12:00 UTC = 17:30 IST on the same date. This is not a tournament deadline.
- No Minecraft/Paper/plugin download or installation, EULA acceptance, client join, microphone recording, export, screenshot, real roster, registration or practice session performed.

## Safe operator evidence needed

| Guide | Exact environment to record | Remaining procedure | Evidence boundary |
| --- | --- | --- | --- |
| G-MC-01 | OS, Java, exact Paper/Minecraft/client build, launch command | Authorized operator reads/accepts EULA; configure 127.0.0.1 before accepted startup; local join; recognizable block; whitelist denial with a consenting second account if feasible; stop; copy; restore in a new folder; verify world/inventory | Ready log cannot prove join. Copy hashes cannot prove playable restore. No public listener/router/tunnel/provider change. |
| G-MC-02 | Matching disposable baseline; plugin release URL/build and dependency versions | Choose compatible Bukkit/Paper binary; clean start; install/restart; ordinary-player action and denial; one benign failure on a copy; stop/remove or restore; join again | No plugin compatibility or permission claim from a green load message alone. No live-server changes or remote DB. |
| G-CR-01 | OS/GPU, OBS version, encoder, resolution/FPS, mic, recording path | Authorized isolated OBS setup; owned game/window capture; short local clip; operator listens for speech/game/sync; inspect stats; remux and replay if used | Never Start Streaming, connect account or expose key. Synthetic capture would not prove game capture or microphone quality. |
| G-CR-02 | Footage rights/voice consent, editor/version, export settings, image editor | Edit owned clip; export under a new name; complete playback; create permitted original thumbnail; inspect at small size | Export test is separate from upload. No upload/posting/account operation in C3. No generated imagery without approved asset plan. |
| G-ES-01 | Selected game/platform/region, exact stage and current rule revision | Captain walkthrough of blank checklist; current client dates/queue window; eligibility/roster checks; named-timezone conversion; unresolved penalties/rules to official support | No claim an event is open or player is eligible; no registration, payment, ID document collection or played-match claim. |
| G-ES-02 | Owner-selected game/build, willing team/consent, mode | Agree focus; run an appropriately sized session; record actual duration/obstacle/action; check permitted replay or notes | Do not fill blank results before a session. Proposed routine is not validated coaching advice. Keep handles/comms private. |

Software installation and EULA acceptance need their applicable explicit permission at the action. Physical listening/playing cannot be claimed by Codex without operator evidence. Owner can instead approve a clearly documentation-based scope for an exact revision; this does not turn unperformed steps into tested steps or authorize publication.

## Attribution and disclosure

Owner response: roles will be assigned after a team meeting; put TBD for now. Therefore review docs say TBD, machine contributor arrays remain empty, attributionComplete=false and assistanceDisclosureApproved=false. Proposed wording for later decision: “Prepared with AI assistance; reviewed by [confirmed contributor].” No reviewer credit until actual review/consent. Every guide's approval, approvedAt, publishedAt and release remain null.
