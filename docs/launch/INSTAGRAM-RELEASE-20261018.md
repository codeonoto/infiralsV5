# Instagram release check, 18 October 2026

Meta app 1456651453017845 is now Published, verified after reloading its Publish page. Existing production callbacks and saved privacy/terms/data-deletion links remain configured. No additional messaging, publishing or advertising permission was added.

The existing instagram_business_basic permission still reports Ready for testing with zero calls. Its Add to App Review action opens a required Tech Provider enrollment dialog. Meta explicitly states the decision cannot be reversed after identification as a Tech Provider. It requires Business Verification, Access Verification and App Review. Enrollment was not continued and public-user approval is not claimed. Owner decision requested: keep public Instagram linking held for deployment, or continue enrollment with owner verification.

Proof: output/qa/instagram-launch-20261018/meta-published.png and meta-tech-provider-required.png. App publication does not prove general-user OAuth eligibility. Website deployment and deletion scheduler activation have not been performed in this check.

Owner decision: defer Meta verification and use manual Instagram linking like X. Implemented server-side opt-in gate PROFILE_CONNECT_INSTAGRAM_OAUTH_ENABLED; default absent/false keeps availability off even with credentials. Existing manual link/count validation and unverified presentation reused. Browser verified selected Manual link with username/profile URL/optional followers; no member data changed. 12 connection tests, TypeScript and webpack production build pass. Production website deployment and deletion scheduler activation remain pending.
