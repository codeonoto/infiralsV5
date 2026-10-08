"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRightIcon, XIcon } from "@phosphor-icons/react";
import { discordUrl } from "@/content/site";
export function RegisterButton({className = "", iconOnly = false}: {className?: string; iconOnly?: boolean}) {
  return <Dialog.Root><Dialog.Trigger asChild><button className={className} aria-label={iconOnly ? "Register now" : undefined}>{iconOnly ? <span className="closing-arrow-loop"><ArrowUpRightIcon size={27} aria-hidden="true"/><ArrowUpRightIcon size={27} aria-hidden="true"/></span> : "Register now"}</button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="registration-overlay"/><Dialog.Content className="registration-dialog"><Dialog.Close className="registration-close" aria-label="Close registration information"><XIcon size={24} aria-hidden="true"/></Dialog.Close><Dialog.Title>YOUR NEXT CHAPTER STARTS HERE.</Dialog.Title><Dialog.Description>Website registration is not open yet. Join the INFIRALS Discord community to connect with people and follow confirmed announcements about events, creators, and future platforms.</Dialog.Description><a className="home-button" href={discordUrl} target="_blank" rel="noopener noreferrer">Join the community <ArrowUpRightIcon aria-hidden="true" size={18}/></a></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
