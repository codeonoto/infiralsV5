"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { XIcon } from "@phosphor-icons/react";
import type { ReactElement, ReactNode } from "react";

export function AccountDialog({ title, description, trigger, open, onOpenChange, children, action, onCloseAutoFocus }: {
  title: string;
  description?: string;
  trigger?: ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
  action?: ReactElement;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
    <Dialog.Portal>
      <Dialog.Overlay className="privacy-overlay" />
      <Dialog.Content className="privacy-dialog accounts-policy-dialog accounts-detail-dialog" onCloseAutoFocus={onCloseAutoFocus}
        {...(!description && { "aria-describedby": undefined })}>
        <header className="accounts-policy-header">
          <Dialog.Title>{title}</Dialog.Title>
          {description && <Dialog.Description>{description}</Dialog.Description>}
          <Dialog.Close type="button" className="cookie-close privacy-dialog-close" aria-label="Close"><XIcon size={22} aria-hidden="true" /></Dialog.Close>
        </header>
        {children && <div className="accounts-policy-reading">{children}</div>}
        <footer className="accounts-policy-footer">
          <Dialog.Close asChild>{action ?? <button type="button" className="privacy-primary">Done</button>}</Dialog.Close>
        </footer>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
