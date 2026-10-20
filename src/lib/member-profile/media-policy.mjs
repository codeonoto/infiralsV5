// Real media delivery needs a separate explicit operator setting. SQL still
// checks current attachment visibility, account state and the egress budget.
export function mediaDeliveryAllowed(isolated, configured) {
  return isolated === true || configured === 'true';
}
