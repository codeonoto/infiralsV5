// Keep serving separate from ownership verification: an application can be
// reviewed without sending any advertising requests to readers.
export function adsenseConfiguration() {
  // Public publisher identifier verified in the owner's AdSense dashboard.
  // An explicit empty override disables verification for isolated environments.
  const value = process.env.ADSENSE_PUBLISHER_ID ?? "ca-pub-7722122582852042";
  const publisherId = /^ca-pub-\d{16}$/.test(value) ? value : null;
  const slot = process.env.ADSENSE_ARTICLE_SLOT ?? "";
  const guardianSignup = process.env.INFIRALS_GUARDIAN_REGISTRATION === "true";
  const servingEnabled = Boolean(publisherId) && !guardianSignup
    && process.env.ADSENSE_SERVING_ENABLED === "true"
    && process.env.ADSENSE_CONSENT_READY === "true";
  return {
    publisherId,
    articleSlot: /^\d{10}$/.test(slot) ? slot : null,
    servingEnabled,
    consentEnabled: Boolean(publisherId) && !guardianSignup,
  };
}
