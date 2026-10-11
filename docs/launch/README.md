# INFIRALS V5 launch — 10 October 2026

Production: https://infirals.in. The www hostname redirects to the apex with HTTP 308.

Vercel project: infirals-v5, linked to the private codeonoto/infiralsV5 repository. Verified deployment: dpl_4NuCYMRmnCmArV3usr2QSvu11WNG. Hobby billing remains unchanged; no paid upgrade was activated. Review plan eligibility again before adding commercial services.

The old infirals Vercel project is paused. Its project and deployment URLs return HTTP 503. The V3 Git repository remains intact. The retired Clerk staff DNS record and obsolete Clerk, Railway, GitHub Pages verification and Minecraft SRV records were removed. The local ignored cloudflare-before.json file contains the pre-change configuration for reference; never publish it.

## Verification

- Production build, lint and TypeScript checks passed.
- Two existing YouTube API tests passed, including credential-safe upstream errors.
- Live audit: 17 routes returned HTTP 200 with canonical URLs and social metadata; 99 linked assets were available; no broken internal section anchors were found.
- Sitemap and robots returned HTTP 200. Unknown pages, the old dashboard path and unknown creator API handles returned HTTP 404.
- Mobile About page had no horizontal overflow, missing loaded images or captured console errors. Registration and Coming Soon notification UI were checked locally.
- These checks establish launch readiness; they are not a claim of exhaustive device coverage or measured animation performance.

## Email

- official@infirals.in forwards to infirals@gmail.com.
- sblock@infirals.in forwards to business.sblock@gmail.com.
- Both destinations are verified in Cloudflare. Old unused aliases and destination registrations were removed. help@infirals.in forwards to infirals@gmail.com and was enabled on 11 October 2026.
- Incoming delivery still needs a real inbox test. Forwarding does not create independent staff mailboxes or automatically configure Gmail to send from these addresses.
- Resend has verified infirals.in for outgoing application email. Tracking is disabled. Public DNS records are recorded in email-dns.md.
- The confirmation email was redesigned on 11 October with a cream body, yellow INFIRALS logo, black confirmation button and dark footer. Its Resend draft is saved at https://resend.com/templates/c8df349a-26f1-422a-a2d5-6705cf971616 and was published on 11 October 2026. The live Worker sends HTML directly; editing the Resend draft alone does not change outgoing mail.
- The local sender now uses workers/notifications/confirmation-email.mjs. Run `node scripts/export-confirmation-email.mjs` to regenerate the matching Resend HTML, plain text and browser preview in docs/launch/. Template sends require CONFIRM_URL and UNSUBSCRIBE_URL; PRODUCT_NAME defaults to INFIRALS. The approved production Worker deployment completed on 11 October 2026 with existing secrets preserved. Outgoing messages use updates@infirals.in with Reply-To help@infirals.in.
- The live design includes two Phosphor PNG icon bullets and one row of text links for Discord, Instagram, YouTube and LinkedIn. Run `node scripts/export-email-icons.mjs` to regenerate workers/notifications/email-icons.mjs and the local PNGs. The email Worker serves the two icons at https://notifications.infirals.in/assets/email/v1/; both returned HTTP 200. `node scripts/preview-confirmation-email.mjs` starts a local preview on port 3094. Headings use About's IBM Plex Sans Condensed stack, labels use IBM Plex Mono and body text uses Arial. Custom font loading is not included; email clients use fallbacks when needed.

## Remaining Coming Soon work

Notify Me now has persistent subscriptions, explicit consent, confirmation and unsubscribe flows, masked browser memory and bot protection. The live service and verification details are recorded in notifications.md. No automated launch broadcast has been scheduled.

Web DNS records remain DNS-only for Vercel's CDN and certificates. Cloudflare manages DNS and incoming routing; its web proxy/WAF is not active for these hostnames. Cloudflare settings use strict TLS and minimum TLS 1.2 for any proxied traffic. Required mail and domain verification records were retained.
