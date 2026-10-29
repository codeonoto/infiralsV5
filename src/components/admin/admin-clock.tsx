"use client";
import {useEffect,useState} from "react";
import {ClockIcon} from "@phosphor-icons/react";
import s from "./admin-cream.module.css";
export function AdminClock({initial}:{initial:string}){
  const [now,setNow]=useState(()=>Date.parse(initial));
  useEffect(()=>{const update=()=>{if(!document.hidden)setNow(Date.now());};update();const timer=setInterval(update,1000);document.addEventListener("visibilitychange",update);return()=>{clearInterval(timer);document.removeEventListener("visibilitychange",update);};},[]);
  const time=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",second:"2-digit"}).format(now);
  return <time className={s.liveClock} dateTime={new Date(now).toISOString()} aria-label={`Current time ${time} IST`}><ClockIcon size={14} aria-hidden="true"/><span>{time}<small> IST</small></span></time>;
}
