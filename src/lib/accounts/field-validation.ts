type Field = Pick<HTMLInputElement, "name" | "value" | "minLength" | "validity">;

export function authFieldError(field: Field): string {
  const { name, validity, value } = field;
  if (name === "dob") {
    if (validity.valueMissing) return "Enter your date of birth.";
    if (!validity.valid) return "Enter a valid date of birth that is not in the future.";
    return "";
  }
  if (validity.valueMissing) {
    return name === "terms" ? "Accept the Terms of Service and Privacy Policy to continue." : name === "username" ? "Choose a username." : name === "password" ? "Enter your password." : name === "code" ? "Enter your verification code." : "Enter your username or email address.";
  }
  if (name === "username" && value.length < 3) return "Your username is too short. Use 3–24 letters, numbers or underscores.";
  if (name === "username" && value.length > 24) return "Your username is too long. Use 3–24 letters, numbers or underscores.";
  if (name === "username" && !/^[a-z0-9][a-z0-9_]{2,23}$/i.test(value)) return "Use 3–24 letters, numbers or underscores, starting with a letter or number.";
  if (validity.typeMismatch && name === "email") return "Enter a valid email address.";
  if (name === "password" && value.length < field.minLength) return `Use at least ${field.minLength} characters for your password.`;
  if (name === "password" && value.length > 128) return "Use no more than 128 characters for your password.";
  if (name === "code" && validity.patternMismatch) return "Enter the 6–10 digit code from your email.";
  if (!validity.valid) return "Check this field and try again.";
  return "";
}

/** Read validation only when the user submits; disabled/readonly steps are skipped. */
export function authSubmissionErrors(fields: Iterable<Field & { disabled?: boolean; readOnly?: boolean }>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (!field.name || field.disabled || field.readOnly) continue;
    const message = authFieldError(field);
    if (message) errors[field.name] = message;
  }
  return errors;
}
