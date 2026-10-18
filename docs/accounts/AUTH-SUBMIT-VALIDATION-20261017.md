# Auth submit-time validation

Applies to login, signup, email OTP, recovery/new password, and username/DOB onboarding.

- Fields keep their normal borders, without added focus/error outlines. Keyboard-focused auth buttons retain a subtle brightness cue.
- Field-level red popups and blur/change validation handlers are removed.
- Forms use `noValidate` to suppress browser constraint bubbles. On submission, shared validation reads the current input constraints and reports actionable errors in one shared toast. `required`, pattern and length attributes remain on the inputs, and server-side validation is unchanged.
- Invalid submitted fields retain `aria-invalid`; error descriptions are announced through the shared toast rather than references to removed popup elements.
- Disabled controls and readonly verified identity fields are skipped when validating subsequent OTP or password recovery steps.
- The main action is available before CAPTCHA completion so invalid/missing fields and the security-check requirement can be explained on submit. Requests still stop before Auth unless the required CAPTCHA token is present.
- No validation runs while typing or when leaving a field. A later submit reads fresh values and replaces the previous error result.

Verification: TypeScript and changed-file ESLint passed. Twelve focused auth validation/view/navigation tests passed, including aggregated short-username/missing-DOB/consent errors and inactive OTP/recovery control handling. Browser interaction verification remains unavailable because browser control is disabled in Work settings.
