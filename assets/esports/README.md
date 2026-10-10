# Esports Kling media

- Current supplied video: `kling-original.mp4`, copied from `C:/Users/onoto/Downloads/Video/kling_20261010_VIDEO_now_bro_wi_12_0_2.mp4`.
- Source: 1920 x 1080, 24 fps, 5.04 seconds, H.264, no audio stream and no watermark.
- Runtime: `/assets/esports/kling-journey.mp4`, 1280 x 720 H.264, silent, six-frame keyframes, fast-start metadata.
- Exact screenshots: `kling-start.png` at 0 seconds; `kling-end.png` at 5 seconds (last decoded frame). Runtime stills: `kling-start.jpg`, `kling-end.webp`.
- Replacement transparent cutout: `kling-winner-v2-original.png`, generated from `kling-end.png` with GPT background removal. Export `kling-winner-v2.png` has alpha on the original 1920 x 1080 canvas. Its alpha masks the original end-frame image in CSS, so foreground colours come from the actual frame rather than generated pixels. Previous cutout and export were deleted.
- Edit prompt: Isolate only the boy raising the golden trophy and all three winners podium blocks. Preserve face, pose, clothes, silhouette, podium geometry, lighting and medals. Remove room, doorway, floor, spotlight, lamp and ceiling to transparent alpha. Preserve original wide canvas and right-side alignment, do not recenter or enlarge, no added elements or halos.
- Six inspection frames live under `kling/`; contact sheet is in `assets/review/esports-kling-frames.jpg`.
- Superseded Gemini video, supplied separate start/end images and their generated cutout/exports were removed from the project. User Downloads files were not modified.
- The bottom-right INFIRALS video badge was removed. Navbar branding remains.
- Video seek positions are now normalized to actual media duration. Current quotes and scroll beats remain provisional until the user's next quote instructions.
