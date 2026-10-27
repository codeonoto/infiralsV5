"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { XIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import s from "./studio.module.css";

export function StudioDialog({title,container,onClose,children,onApply,applyLabel="Apply changes",disabled=false,bodyClassName="",layer="base"}:{title:string;container?:HTMLElement|null;onClose:()=>void;children:ReactNode;onApply?:()=>void;applyLabel?:string;disabled?:boolean;bodyClassName?:string;layer?:"base"|"nested"}) {
  return <Dialog.Root open onOpenChange={open=>{if(!open)onClose();}}><Dialog.Portal container={container}><Dialog.Overlay className={s.newOverlay} data-dialog-layer={layer}/><Dialog.Content className={s.creationDialog} data-dialog-layer={layer} aria-describedby={undefined}><div className={s.importDialog}><header className={s.creationHeader}><Dialog.Title>{title}</Dialog.Title><Dialog.Close asChild><button type="button" aria-label={`Close ${title}`}><XIcon size={20} aria-hidden="true"/></button></Dialog.Close></header><div className={[s.creationBody,bodyClassName].join(" ")}>{children}</div><footer className={s.creationFooter}><Dialog.Close asChild><button type="button">Cancel</button></Dialog.Close>{onApply&&<button type="button" className={s.primary} disabled={disabled} onClick={onApply}>{applyLabel}</button>}</footer></div></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
