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
- Both destinations are verified in Cloudflare. Old unused aliases and destination registrations were removed. help@infirals.in remains deferred.
- Incoming delivery still needs a real inbox test. Forwarding does not create independent staff mailboxes or automatically configure Gmail to send from these addresses.
- Resend has verified infirals.in for outgoing application email. Tracking is disabled. Public DNS records are recorded in email-dns.md.
- The themed confirmation email is notification-confirmation.html. A Resend draft is saved at https://resend.com/templates/c8df349a-26f1-422a-a2d5-6705cf971616. It has not been published or sent.

## Remaining Coming Soon work

Notify Me currently tells visitors that notifications are not open. It does not save addresses or send messages. Before activation, implement persistent subscriptions, consent and double confirmation, unsubscribe handling, abuse protection, a scoped sending key and an end-to-end delivery test. The email template alone does not activate this flow.

Web DNS records remain DNS-only for Vercel's CDN and certificates. Cloudflare manages DNS and incoming routing; its web proxy/WAF is not active for these hostnames. Cloudflare settings use strict TLS and minimum TLS 1.2 for any proxied traffic. Required mail and domain verification records were retained.
