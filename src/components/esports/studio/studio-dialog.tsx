"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { XIcon } from "@phosphor-icons/react";
import { useRef, type ReactNode } from "react";
import { StudioEditorButton } from "./studio-editor-ui";
import s from "./studio.module.css";

export function StudioDialog({ title, container, onClose, children, onApply, applyLabel = "Apply changes", disabled = false,
  bodyClassName, layer = "base", toolbar, closeLabel, cancelLabel = "Cancel", compact = false, wide = false, footerActions, destructive = false }: {
  title: ReactNode; container?: HTMLElement | null; onClose: () => void; children: ReactNode;
  onApply?: () => void; applyLabel?: string; disabled?: boolean; bodyClassName?: string; layer?: "base" | "nested";
  toolbar?: ReactNode; closeLabel?: string; cancelLabel?: string; compact?: boolean; wide?: boolean; footerActions?: ReactNode; destructive?: boolean;
}) {
  const opener = useRef<HTMLElement | null>(null);
  const close = closeLabel ?? (typeof title === "string" ? `Close ${title}` : "Close dialog");
  return <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
    <Dialog.Portal container={container}>
      <Dialog.Overlay className={s.newOverlay} data-dialog-layer={layer}/>
      <Dialog.Content className={s.creationDialog} data-studio-dialog="" data-studio-editor-surface="" data-dialog-layer={layer}
        data-size={compact ? "compact" : wide ? "wide" : undefined} data-destructive={destructive || undefined} aria-describedby={undefined}
        onOpenAutoFocus={() => { if (document.activeElement instanceof HTMLElement) opener.current = document.activeElement; }}
        onCloseAutoFocus={event => {
          if (!opener.current?.isConnected) return;
          event.preventDefault();
          opener.current.focus({ preventScroll: true });
        }}>
        <div className={s.importDialog}>
          <header className={s.creationHeader}>
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close asChild><StudioEditorButton iconOnly aria-label={close}>
              <XIcon size={18} aria-hidden="true"/>
            </StudioEditorButton></Dialog.Close>
          </header>
          {toolbar}
          <div className={[s.creationBody, bodyClassName].filter(Boolean).join(" ")}>{children}</div>
          <footer className={s.creationFooter}>
            <Dialog.Close asChild><StudioEditorButton>{cancelLabel}</StudioEditorButton></Dialog.Close>
            {footerActions}
            {onApply && <StudioEditorButton emphasis={destructive ? "danger" : "primary"} disabled={disabled} onClick={onApply}>{applyLabel}</StudioEditorButton>}
          </footer>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
