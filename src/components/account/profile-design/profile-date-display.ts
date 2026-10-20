// Storage and API dates stay ISO; profile controls show the Indian date order.
export function profileDateDisplay(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split("-").reverse().join("-") : value;
}
