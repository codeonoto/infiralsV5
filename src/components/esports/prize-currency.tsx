"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { ArrowsLeftRightIcon } from "@phosphor-icons/react";
import { formatPrize as nativeFormatPrize, type PrizeCurrency } from "@/lib/esports/prize-currency";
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

export function PrizeCurrencyToggle() {
  const {showInr,toggle}=usePrizeCurrency();
  return <div className={s.controls}><button type="button" onClick={toggle} aria-pressed={showInr}><ArrowsLeftRightIcon size={15} aria-hidden="true" />{showInr ? "Show original currency" : "Show in INR"}</button></div>;
}
