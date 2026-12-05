"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { ArrowsLeftRightIcon } from "@phosphor-icons/react";
import { formatPrize as nativeFormatPrize, type PrizeCurrency } from "@/lib/esports/prize-currency";
import { EsportsTooltip } from "./esports-tooltip";
import s from "./prize-currency.module.css";

const PrizeCurrencyContext = createContext({showInr:false,toggle:()=>{}});

export function PrizeCurrencyProvider({children}:{children:ReactNode}) {
  const [showInr,setShowInr] = useState(false);
  return <PrizeCurrencyContext.Provider value={{showInr,toggle:()=>setShowInr(value=>!value)}}>{children}</PrizeCurrencyContext.Provider>;
}

export function usePrizeCurrency() {
  const context = useContext(PrizeCurrencyContext);
  return {...context,formatPrize:(amount:number,currency?:PrizeCurrency)=>nativeFormatPrize(amount,currency,context.showInr)};
}

export function PrizeCurrencyToggle({ note, compactCurrency }: { note?: string; compactCurrency?: string } = {}) {
  const {showInr,toggle}=usePrizeCurrency();
  if (compactCurrency) {
    const target = showInr ? compactCurrency : "INR";
    return <EsportsTooltip content={note ? `Show ${target}. ${note}` : `Show in ${target}`}>
      <button type="button" className={s.compact} onClick={toggle} aria-label={`Show in ${target}`} aria-pressed={showInr}>
        <ArrowsLeftRightIcon size={13} aria-hidden="true"/>{target}
      </button>
    </EsportsTooltip>;
  }
  return <div className={s.controls}><button type="button" onClick={toggle} aria-pressed={showInr}><ArrowsLeftRightIcon size={15} aria-hidden="true" />{showInr ? "Show original currency" : "Show in INR"}</button>{note && <small className={s.note}>{note}</small>}</div>;
}
