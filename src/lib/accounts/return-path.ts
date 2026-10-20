// Only canonical profile paths are valid sign-in returns. No origin, query or action.
export function profileReturnPath(value: string | null | undefined) {
  return value && /^\/u\/[a-z0-9][a-z0-9_]{2,23}$/.test(value) ? value : "/account";
}
