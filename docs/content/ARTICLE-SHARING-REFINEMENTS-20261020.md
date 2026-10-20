# Article cards and sharing refinements — 20 October 2026

Owner-requested follow-up to the first content release:

- Guide cards omit dates, including related cards. BMSD cards display the 18 October edition date; the actual online release ledger remains unchanged.
- Yes/No and sharing controls use the article's outline theme. Existing guest persistence and private counts are unchanged.
- The visible `INFIRALS · AI-assisted illustration` image credit is suppressed in the public media projection. Internal rights/credit records and the article evidence disclosures are preserved.
- BMSD displays the original standings image and the previously generated BMIC team graphic instead of the teaser. The full standings remain available in a collapsed text alternative, and organizer source links remain visible.
- Public `/share/article/{articleId}` endpoints generate 1200×630 social cards and 1080×1920 story cards from each article's existing cover, title and theme. Unknown/private identities return 404. Cover sources are explicitly included in serverless file tracing. Open Graph and X metadata use these cards for Guides, News and Blogs.
- The Instagram button opens the native file-share sheet where supported. The browser/OS chooses available apps; the site cannot force the Instagram Story editor or publish automatically. If native sharing is unavailable or fails, the card downloads and the article link is copied where clipboard permission allows. Cancellation does not report a successful share. All messages use toasts.

Verification: TypeScript and scoped ESLint passed; 108 focused regression tests, including native sharing, download fallback and cancellation and the production build passed. All ten social cards returned PNG at 1200×630; a story export returned 1080×1920. Representative PNG exports were inspected directly. BMSD HTTP output contains both requested images, no teaser control, no visible AI credit label and the Instagram share control. Port 3001 was repaired after its prerender JSON cache became malformed: the old dev cache was preserved and only this project's webpack dev process was restarted.

Browser UI and real Instagram/LinkedIn/X posting were not verified. Browser automation remains disabled; no social post or account connection was made. Social platforms control final preview rendering and native share destinations.

Sources: [Web Share specification](https://www.w3.org/TR/web-share/), [LinkedIn Open Graph requirements](https://www.linkedin.com/help/linkedin/answer/a1322434).
