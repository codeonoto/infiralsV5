# Article formatting and shared navigation — 20 October 2026

Owner request: Discord-style inline code for exact paths, filenames, commands, settings/values, UI menu paths, versions, dates and times within current and future article paragraphs and instructions.

ArticleText renders semantic code elements with a subtle inherited-theme background, monospace font and mobile wrapping. articleInlineParts recognizes common existing literals. Authors should use single backticks for exact labels or literals needing explicit formatting. Keep headings, source labels, normal scores and surrounding prose readable. Multiline examples retain CodeBlock and copy support. Formatting does not change source text, URLs or publication state.

The shared footer keeps the homepage black/white/yellow theme. Explore, Discover, Coming next and Company group current destinations. xStudio/xSkills remain planned; Store remains coming soon. Guides/News receive the root layout's existing eligibility flags, including local preview flags. Realms and existing footer exclusions are preserved.

The footer measures the fixed header's bottom edge on mount and viewport/header resize. Its minimum height is the viewport below that edge. Short/mobile viewports can exceed that minimum to keep every link accessible. Shared nav marker stroke is reduced from 5 to 2. Guides/News use the existing wordmark suffix.

The owner explicitly approved Yes/No feedback on existing Blog articles. Keys use BLOG- plus canonical slug; only actual blogPosts entries are eligible. Preserve/migrate keys on future slug changes. Hosted feedback database setup and deployment remain unperformed.

## Refresh investigation

Cross-tab BroadcastChannel handles profile metadata updates; refresh-layout uses per-tab sessionStorage. Neither calls location.reload for article refreshes. Installed Next.js Fast Refresh docs explain shared source edits can propagate and can fall back to full reload during development. Editing shared layout/content or .env.local can affect open preview tabs.

This is a possible explanation, not a reproduced diagnosis. Browser verification was unavailable: Work settings disabled local browser use. No framework reload suppression or unrelated account behavior was changed.
