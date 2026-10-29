"use client";

import {InfoIcon} from "@phosphor-icons/react";
import s from "./image-credit.module.css";

export function ImageCredit({credit,caption,placement="image"}:{credit?:string;caption?:string;placement?:"image"|"cover"}){
  return credit?.trim()||caption?.trim()?<details className={s.credit} data-placement={placement}><summary aria-label="Image credit"><InfoIcon size={22} aria-hidden="true"/></summary><div>{caption?.trim()&&<p>{caption}</p>}{credit?.trim()&&<p>{credit}</p>}</div></details>:null;
}
