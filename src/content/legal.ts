export type LegalSection = {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  links?: { label: string; href: string }[];
};

export type LegalDocument = {
  title: string;
  updatedAt?: string;
  introduction: string[];
  sections: LegalSection[];
};

export const termsDocument: LegalDocument = {
  "title": "Terms of service",
  "updatedAt": "2026-11-22",
  "introduction": [
    "These Terms of Service govern your use of the INFIRALS website, member accounts, public profiles and related community features. Please read them together with our Privacy & Cookies notice.",
    "INFIRALS brings together gaming, creators and community experiences. Features described as planned, unavailable or historical are subject to the status shown on their pages. Creating an account does not provide access to a future product, paid service, event or role."
  ],
  "sections": [
    {
      "id": "member-profiles",
      "title": "Accounts, profile creation and eligibility",
      "paragraphs": [
        "You are responsible for providing accurate signup details, choosing a username you are entitled to use and protecting access to your account. Complete the required verification and signup steps, including your username and date of birth. Ordinarily, completing signup creates a public Overview automatically. Accounts created through guardian approval stay private and have no public Overview.",
        "Your username and public profile content may be viewed by people who are not signed in. Your email address, date of birth, optional private first and last names, session records and private account settings are excluded from the visitor profile. Information you place in a public bio, image or link is public even if the same information would otherwise be private.",
        "Use the service only where you are legally permitted to do so. Where applicable law requires a parent or guardian to authorise participation or personal-data processing, that requirement still applies. A self-reported date of birth is not verified proof of age. Staff applications, online events, LAN events and future services may have separate eligibility requirements.",
        "The profile editor currently permits up to two saved date-of-birth corrections. The original signup date and later profile corrections serve different account records; contact help@infirals.in if you need assistance after the available corrections are used. Do not include identity documents, passwords or verification codes in an initial support message."
      ],
      "bullets": [
        "Keep your sign-in methods and recovery email under your control. Do not share verification codes or use another person’s account.",
        "Do not impersonate another person, expose private information, harass others, or upload unlawful, exploitative or malicious material.",
        "Report account, profile or safety concerns to help@infirals.in. Access to an account, profile or media may be limited while a concern is investigated."
      ]
    },
    {
      "id": "connections",
      "title": "Connected accounts and profile statistics",
      "paragraphs": [
        "You may connect a supported third-party account through the provider’s authorisation flow or add a manual link where that option is available. Connect only accounts you control and review the permissions requested by the provider. Availability depends on the provider, its developer requirements and the configuration shown in the website.",
        "A verified badge indicates that account ownership was confirmed through a supported provider flow. It is not an endorsement, identity-document check, guarantee of reputation or confirmation of every statistic. Unverified links and manually added follower counts remain self-reported. Disconnecting a profile connection does not delete the account held by that provider. Sign-in methods are managed separately, and removing one must not leave your account without an available sign-in method.",
        "Game libraries, ranks, completion, playtime and audience counts may come from a provider or from member input. Provider data can be delayed, limited by privacy settings or unavailable. A game can contribute to more than one category. INFIRALS does not promise that these values are complete, independently verified or suitable for competitive eligibility."
      ]
    },
    {
      "id": "member-content",
      "title": "Your content, uploads and third-party media",
      "paragraphs": [
        "You retain the rights you hold in content you submit. You grant INFIRALS the permission needed to store, process, resize, display and deliver that content for the website features you choose to use. This permission does not transfer ownership of your work.",
        "Upload or link only content you are entitled to share. Images may be screened, normalised, rejected or removed to support safety and delivery limits. A moderation result is not a guarantee that content is lawful, accurate or appropriate for every viewer.",
        "Music and external media remain subject to the rights and rules of the source service and rights holders. Adding a link does not transfer ownership or grant permission to redistribute a recording. Playback may depend on the provider, territory, browser settings or continued availability of the source."
      ]
    },
    {
      "id": "account-controls",
      "title": "Account controls, removal and deletion",
      "paragraphs": [
        "Use Account settings to review available sign-in methods, active sessions and account-security controls. Profile connection controls, blocking and privacy options apply to the website feature described by each control; they do not remove information from an external service or erase copies another person has already made.",
        "Account settings provide a deletion request with a displayed confirmation process and deadline. A scheduled request can be cancelled while the interface permits cancellation. If you confirm an immediate deletion option, or a scheduled request becomes due, deletion is permanent once processing completes. Processing may be retried if a service is temporarily unavailable. Contact help@infirals.in if the displayed status does not progress.",
        "Deleting an INFIRALS account does not delete third-party accounts or automatically cancel a separate launch-announcement subscription. Limited records may remain where needed for security, legal obligations, dispute handling, notification suppression or backup expiry, as described in our Privacy & Cookies notice."
      ],
      "links": [
        {
          "label": "Account privacy and retention",
          "href": "/privacy#account-retention"
        }
      ]
    },
    {
      "id": "scope",
      "title": "Scope of the website",
      "paragraphs": [
        "The website introduces INFIRALS, its team, creators, archived Minecraft worlds, esports direction and planned platforms. It also provides member accounts, public profiles, editorial articles, career information and optional launch announcements.",
        "These terms cover the public website experience. They do not establish purchase conditions, a paid service agreement, an employment contract or access rights to a future application. Where separate participation or service terms are required, those details will be provided with the relevant opportunity."
      ],
      "bullets": [
        "Public pages can be browsed without creating a platform account.",
        "The current website does not provide checkout or online purchases.",
        "Submitting a notification request expresses interest in updates; it does not reserve a product, service, role or place in an event."
      ]
    },
    {
      "id": "status",
      "title": "Current, planned and historical information",
      "paragraphs": [
        "INFIRALS distinguishes between current information, future plans and historical community activity. Please check the wording, dates and status labels on the relevant page before relying on a description.",
        "Store, xStudio and xSkills are planned platforms. Their marketing pages communicate our intended direction. Descriptions of potential capabilities should not be treated as confirmation that those capabilities are available today."
      ],
      "bullets": [
        "Launch dates, prices, availability and platform-specific conditions remain TBD unless explicitly announced.",
        "Closed Minecraft servers are presented as archive material. A historical server address does not confirm current access.",
        "Dated creator statistics and historical results describe the stated snapshot or period, rather than a live measurement.",
        "Concept artwork and illustrative estimates should be read according to their accompanying labels."
      ]
    },
    {
      "id": "use",
      "title": "Responsible use",
      "paragraphs": [
        "Please use the website and its forms for their intended purposes. Keep messages relevant, provide an email address you control when requesting updates and avoid submitting information that is not needed for your request.",
        "Our security checks and request limits support the reliability of the website. If a form asks you to wait or try again, follow the instructions displayed rather than repeatedly submitting the same request."
      ],
      "bullets": [
        "Do not attempt to interfere with the website, its infrastructure or other visitors' access.",
        "Do not submit malicious content, impersonate another person or use a form to send unsolicited requests on someone else's behalf.",
        "Do not attempt to bypass security checks, request limits or technical access controls.",
        "Report a suspected error or security concern through our published contact address."
      ]
    },
    {
      "id": "updates",
      "title": "Launch notifications",
      "paragraphs": [
        "The Notify Me feature allows you to request INFIRALS launch announcements, including updates about Store, xStudio and xSkills. Submitting the form starts a confirmation process. Your address is added to the confirmed announcement list only after you complete that process.",
        "A notification signup does not create an INFIRALS platform account or commit you to a purchase. You can unsubscribe through an email link. Cookie preferences affect what a browser remembers and are separate from your email subscription."
      ],
      "bullets": [
        "Use the confirmation email to complete your request.",
        "If you did not request an email, you can ignore it or use its cancellation or unsubscribe option.",
        "Clearing browser cookies or choosing Essential only does not unsubscribe your email."
      ]
    },
    {
      "id": "community",
      "title": "Events, community and career opportunities",
      "paragraphs": [
        "An event, competition, giveaway, community activity or career opportunity may have its own requirements. Read the information published for that specific opportunity, including its status, dates, eligibility and participation instructions.",
        "General descriptions of our community or future ambitions do not confirm a current event, available prize or open role. Visiting a careers page or expressing interest does not constitute an offer of employment."
      ],
      "bullets": [
        "Check whether an opportunity is announced, planned or closed.",
        "Follow the rules published by the relevant community or third-party platform.",
        "Where participation details have not yet been defined, they remain TBD."
      ]
    },
    {
      "id": "content",
      "title": "Branding and published material",
      "paragraphs": [
        "The website includes INFIRALS branding, editorial writing, illustrations, photographs, creator information and material associated with community archives. Some assets and linked content belong to their respective creators or other rights holders.",
        "Public availability of an image, logo or article should not be interpreted as permission to reuse it commercially or present it as your own work. If you would like to reuse INFIRALS material, request clarification about the specific item and intended use. Credit should accurately identify the source and should not imply an endorsement or affiliation that has not been agreed."
      ]
    },
    {
      "id": "reporting",
      "title": "Report a profile or content",
      "paragraphs": [
        "To report impersonation, harassment, exposed personal information or a child safety concern, email help@infirals.in with the INFIRALS page link and a brief description. Include the profile username if the link is unavailable. Avoid forwarding sensitive images, identity documents or account credentials.",
        "If you own the copyright or represent the rights holder, identify the original work and the INFIRALS page or file you are reporting. Explain what use you believe is unauthorised, how you are authorised to act and how we can reach you."
      ],
      "links": [
        { "label": "Email a safety report", "href": "mailto:help@infirals.in?subject=Safety%20report" },
        { "label": "Email a copyright complaint", "href": "mailto:help@infirals.in?subject=Copyright%20complaint" }
      ]
    },
    {
      "id": "external",
      "title": "External links and services",
      "paragraphs": [
        "Our pages link to services such as YouTube, Discord, Instagram and LinkedIn. Following a link takes you to a service operated by a third party. Your use of that service is subject to its own terms, account requirements and privacy practices.",
        "A link may provide context, a creator profile, a community destination or supporting information. The content and availability of an external destination can change independently of the INFIRALS website. Please review the destination before sharing personal information or taking part in an activity."
      ]
    },
    {
      "id": "availability",
      "title": "Availability and corrections",
      "paragraphs": [
        "Pages, links and notification features may occasionally be unavailable because of maintenance, connection problems or service-provider interruptions. If a request does not complete, use the status shown by the website and try again when appropriate.",
        "We may revise information when plans develop or an error is identified. If you notice an inaccurate date, attribution, status label or link, contact us with the relevant page and a brief description. The website does not promise uninterrupted access, a particular launch date or a specific outcome from participation."
      ]
    },
    {
      "id": "future-terms",
      "title": "Separate service terms",
      "paragraphs": [
        "A future paid platform or application will require information suited to its actual operation. Purchase conditions, cancellations, refunds, account rules, service commitments and dispute arrangements have not been defined for the current public website and remain TBD.",
        "Those matters should be reviewed in the terms published for the relevant service before using it. This page does not invent purchase rights or obligations for services that have not launched. Applicable law and contract-specific arrangements also remain TBD where they have not been defined."
      ]
    },
    {
      "id": "contact",
      "title": "Questions and updates to this page",
      "paragraphs": [
        "For questions about these website terms, contact official@infirals.in. Include the page or feature you are asking about and enough context for us to understand the issue. Do not send passwords, payment information or other sensitive material that is not required.",
        "This page may be updated as the website and its features develop. The date displayed above identifies the latest revision of the published text. Review any separate terms accompanying a future platform, event or application as well as this general website information."
      ],
      "links": [
        {
          "label": "Privacy & cookies",
          "href": "/privacy"
        }
      ]
    }
  ]
};

export const privacyDocument: LegalDocument = {
  "title": "Privacy & cookies",
  "updatedAt": "2026-11-22",
  "introduction": [
    "This notice explains how INFIRALS handles information when you browse the website, create an account, use a member profile, connect another service or request launch announcements. It also explains the choices available for cookies and browser storage.",
    "Some profile information is public, while account and security records are private. Read the visibility information below before adding content. For a privacy request, contact official@infirals.in; for account or profile assistance, contact help@infirals.in."
  ],
  "sections": [
{
  "id": "article-feedback",
  "title": "Article feedback without an account",
  "paragraphs": [
    "You can answer Yes or No to “Was this article helpful?” without signing in. When the feedback controls load, we set a first-party cookie named __Host-infirals_article_guest on the production website. It contains a random signed browser identifier, uses HttpOnly, Secure and SameSite=Lax protections, and lasts for up to one year unless you clear it sooner.",
    "We store your answer, the article identifier, a keyed hash derived from that browser identifier, and creation and update times. A separate hashed-browser record limits repeated changes. We do not attach this feedback to your account, email address or public profile. Counts and individual answers are not displayed publicly.",
    "The same browser can have one current answer per article. Selecting the chosen answer again removes that vote; choosing the other answer replaces it. Clearing cookies or using another browser or device creates a separate guest identity, so this cannot establish one vote per person.",
    "Votes remain until you remove them or we delete them during content or database maintenance. The abuse-prevention record can remain after a vote is removed. Cookie expiry alone does not delete an existing database record, and we do not promise an automatic deletion schedule. If you clear the cookie, the website cannot reconnect you to the old vote. Contact help@infirals.in with privacy questions; do not send us the cookie value.",
    "This cookie supports the feedback feature you use and is separate from optional notification memory. Preventing this cookie may stop feedback from saving. Public articles remain readable without it."
  ]
},
    {
      "id": "member-profiles",
      "title": "Accounts, automatic profiles and visibility",
      "paragraphs": [
        "Account services process your email address, authentication identity, verification information and sessions to create and secure your account. Signup requires a username and date of birth. For accounts eligible for a public profile, completing signup creates an initial public Overview automatically.",
        "Public profile information can include your username, display name, bio, pronouns, selected region, profile images, chosen social and gaming links, selected games and the statistics made available in the visitor view. People who are not signed in may view a public profile. Search services and other visitors may retain or share information already made public.",
        "Your email address, date of birth, optional private first and last names, session details, security records, private preferences and internal operation records are excluded from the visitor profile. The date of birth in the profile can be corrected within the editor’s current two-correction limit. The original signup date remains in the private account record unless separately corrected through support.",
        "Only saved profile changes are published after initial account creation. Do not put sensitive information such as your birthday, home address, school or private contact details into a public field. Region search uses our regional catalog to offer city, state and country choices; it does not require a street address or send search text to an external geocoding service.",
        "A member-entered date of birth is not verified proof of age. Any future use for staff applications or event eligibility will require the relevant activity’s own notice and requirements. Where parental or guardian authorisation is legally required, using the website does not replace it. Contact us if you believe a child’s information has been submitted without the required authorisation."
      ],
      "links": [
        {
          "label": "Member profile terms",
          "href": "/terms#member-profiles"
        }
      ]
    },
    {
      "id": "guardian-signup",
      "title": "Age checks and guardian approval",
      "paragraphs": [
        "Where age checks are available, we ask applicants aged 18 or older for their date of birth and may require a further age check. Applicants under 18 can request a guardian approval link before entering their signup details. A browser cookie ties the request and approval to the browser where signup started.",
        "A parent or legal guardian can submit permission and complete an online verification or contact support when help is needed. We record the decision, the notice accepted, the date and a verification reference. Please keep identity documents out of email. The INFIRALS consent form does not ask for or store document images or identification numbers.",
        "During the review we confirm the email to be used for signup. We keep a hashed record of that address in the approval record and use it to match the address when signup resumes.",
        "An account approved through this process remains private. Public profile features, marketing email opt-in and personalised ads are unavailable in this flow. Guardians can use their withdrawal link or contact support. Withdrawing permission blocks access. To ask about evidence retention, access or erasure, email official@infirals.in."
      ]
    },
    {
      "id": "profile-connections",
      "title": "Connected accounts, libraries and verification",
      "paragraphs": [
        "When you authorise a supported provider connection, we receive the identifiers and profile information needed for that feature. Depending on the provider, this can include a public account ID, username, display name, profile URL, audience count or public game-library and achievement information. You can also enter links, counts or game statistics manually where supported; those values are identified as unverified or manually added.",
        "For the profile ownership-verification flows implemented by INFIRALS, provider access tokens are used on the server to complete the requested identity check and are not retained in the profile proof record. We retain the provider identifier, public identity details and verification or revocation information. Separate authentication sessions are managed by our authentication service. Temporary authorisation records bind a request to its account, browser, provider and expiry; expired records are not valid authorisation.",
        "A connection or imported library is not automatically permission to expose every item. The visitor profile receives the saved public selection supported by that feature. Discord visibility is controlled separately. Removing an INFIRALS connection does not close your external account or replace the provider’s own app-access controls. You may also revoke access in the provider’s settings.",
        "Game search, artwork, public channel statistics and library import may contact catalog or platform services such as RAWG, Steam, SteamGridDB, YouTube or Twitch. Search text, the relevant game or public account identifier, and technical request information may be sent to the service needed to fulfil the request. Provider availability and returned information depend on that service’s rules and your privacy settings."
      ]
    },
    {
      "id": "uploads-media",
      "title": "Images, music and external media",
      "paragraphs": [
        "Profile images are processed for display and storage limits. The upload pipeline normalises supported images and removes embedded metadata before delivery. Automated screening may send the processed image to OpenAI for content-safety assessment. Do not upload an image you are not entitled to share or include unnecessary sensitive information in an image.",
        "Profile media is stored privately on our Oracle Cloud server and delivered through access checks. An image attached to a public profile may still be displayed to visitors who are permitted to view that profile. Private storage does not make content shown publicly confidential.",
        "A music link or external player can contact the selected media provider, including services such as Spotify, YouTube, SoundCloud, JioSaavn or Audius where supported. Loading a preview or playing media may share your IP address, browser information and requested track or video with that provider. The provider may apply its own cookies, account settings or regional restrictions. Our cookie controls do not control storage on a separate provider’s website."
      ]
    },
    {
      "id": "account-security",
      "title": "Security, sessions and community controls",
      "paragraphs": [
        "We use verification codes, session checks, request limits, browser-bound authorisation flows and access controls to protect accounts and reduce abuse. Account settings can show session or device summaries and allow supported sessions to be revoked. Browser, device, connection and request information may be processed for these purposes.",
        "Relationship, blocking, presence and notification records support the account features available to you. Their visibility is limited by the feature and its access rules. Blocking is an in-service control and cannot erase information already viewed, copied or accessed outside the service.",
        "No online service can guarantee that unauthorised access or data loss will never occur. Keep recovery details current, use a unique password where password sign-in is enabled, and never share verification codes or secrets. Report a suspected account compromise to help@infirals.in."
      ]
    },
    {
      "id": "account-retention",
      "title": "Account retention, corrections and deletion",
      "paragraphs": [
        "We retain account, profile, connection and security information for the purposes described in this notice while the account and related features are in use. Temporary records are subject to expiry, cleanup or operational retention limits. Disconnecting a provider revokes its saved verification for the feature; limited historical proof or security records may remain for abuse prevention and operational accountability.",
        "You can request account deletion through Account settings and follow the confirmation process displayed there. Requests normally include a cancellation period shown in the interface, with a separate immediate-deletion option where available. Once processing begins or completes, cancellation or restoration may no longer be possible. Technical failures can delay completion while the request is retried.",
        "Deletion removes account and associated profile information through the supported deletion workflow. Backup copies, security or legal records, and email-suppression or delivery records may remain for their separate purposes and normal expiry. Deleting your account does not remove information held independently by a connected service, erase copies held by other people or unsubscribe a separate announcement address.",
        "To request access, correction or deletion outside the available controls, contact official@infirals.in. We may need to verify that the request concerns information you control. Include only the information needed to identify your account or request. Do not email passwords, verification codes or identity documents unless a suitable verification method has been agreed."
      ]
    },
    {
      "id": "profile-access",
      "title": "Profile access, providers and requests",
      "paragraphs": [
        "Supabase supports account authentication and database records. Oracle Cloud stores uploaded profile images privately. The image-moderation adapter uses OpenAI to assess normalized uploaded image content before it is accepted; it does not send your date of birth, email or account identity with that image request. Provider processing terms and any international transfers must be reviewed before activating this release.",
        "Operational access is limited to the people and service credentials needed to operate the service and review requests. The current INFIRALS owner handles support, moderation and incidents. Planned event or staff reviewers should receive an eligibility result where possible rather than unrestricted access to your full date of birth.",
        "Request a date-of-birth correction or report unsafe profile content at help@infirals.in. Privacy access, correction, deletion and consent-withdrawal requests can be sent to official@infirals.in. We may need to confirm that you control the relevant account. Do not send passwords, verification codes or identity documents with an initial request.",
        "Saved profile data, normalized media and retry receipts are retained to operate the profile and recover interrupted changes. A production retention and deletion schedule, including protected recovery copies and any required records, is still being reviewed before release. We do not promise immediate erasure from every backup. Required guardian consent and other applicable age safeguards are separate from agreeing to this notice; a public launch remains subject to that review."
      ],
      "links": [
        {
          "label": "Region data: GeoNames (CC BY 4.0)",
          "href": "https://www.geonames.org/"
        }
      ]
    },
    {
      "id": "scope",
      "title": "What this page covers",
      "paragraphs": [
        "This page applies to the INFIRALS public website and the notification forms it provides. It does not describe a future Store checkout, xStudio service account or xSkills learning account. Those features have not launched on this website, and their privacy information will need to reflect their actual operation.",
        "Third-party destinations, including creator channels and community platforms, have their own privacy notices. Information you provide directly to those services is handled under their policies."
      ]
    },
    {
      "id": "information",
      "title": "Information collected through notification forms",
      "paragraphs": [
        "When you request launch announcements, the notification service records the email address you submit, the time and version of your consent, and the status of your request. A request can be pending, confirmed or unsubscribed.",
        "The service also maintains records needed to confirm your request, provide an unsubscribe option, remember an authorised browser session and limit repeated confirmation requests. Confirmation tokens and browser session identifiers are stored in hashed form in the subscriber database."
      ],
      "bullets": [
        "Email address: used to send confirmation and requested launch announcements.",
        "Consent record: identifies when you requested updates and the consent wording version used.",
        "Subscription status: determines whether an address belongs on the confirmed announcement list.",
        "Verification and session records: support confirmation links, unsubscribe links and optional browser memory.",
        "Request timing and counts: help control repeated submissions and email sending."
      ]
    },
    {
      "id": "purpose",
      "title": "How the information is used",
      "paragraphs": [
        "Your notification request covers INFIRALS launch announcements, including Store, xStudio and xSkills. The email address is used to complete the confirmation process and manage your chosen subscription status.",
        "We do not sell the subscriber list. Open and click tracking are not enabled for these application emails. Managing delivery, confirmation and unsubscribe status is separate from tracking whether you read an email."
      ],
      "bullets": [
        "Send the confirmation email you requested.",
        "Record whether your request has been confirmed or cancelled.",
        "Provide launch announcements to confirmed subscribers when announcements are sent.",
        "Honour unsubscribe requests and invalidate associated remembered sessions.",
        "Protect the forms and service from automated abuse or excessive repeated requests."
      ]
    },
    {
      "id": "confirmation",
      "title": "Consent and email confirmation",
      "paragraphs": [
        "Submitting the form does not immediately add your address to the confirmed announcement list. We send a confirmation email first. You must use the confirmation page and complete its confirmation action before the request becomes confirmed.",
        "Confirmation links expire after 24 hours and are used once. Merely opening a confirmation link does not confirm the subscription. If you did not request an email, ignoring it leaves the request unconfirmed. You can also use the cancellation or unsubscribe option provided in the email."
      ]
    },
    {
      "id": "retention",
      "title": "Retention of notification records",
      "paragraphs": [
        "Unconfirmed requests more than seven days past the expiry of their confirmation link are cleared during subsequent signup activity. This is activity-based cleanup, rather than a promise that every expired record is deleted at an exact scheduled time.",
        "Confirmed subscription and unsubscribe records are retained to manage your choices until you request deletion. Unsubscribe status is used to keep an address out of the confirmed announcement list. Expired browser session records are also cleared during subsequent signup activity.",
        "Cookie expiry, cancellation of a pending request, unsubscribe and deletion are different actions. Each affects a different part of the notification process. Contact us if you need clarification about a particular record."
      ]
    },
    {
      "id": "choices",
      "title": "Your choices and requests",
      "paragraphs": [
        "You can stop launch announcements using the unsubscribe link in an email. To request access, correction or deletion of information associated with your notification request, contact official@infirals.in.",
        "Explain the request and identify the email address used for the notification signup. We may need to confirm that a request relates to information you control before changing or disclosing it. Avoid including information that is unrelated to the request."
      ],
      "bullets": [
        "Unsubscribe: stops announcements for the associated email address.",
        "Essential only: disables optional browser memory and clears the remembered signup on that browser.",
        "Forget on this browser: clears the remembered browser session without unsubscribing the email address.",
        "Access, correction or deletion request: contact the published email address so the relevant record can be reviewed."
      ]
    },
    {
      "id": "basics",
      "title": "Cookies and browser storage",
      "paragraphs": [
        "A cookie is a small value saved by a website in your browser. It can be used to recognise a preference or associate a browser visit with a saved session. It is not the same as a platform account or a record in a subscriber database.",
        "A saved preference normally applies to the browser and device where it was chosen. Another browser, another device or a private browsing session may have its own preference. Deleting cookies can remove the saved choice and cause the notice to appear again."
      ]
    },
    {
      "id": "essential",
      "title": "Essential preference cookie",
      "paragraphs": [
        "The infirals_preferences cookie records your cookie choice. It lets the website distinguish between optional notification memory being allowed and only essential storage being selected, so the same question does not need to be asked on every page.",
        "This cookie is stored for up to 180 days, unless you clear it or save a replacement choice. It records the preference version and whether optional browser memory is allowed. It does not contain your notification email address.",
        "Signing in also requires authentication cookies or equivalent session storage from the account service. Profile authorisation can use a temporary browser-binding cookie. These are needed for the account or connection action you request and are separate from optional notification memory. Blocking or deleting them can sign you out or interrupt a connection flow."
      ],
      "bullets": [
        "Name: infirals_preferences.",
        "Purpose: remember the cookie preference selected in this browser.",
        "Category: essential preference storage.",
        "Duration: up to 180 days.",
        "Contents: preference version and optional-memory choice."
      ]
    },
    {
      "id": "optional",
      "title": "Optional notification memory",
      "paragraphs": [
        "If you allow optional cookies, infirals_notify can remember your notification signup across visits and notification forms. It contains a random session identifier rather than your email address. The notification service uses that identifier to look up the associated session and returns only a masked email to the form.",
        "On the production website, the cookie is protected with HttpOnly, Secure and SameSite=Lax settings. It expires after up to 90 days and may be cleared or invalidated earlier when you change a preference, forget a browser session or unsubscribe."
      ],
      "bullets": [
        "Name: infirals_notify.",
        "Purpose: remember the notification signup on this browser.",
        "Category: optional functional storage.",
        "Duration: up to 90 days.",
        "Contents: a random identifier, not a full email address.",
        "Permission: optional browser memory must be allowed before a notification session is remembered."
      ]
    },
    {
      "id": "controls",
      "title": "Accept, Essential only and Preferences",
      "paragraphs": [
        "The cookie notice offers a direct choice and a more detailed settings view. Accept enables optional notification memory. Essential only keeps preference storage while disabling optional notification memory and clearing the remembered signup on the current browser.",
        "Preferences opens a dialog where you can review the essential category and choose whether to remember a notification email. Save preferences applies the selection. Dismissing the notice closes it for the current visit and does not, by itself, save an affirmative optional-cookie choice."
      ],
      "bullets": [
        "Accept: allows the browser to remember notification signup sessions.",
        "Essential only: saves the essential preference and removes optional notification memory from this browser.",
        "Preferences: lets you review and adjust the optional-memory choice.",
        "Cookie settings: reopens the preference dialog from this page after a choice has already been saved."
      ]
    },
    {
      "id": "subscription",
      "title": "Browser memory and email subscriptions",
      "paragraphs": [
        "Cookie choices do not determine whether an email address is subscribed. Email confirmation and unsubscribe are managed by the notification service. Browser memory simply helps the website recognise a previously requested signup on the current device.",
        "Choosing Essential only or using Forget on this browser does not unsubscribe the associated email address. To stop launch announcements, use the unsubscribe link in an email. Equally, the expiry of a cookie does not remove a confirmed subscriber record."
      ],
      "bullets": [
        "Clear browser memory when you want the device to stop remembering a signup.",
        "Unsubscribe when you want announcements to stop for an email address.",
        "Contact official@infirals.in if you want to request deletion of subscriber information."
      ]
    },
    {
      "id": "providers",
      "title": "Service providers and external destinations",
      "paragraphs": [
        "Oracle Cloud hosts the website and uploaded profile media. Supabase provides account authentication and database services. Earlier media copies remain in private Supabase storage during the migration. Cloudflare provides the notification service, its subscriber database, security checks and scheduled account-deletion invocation. Resend delivers application emails. OpenAI may process normalised profile images for automated content screening.",
        "Service providers process information needed to deliver and secure their functions. Information may be processed in countries where a provider operates its infrastructure or support services. We do not represent every provider as storing all information in a single country.",
        "External identity, catalog and media services receive the information needed when you choose their features. Review their privacy notices and authorisation screens. INFIRALS does not control their independent processing, cookies or account policies."
      ],
      "links": [
        {
          "label": "Cloudflare Turnstile privacy information",
          "href": "https://www.cloudflare.com/turnstile-privacy-policy/"
        },
        {
          "label": "Cloudflare privacy policy",
          "href": "https://www.cloudflare.com/privacypolicy/"
        },
        {
          "label": "Resend privacy policy",
          "href": "https://resend.com/legal/privacy-policy"
        },
        {
          "label": "Oracle services privacy policy",
          "href": "https://www.oracle.com/legal/privacy/services-privacy-policy/"
        },
        {
          "label": "Supabase privacy policy",
          "href": "https://supabase.com/privacy"
        },
        {
          "label": "OpenAI business data privacy",
          "href": "https://openai.com/business-data/"
        }
      ]
    },
    {
      "id": "security",
      "title": "Notification security and information minimisation",
      "paragraphs": [
        "The notification workflow uses confirmation tokens, origin checks, request limits and Turnstile verification. Optional notification cookies use HttpOnly, Secure and SameSite settings on the production website. These controls support security without requiring a public platform account. Turnstile security checks are separate from your optional notification-memory choice.",
        "Only provide information needed for your request. Notification forms do not require passwords, payment details or identity documents. If you believe a confirmation email was requested without your permission, do not confirm it. Use the email's cancellation option or contact us if you need assistance."
      ]
    },
    {
      "id": "third-parties",
      "title": "Analytics, advertising and third-party content",
      "paragraphs": [
        "When Google's Privacy & messaging service is enabled, Google receives technical information, such as your IP address and browser information, to deliver the service and determine which consent message applies. Consent records may be stored in cookies or browser storage. Advertising is currently disabled while our site is under review.",
        "When advertising is enabled, Google AdSense and advertising partners may use cookies and similar technologies to deliver, measure and personalise ads based on visits to this and other websites. Google's consent message lists the relevant partners and data purposes. Where the European consent message applies, you can choose Consent, Do not consent or Manage options. Use Advertising choices in Cookie settings or below to review or withdraw your choice.",
        "The notification-memory preference is separate from Google's advertising choices. Accepting notification memory does not grant advertising consent. We do not load third-party analytics or performance trackers, or enable open and click tracking for notification emails.",
        "External social links and third-party media operate under the destination provider's own privacy practices. Visiting a creator channel, joining Discord or activating external media may involve that provider's cookies or account settings. The INFIRALS preference dialog does not control cookies saved by a separate website."
      ],
      "links": [
        { "label": "How Google uses information from sites that use its services", "href": "https://policies.google.com/technologies/partner-sites" },
        { "label": "Google advertising and privacy choices", "href": "https://policies.google.com/technologies/ads" }
      ]
    },
    {
      "id": "other-storage",
      "title": "Other local browser preferences",
      "paragraphs": [
        "Some features use local or session storage to remember motion settings, interface preferences, temporary authentication form state and page geometry. The editor may retain unsaved state for the current account or tab. A stored interface preference does not create a public profile change or replace a server-side save. Clear site data on a shared device when appropriate.",
        "Clearing site data through your browser may also remove those interface values. A browser preference saved on one device should not be assumed to synchronise to another device or account."
      ]
    },
    {
      "id": "browser-settings",
      "title": "Managing storage in your browser",
      "paragraphs": [
        "You can use the Cookie settings control below to change the optional notification-memory choice. You can also use your browser's settings to review, block or delete website cookies and other site data.",
        "Blocking all cookies may prevent the website from remembering your choice between visits. Private browsing modes and automatic site-data deletion can have a similar effect. You can still read public pages without using optional notification memory."
      ],
      "bullets": [
        "Use this page's settings to change the INFIRALS optional-memory choice.",
        "Use browser settings to delete cookies or site data for this website.",
        "Make a separate choice on each browser or device where it is needed.",
        "Use the unsubscribe link in an email if you want to stop announcements, rather than relying on a browser-data reset."
      ]
    },
    {
      "id": "updates",
      "title": "Changes and contact",
      "paragraphs": [
        "This page may be updated when website features, notification practices or browser storage change. The revision date above identifies the current published text. A future platform may require additional privacy information that is specific to its features.",
        "For privacy questions or requests concerning the INFIRALS website, contact official@infirals.in. For information about a separate social platform or provider account, contact that service through its own published channels."
      ],
      "links": [
        {
          "label": "Website terms",
          "href": "/terms"
        }
      ]
    }
  ]
};
