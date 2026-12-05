"use client";

import { useState } from "react";
import type { Competition } from "@/lib/esports/competition";
import { competitionCurrencies, competitionInrAmount, competitionInrQuote, readCompetitionPrize } from "@/lib/esports/competition-prizes";
import { competitionPayoutLabel, competitionPrizeLabel } from "@/lib/esports/competition-listing";
import { formatEsportsDate } from "@/lib/esports/date-time";
import { EsportsSelect } from "../esports-select";
import { StudioDialog } from "./studio-dialog";
import { StudioEditorButton, StudioEditorCard, StudioEditorFacts, StudioEditorField, StudioEditorFields, StudioEditorNotice } from "./studio-editor-ui";

type Breakdown = NonNullable<Competition["prizeBreakdown"]>;
type Field = "total" | "team" | "individual";
const fields: { key: Field; label: string }[] = [
  { key: "total", label: "Total prize pool" }, { key: "team", label: "Team prizes" }, { key: "individual", label: "Individual awards" },
];
const names = new Intl.DisplayNames(["en"], { type: "currency" });
export const prizeCurrencyOptions = competitionCurrencies.map(code => ({ value: code, label: `${code} · ${names.of(code)}` }));
const amountPattern = /^\d+(?:\.\d{1,2})?$/;

export function StudioPrizePool({ event, locked, container, onApply }: {
  event: Competition; locked: boolean; container: HTMLElement | null;
  onApply: (total: string | null, breakdown: Breakdown) => void;
}) {
  const [open, setOpen] = useState(false);
  const saved = event.prizeBreakdown?.inrReference;
  const total = readCompetitionPrize(event.prizePool, event.prizeBreakdown?.currency);
  return <>
    <StudioEditorCard title="Prize pool" actions={<StudioEditorButton disabled={locked} onClick={() => setOpen(true)}>Edit prize pool</StudioEditorButton>}>
      <StudioEditorFacts items={[
        { label: "Announced total", value: event.prizePool ? competitionPrizeLabel(event.prizePool) : "Awaiting confirmation" },
        { label: "Team prizes", value: event.prizeBreakdown?.team && competitionPrizeLabel(event.prizeBreakdown.team) },
        { label: "Individual awards", value: event.prizeBreakdown?.individual && competitionPrizeLabel(event.prizeBreakdown.individual) },
        ...(total && saved?.currency === total.currency ? [{ label: "INR estimate", value: competitionInrAmount(total.amount, saved.rate) }] : []),
      ]}/>
    </StudioEditorCard>
    {open && <PrizePoolDialog event={event} locked={locked} container={container} onClose={() => setOpen(false)}
      onApply={(total, breakdown) => { onApply(total, breakdown); setOpen(false); }}/>}
  </>;
}

function PrizePoolDialog({ event, locked, container, onApply, onClose }: {
  event: Competition; locked: boolean; container: HTMLElement | null; onClose: () => void;
  onApply: (total: string | null, breakdown: Breakdown) => void;
}) {
  const previous = event.prizeBreakdown ?? { team: null, individual: null };
  const labels = { total: event.prizePool, team: previous.team, individual: previous.individual };
  const initialCurrency = previous.payouts?.length && previous.currency ? previous.currency :
    readCompetitionPrize(labels.total, previous.currency)?.currency ?? previous.currency ?? "";
  const currencyLocked = Boolean(previous.payouts?.length);
  const [currency, setCurrency] = useState(initialCurrency);
  const [amounts, setAmounts] = useState<Partial<Record<Field, string>>>({});
  const [categories, setCategories] = useState(previous.awardCategories?.join("\n") ?? "");
  const awardCategories = [...new Set(categories.split("\n").map(label => label.trim()).filter(Boolean))];
  const invalidCategories = awardCategories.length > 30 || awardCategories.some(label => label.length > 100);
  const [reference, setReference] = useState(competitionInrQuote(event));
  const [rateBusy, setRateBusy] = useState(false);
  const [error, setError] = useState("");
  const rate = reference?.currency === currency ? reference : undefined;
  const options = !currency || prizeCurrencyOptions.some(item => item.value === currency) ? prizeCurrencyOptions :
    [...prizeCurrencyOptions, { value: currency, label: currency }];
  const amount = (key: Field) => {
    const existing = readCompetitionPrize(labels[key], previous.currency);
    return amounts[key] ?? (existing?.currency === currency ? String(existing.amount) : "");
  };
  const nextLabel = (key: Field) => {
    const input = amount(key).trim();
    if (input) return currency + " " + Number(input);
    return amounts[key] === undefined ? labels[key] ?? null : null;
  };
  const total = amount("total").trim();
  const team = amount("team").trim();
  const individual = amount("individual").trim();
  const totalCents = Math.round(Number(total) * 100);
  const teamCents = Math.round(Number(team) * 100);
  const individualCents = Math.round(Number(individual) * 100);
  const allocated = (previous.payouts ?? []).reduce((sum, row) => sum + Math.round(row.amount * 100), 0);
  const invalid = fields.some(({ key }) => {
    const value = amount(key).trim();
    return value !== "" && (!amountPattern.test(value) || Number(value) > 1e10);
  });
  const mixed = fields.some(({ key }) => {
    const value = readCompetitionPrize(labels[key], previous.currency);
    return value && value.currency !== currency && amounts[key] === undefined;
  });
  const exceedsTotal = !!total && teamCents + individualCents > totalCents;
  const exceedsPayouts = (team ? allocated > teamCents : !!total && allocated + individualCents > totalCents);
  const valid = !!currency && !invalid && !invalidCategories && !mixed && !exceedsTotal && !exceedsPayouts;
  async function loadRate() {
    setRateBusy(true); setError("");
    try {
      const response = await fetch(`/api/admin/esports/prize-rate?currency=${encodeURIComponent(currency)}`, { signal: AbortSignal.timeout(9000) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setReference(result);
    } catch (error) {
      setError(error instanceof Error && error.name === "Error" ? error.message : "Could not fetch the reference rate. Try again.");
    } finally { setRateBusy(false); }
  }

  return <StudioDialog title="Edit prize pool" container={container} onClose={onClose} applyLabel="Apply prize pool"
    disabled={locked || rateBusy || !valid}
    onApply={() => onApply(nextLabel("total"), { ...previous, currency, team: nextLabel("team"), individual: nextLabel("individual"),
      inrReference: rate ?? null, awardCategories: awardCategories.length ? awardCategories : undefined })}>
    <StudioEditorCard title="Announced amounts">
      <StudioEditorFields>
        <EsportsSelect label="Prize currency" wide value={currency} options={options} placeholder="Choose currency"
          disabled={locked || currencyLocked || rateBusy} onValueChange={value => { setCurrency(value); setAmounts({}); setReference(null); setError(""); }}/>
        {fields.map(({ key, label }) => <StudioEditorField key={key} label={label}
          hint={labels[key] && amount(key) === "" && amounts[key] === undefined ? `Saved as ${labels[key]}` : undefined}>
          <input inputMode="decimal" value={amount(key)} onChange={input => setAmounts({ ...amounts, [key]: input.target.value })}
            disabled={locked || !currency} placeholder="Amount" maxLength={16}/>
        </StudioEditorField>)}
      </StudioEditorFields>
      {currencyLocked && <p>Currency is locked while placement payouts are recorded.</p>}
      {allocated > 0 && <p>Placement payouts allocated {competitionPayoutLabel(allocated / 100, currency)}.</p>}
      {mixed && <StudioEditorNotice error>Enter replacement amounts in {currency}, or choose the original currency.</StudioEditorNotice>}
      {invalid && <StudioEditorNotice error>Enter amounts from 0 to 10 billion with up to two decimal places.</StudioEditorNotice>}
      {exceedsTotal && <StudioEditorNotice error>Team prizes and individual awards exceed the total prize pool.</StudioEditorNotice>}
      {exceedsPayouts && <StudioEditorNotice error>Placement payouts exceed the amount available for team prizes.</StudioEditorNotice>}
    </StudioEditorCard>
    <StudioEditorCard title="Award categories">
      <StudioEditorField label="Announced awards" hint="Enter one award name per line.">
        <textarea value={categories} onChange={input => setCategories(input.target.value)} rows={4} disabled={locked}/>
      </StudioEditorField>
      {invalidCategories && <StudioEditorNotice error>Enter up to 30 award names of 100 characters each.</StudioEditorNotice>}
    </StudioEditorCard>
    {currency && currency !== "INR" && <StudioEditorCard title="INR estimate" actions={<StudioEditorButton onClick={() => void loadRate()}
      disabled={locked || rateBusy || !competitionCurrencies.some(code => code === currency)}>
      {rateBusy ? "Fetching rate…" : rate ? "Refresh reference rate" : "Fetch ECB reference rate"}</StudioEditorButton>}>
      {rate ? <p>1 {currency} = {rate.rate} INR · ECB reference for {formatEsportsDate(rate.date)}.
        {total && !invalid ? ` Estimated total ${competitionInrAmount(Number(total), rate.rate)}.` : ""}</p> :
        <p>Save a dated rate to let viewers switch to an approximate INR amount.</p>}
      {rate && <StudioEditorButton disabled={rateBusy || locked} onClick={() => setReference(null)}>Remove INR estimate</StudioEditorButton>}
      {error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
    </StudioEditorCard>}
  </StudioDialog>;
}
