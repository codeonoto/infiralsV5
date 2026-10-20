export type FriendDirectory = { avatars?: Record<string, string>; friends: string[]; requests: { username: string; direction: "incoming" | "outgoing" }[]; blocked: string[]; groups: { id: string; name: string; members: string[] }[] };
export function friendAction(current: FriendDirectory, username: string, action: "send" | "accept" | "decline" | "cancel" | "remove" | "block" | "unblock"): FriendDirectory {
  if (action === "unblock") return { ...current, blocked: current.blocked.filter(value => value !== username) };
  if (action === "send") {
    if (current.blocked.includes(username) || current.friends.includes(username) || current.requests.some(request => request.username === username)) return current;
    return { ...current, requests: [...current.requests, { username, direction: "outgoing" }] };
  }
  if (action === "accept") {
    if (current.blocked.includes(username) || !current.requests.some(request => request.username === username && request.direction === "incoming")) return current;
    return { ...current, friends: [...new Set([...current.friends, username])], requests: current.requests.filter(request => request.username !== username) };
  }
  const next = { ...current, requests: current.requests.filter(request => request.username !== username) };
  if (action === "block" || action === "remove") return { ...next, friends: current.friends.filter(value => value !== username), groups: current.groups.map(group => ({ ...group, members: group.members.filter(value => value !== username) })), blocked: action === "block" ? [...new Set([...current.blocked, username])] : current.blocked };
  return next;
}
