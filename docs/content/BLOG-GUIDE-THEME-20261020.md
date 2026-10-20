# Blog Guide theme and article feedback toasts — 20 October 2026

The owner requested the existing Guides visual system for Blog, with a yellow listing. BlogListing and BlogArticle reuse the Guide hero, card grid, typography, reading column, contents navigation and topic palette styles. Existing Blog URLs, metadata, body paragraphs, source/citation targets, publication dates, author information and image sources are preserved.

Theme selection uses blogTheme(topic): Minecraft green, Creator/Creators blue, Esport/Esports red. Existing Wellbeing uses lavender, Education warm amber, and unknown topics default to lavender. Preserve each article's actual topic; illustrations or incidental mentions do not reclassify it. New cards/filter topics are derived from blogPosts.

The shared ArticleFeedback component no longer renders the “No sign-in needed…” helper or inline loading/success/error messages. Shared notify toasts handle save, remove, failed load/write, rate limit and refresh-required messages. Controls remain disabled while pending and retain their prior confirmed answer after a failed write. No count or authentication/database contract changes. Blog share-copy feedback also uses shared toasts.

Focused render tests check original paragraphs, cards, sources, anchors, dates and images. Interaction tests exercise filter combinations/reset/focus and pending/success/remove/error/retry feedback paths. Local browser access was disabled in Work settings, so screenshots and desktop/mobile visual acceptance remain unverified.
