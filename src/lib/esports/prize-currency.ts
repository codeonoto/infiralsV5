export type PrizeCurrency = "INR" | "USD" | "CNY";

// Dated ECB reference snapshot, fetched 24 October. Not a live or event-day rate.
// https://api.frankfurter.dev/v2/providers/ecb/rates?date=2026-10-23&base=USD&quotes=INR,CNY
export const prizeExchangeReference = {
  date: "2026-10-23",
  label: "23 Oct 2026",
  usdInr: 94.95,
  usdCny: 6.6702,
  source: "https://api.frankfurter.dev/v2/providers/ecb/rates?date=2026-10-23&base=USD&quotes=INR,CNY",
};

export function formatPrize(amount: number, currency: PrizeCurrency = "INR", showInr = false): string {
  const converted = showInr && currency !== "INR";
  const value = converted ? amount * (currency === "USD" ? prizeExchangeReference.usdInr : prizeExchangeReference.usdInr / prizeExchangeReference.usdCny) : amount;
  const displayCurrency = converted ? "INR" : currency;
  return (converted ? "≈ " : "") + new Intl.NumberFormat(displayCurrency === "INR" ? "en-IN" : "en-US", { style:"currency",currency:displayCurrency,maximumFractionDigits:0 }).format(value) + (displayCurrency === "CNY" ? " CNY" : displayCurrency === "USD" ? " USD" : "");
}
