import type { Competition } from "./competition";
import { prizeExchangeReference } from "./prize-currency";

export const competitionCurrencies = ["INR", "USD", "EUR", "GBP", "CNY", "JPY", "KRW", "AUD", "CAD", "CHF", "BRL", "HKD", "IDR", "MYR", "NZD", "PHP", "SGD", "THB", "TRY", "ZAR"] as const;
const aliases: Record<string, string> = { "₹": "INR", "$": "USD", "¥": "CNY", "€": "EUR", "£": "GBP", "₩": "KRW", RMB: "CNY" };
const units: Record<string, number> = { k: 1000, thousand: 1000, lakh: 100000, lakhs: 100000, m: 1000000, million: 1000000, crore: 10000000, crores: 10000000, billion: 1000000000 };

export function readCompetitionPrize(text?: string | null, expectedCurrency?: string) {
  const match = /^(?:([A-Z]{3}|[₹$¥€£₩])\s*)?(\d[\d,]*(?:\.\d{1,2})?)(?:\s*(thousand|lakhs?|million|crores?|billion|k|m))?(?:\s*([A-Z]{3}))?$/i.exec(text?.trim() ?? "");
  if (!match) return null;
  const lead = match[1]?.toUpperCase();
  const tail = match[4]?.toUpperCase();
  if (!lead && !tail) return null;
  const explicit = tail ?? expectedCurrency;
  const currency = lead === "¥" && explicit === "JPY" ? "JPY" :
    lead === "$" && explicit && ["USD", "CAD", "AUD", "NZD", "HKD", "SGD"].includes(explicit) ? explicit :
    lead ? aliases[lead] ?? lead : aliases[tail!] ?? tail!;
  if (tail && currency !== (aliases[tail] ?? tail)) return null;
  const amount = Number(match[2].replaceAll(",", "")) * (units[match[3]?.toLowerCase()] ?? 1);
  if (!Number.isFinite(amount) || amount > 1e10) return null;
  return { currency, amount };
}

export function competitionInrQuote(event: Pick<Competition, "prizePool" | "prizeBreakdown">) {
  const currency = readCompetitionPrize(event.prizePool, event.prizeBreakdown?.currency)?.currency ?? event.prizeBreakdown?.currency;
  if (!currency || currency === "INR") return null;
  const saved = event.prizeBreakdown?.inrReference;
  if (saved === null) return null;
  if (saved?.currency === currency) return saved;
  if (currency === "USD" || currency === "CNY") return { currency, date: prizeExchangeReference.date,
    rate: currency === "USD" ? prizeExchangeReference.usdInr : prizeExchangeReference.usdInr / prizeExchangeReference.usdCny };
  return null;
}

export function convertedCompetitionPrize(label: string | null, quote: ReturnType<typeof competitionInrQuote>) {
  const amount = readCompetitionPrize(label, quote?.currency);
  if (!amount || !quote || amount.currency !== quote.currency) return null;
  return competitionInrAmount(amount.amount, quote.rate);
}

export function competitionInrAmount(amount: number, rate: number) {
  return "≈ " + new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount * rate);
}
