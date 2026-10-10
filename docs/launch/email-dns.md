# Outgoing email DNS

Resend sending domain: infirals.in. Incoming mail remains on Cloudflare Email Routing.
Tracking is disabled. These are public DNS records, not credentials.

| Type | Name | Content | Priority |
| --- | --- | --- | --- |
| TXT | resend._domainkey | p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC1myj2TdjtvsX6HswJdNWZz2Ro4WPw86a3RAO/7SK0SV8TTxV9f1ZkoHeeJ257tv4mZGl/Hx/PqRUW9a6Q6F6O5ULERzJALaT2QkYuYv9o0cHWN4kjb3ysMOBclZFMrVDC5hH6bY5CqqeQ1yxbhpGAlnxBkcOnBe7lgt8+UFzBkwIDAQAB | — |
| MX | send | feedback-smtp.us-east-1.amazonses.com | 10 |
| TXT | send | v=spf1 include:amazonses.com ~all | — |
| CNAME | rsend | send.forge.rmta.net | — |

TTL: Auto. CNAME: DNS only.
Do not replace apex Cloudflare MX or create a second apex SPF record.
