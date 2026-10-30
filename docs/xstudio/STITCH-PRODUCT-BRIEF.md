# xStudio product brief for Stitch

## Design task

Design the complete responsive web experience for xStudio, a freelance services marketplace with gaming and creator services at its centre. Include public discovery, accounts, buyer and seller workspaces, and administration.

Use this document for product structure and behaviour. The owner will supply a separate visual direction. Colors, typography, logo treatment, spacing tokens and visual theme remain open. Do not import INFIRALS V5's DESIGN.md, About page theme, fonts, navigation, footer or components. This is a separate product with its own design system.

Use familiar marketplace conventions while creating an original interface. Fiverr is a functional reference; do not copy its branding, wording or screen designs.

## Confirmed product decisions

- Product name: xStudio, with this exact capitalization.
- Show “by INFIRALS” alongside the logo.
- Primary audience: gamers, content creators, streamers, communities and freelance creative talent. Also support software, computer science and AI projects.
- Anyone can become a seller after completing the required profile and verifying their mobile number through OTP.
- One account supports buying and selling. Seller onboarding unlocks a separate seller mode; switching modes keeps the same identity and inbox.
- Sellers publish fixed-price service packages. Buyers can also post projects and receive proposals.
- Support custom offers and milestone-based projects.
- Hourly work is excluded: no hourly rates, time trackers, timesheets, prepaid hours or weekly hourly billing.
- INR is the base pricing and checkout currency. Settings can switch displayed prices to estimated USD. Clearly distinguish estimates from the final INR payment.
- Communication uses text chat and file attachments. Voice/video calls and meeting booking are future features.
- Include reviews, seller levels, reporting, blocking, cancellation, refund requests and disputes.
- Design desktop and mobile web layouts. A separate native Android/iOS application remains an unconfirmed future scope; do not generate native app screens in this brief.
- UI language: English.
- Commission, service fees and other financial policies remain TBD.

## Service categories

| Category | Illustrative services |
| --- | --- |
| Video & Animation | YouTube editing, short-form editing, motion graphics, animation |
| Design & Branding | Thumbnails, logos, overlays, channel graphics, brand assets |
| Gaming & Streaming | Stream setup, creator assets, gaming content support |
| Minecraft & Community Servers | Builds, plugins, server configuration, Discord setup |
| Web, App & Software Development | Websites, applications, integrations, CS projects |
| AI & Automation | AI integrations, assistants, workflow automation |
| Writing | Scripts, articles, creative and technical writing |
| Voiceover | Narration, character voices, creator voiceovers |
| Digital Marketing | Content strategy, social media services, campaign support |

These examples guide navigation and filters; the final subcategory taxonomy can be refined. Do not imply academic cheating services or guarantee marketing outcomes.

## Roles and navigation

Guests can browse services, categories and seller profiles. Require sign-in to purchase, post a project, send a message, submit a proposal or save account-specific content.

Buyer navigation should cover marketplace search, saved services, projects, orders, inbox, notifications and account settings. Seller navigation should cover overview, services, project discovery, proposals, orders, inbox, earnings, seller level and profile settings. Keep the current mode visible and make mode switching easy to find.

Administration is a separate protected workspace. Its permission structure remains TBD. Treat administrative financial actions as reviewable actions with confirmation and audit history.

## Public screens

| Screen | Required content and actions |
| --- | --- |
| Marketplace home | Search-led entry, category discovery, representative service cards, explanation of buying and selling, links to post a project and become a seller |
| Category page | Category description, subcategories, relevant services, filters and sorting |
| Search results | Query, result count, service cards, sorting, active filter chips, clear-all action, pagination or accessible load-more |
| Service detail | Gallery, title, seller summary, seller level, description, package comparison, deliverables, delivery period, revision allowance, extras, FAQs, reviews, contact and purchase actions |
| Seller profile | Photo, bio, skills, languages, portfolio, published services, seller level and reviews |
| Portfolio detail | Project media, seller's role, description and link back to the seller |
| How it works | Buying, posting a project, selling and the order process |
| Help centre | Search, topic navigation, article detail and support entry |
| Policy pages | Layouts for terms, privacy and marketplace policies; actual policy text is TBD |

Search filters should support category, price range, delivery period and seller level. Category-specific filters and rating filters are proposed design details. Show only filters that correspond to available service data.

Service cards need a readable thumbnail, service title, seller identity, starting package price and review information when available. New services must have a natural unrated state.

## Account and onboarding screens

- Sign up, sign in, account recovery and verification states. Authentication methods remain TBD.
- Buyer profile setup and editable account details.
- Become a seller introduction and profile completion checklist.
- Seller onboarding: photo, bio, skills, languages, portfolio and mobile verification.
- Accept personal and sample portfolio projects; distinguish them from paid client work where relevant.
- Mobile OTP entry: masked number, edit-number action, resend state, invalid code, expired code and successful verification. Exact timeout and retry policies remain TBD.
- Incomplete sellers can save progress. Publishing services and submitting proposals stay unavailable until required onboarding is complete.
- Account settings: personal details, security, notifications and preferred display currency.
- Keep private phone numbers out of public profiles. Phone verification must not imply identity verification or guaranteed work quality.

## Buyer screens

| Screen | Required content and actions |
| --- | --- |
| Buyer overview | Active orders, project activity, unread conversations and next actions |
| Saved services | Saved cards, remove action and empty state |
| Post a project | Title, category, description, deliverables, budget, expected timeline, attachments and preview |
| My projects | Draft, open, hired and closed projects; edit and close actions |
| Project detail and proposals | Brief, proposal list, seller details, offered scope, price, delivery period, shortlist and message actions |
| Proposal comparison | Compare scope, price, delivery, revisions and milestones before accepting |
| Checkout | Selected package or offer, extras, scope summary, delivery period, INR total, fee/tax areas when configured, payment state |
| Requirements submission | Seller questions, text responses, attachments and submit confirmation |
| Orders | Search/filter by status, seller, service, agreed price and next action |
| Order workspace | Scope, requirements, activity, messages, attachments, delivery status, revision request, acceptance and resolution entry |
| Billing history | Transactions, payment status, receipt/invoice layout and refund status |
| Leave a review | Rating and written feedback after a completed order |

## Seller screens

| Screen | Required content and actions |
| --- | --- |
| Seller overview | Active orders, approaching deadlines, proposals, unread messages and profile completion |
| Service management | Draft, published and paused services; create, edit, preview and pause actions |
| Service editor | Category, title, description, gallery, packages, extras, FAQs and buyer requirements |
| Package editor | Basic, Standard and Premium comparison; fixed INR price, scope, delivery period and revision allowance |
| Public profile editor | Profile fields, portfolio management and preview |
| Project discovery | Buyer briefs, category/budget filters, project detail and submit-proposal action |
| Proposal composer | Cover message, scope, deliverables, fixed price, delivery period, revisions and optional milestones |
| Proposal management | Draft, submitted, accepted, declined and withdrawn states |
| Order management | Status filters, deadlines, buyer information and next actions |
| Delivery submission | Message, files, deliverable summary and confirmation |
| Custom offer composer | Buyer, scope, price, delivery period, revisions and optional milestone breakdown |
| Earnings | Pending, available and withdrawn amounts; transaction history and payout setup/status |
| Seller level | Current level, progress area, explanation of requirements and review/downgrade states |

Package names above are proposed defaults. The number of required packages and whether sellers can rename them remain TBD. Never fill the level progress area with invented qualification thresholds.

## Shared messaging

Provide a conversation list and conversation view with participant identity, text messages, attachments, timestamps, unread state and links to related orders/projects. Support creating and accepting custom offers from a conversation. Include attachment uploading, failure/retry, unavailable file, empty inbox and blocked-user states.

Show report/block actions without cluttering the composer. Exact blocking behaviour for active orders remains TBD; preserve access to contractual records and support.

On mobile, show the conversation list and thread as separate views with a clear back action. Keep the composer usable when the keyboard opens.

## Core journeys

### Purchase a package

Discover service → inspect seller and packages → select package/extras → sign in if needed → review checkout → pay in INR → submit requirements → work in progress → receive delivery → request an included revision or accept → completion → review.

Payment success and requirements submission are separate steps. Represent “Awaiting requirements” so payment does not imply the seller has received a complete brief. Delivery countdown rules are TBD.

### Hire through a project

Create buyer brief → preview and publish → receive proposals → shortlist/compare/message → accept agreed proposal → checkout/funding → submit remaining requirements → order workspace → delivery and approval.

Project visibility, proposal limits, expiry and whether a project supports multiple hires remain TBD.

### Become a seller

Existing account → become a seller → complete profile → verify mobile → complete onboarding → create service → preview → publish → receive orders. Manual seller application approval is not required by the current owner decision; service moderation rules remain TBD.

### Custom offer

Buyer and seller discuss scope → seller sends fixed-price offer → buyer reviews scope, delivery, revisions and any milestones → buyer accepts and pays → order workspace.

Offer expiry and modification rules remain TBD. An accepted offer must retain its agreed scope and pricing in the order record.

### Milestone project

Agree milestone titles, deliverables, amounts and dates → review the total → fund according to the eventual payment policy → submit milestone delivery → buyer reviews → revision or approval → continue to next milestone → complete project.

Funding timing, money release, partial cancellation and dispute handling remain TBD. Design milestone status and review controls without making claims about escrow protection or automatic release.

## Orders, money and trust

Include these order states: awaiting payment, payment failed, awaiting requirements, in progress, delivered/under review, revision requested, completed, cancellation requested, cancelled and disputed. Show refund status separately from work status. Exact permitted transitions and automatic completion rules remain TBD.

Include cancellation and refund request forms with a reason, supporting files and a visible request status. A request must never look like an approved refund. The dispute view needs a timeline, evidence submission, responses and support resolution state.

Seller levels are confirmed as a feature. Names, thresholds, evaluation periods, benefits, penalties and appeals remain TBD. Use neutral prototype labels such as “Level placeholder” rather than copying Fiverr's tier rules. Keep phone verification separate from seller level.

Reviews follow completed orders. Design no-review and first-order states. Review windows, two-sided buyer reviews, editing and moderation rules remain TBD.

Payout methods, settlement periods, minimum withdrawals, KYC, tax handling, payment provider, commissions, buyer fees and refund calculations remain TBD. Include the necessary settings and status layouts with clearly labelled placeholders; do not invent percentages or promise payment protection.

## Admin screens

- Overview with actionable queues and operational summaries.
- User and seller management: profile completion, phone verification status, account status and moderation history.
- Services and category management: inspect, flag, hide or restore listings; review history.
- Projects and proposals: inspect reports and related activity.
- Orders: inspect agreed scope, payments, requirements, deliveries and milestones.
- Disputes, cancellation and refund requests: evidence, timeline, proposed resolution and confirmation.
- Payments and payouts: transaction status, failed transactions, payout review and reconciliation layouts.
- Reports and support: user reports, tickets, assignment/status and linked records.
- Seller levels: configurable criteria and level history, with actual rules left TBD.
- Platform settings: category configuration, currency display settings, configurable fees and policy settings.
- Admin access and audit log: permission layout and action history; exact roles TBD.

Administrative sample figures are prototype data, not actual INFIRALS business results. Avoid exposing complete payment credentials or unnecessary private user information in list views.

## Responsive behaviour and accessibility

- Design representative desktop and narrow mobile versions for every major journey.
- Adapt navigation and dense tables to smaller screens; retain the information needed to make a decision.
- Turn package comparisons into readable selectable mobile panels with access to all inclusions.
- Present search filters in a mobile drawer with apply/reset and visible active filters.
- Keep purchase and delivery actions easy to reach without covering content.
- Give forms persistent labels, helpful errors, saved drafts where appropriate and clear progress indicators.
- Support keyboard navigation, visible focus, readable contrast and reduced motion.
- Do not rely on color alone for status or on hover alone for important controls.
- Include loading, empty, error/retry, success, permission-denied and unavailable-content states. Handle long titles, missing media, new sellers and large attachments.

## Prototype content

Use English UI text. Example actions include “Find a service”, “Post a project”, “Become a seller”, “Switch to selling”, “Compare packages”, “Send an offer”, “Submit requirements”, “Request a revision” and “Accept delivery”.

Use realistic fictional service examples across the categories, such as a gaming thumbnail package, Minecraft lobby build, YouTube edit, web application or AI workflow integration. Clearly treat any names, prices, reviews and portfolio work as prototype content. Do not invent real testimonials, customer logos, sales totals, user counts or business achievements.

Display USD values with “Approx.” or an equivalent estimate label. At checkout, show the final amount in INR and explain that payment is processed in INR. Exchange-rate source, refresh timing and rounding are implementation decisions still TBD.

## Suggested Stitch generation sequence

Keep a shared component system across these batches and link the resulting screens into the journeys above:

1. Apply the owner's separate visual brief; establish navigation, forms, cards, dialogs and statuses.
2. Public home, category/search, service detail and seller profile, including mobile variants.
3. Account access, seller onboarding and phone verification.
4. Package checkout, requirements and buyer order workspace.
5. Project posting, proposals, comparison and hiring.
6. Seller services, package editor, custom offers, deliveries and milestones.
7. Messaging, notifications, billing, earnings and settings.
8. Reviews, seller levels, support, cancellations, refunds and disputes.
9. Administration and audit history.
10. Complete responsive variants and missing interaction states.

The full design scope does not establish a launch date or implementation schedule. Keep financial rules and other unresolved policies explicitly TBD until the owner defines them.
