"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  dangerOutlineButton,
  dialogClass,
  outlineButton,
  primaryButton,
} from "./styles";

/** Small yes/no dialog for irreversible status changes. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Keep it",
  destructive = false,
  pending = false,
  onConfirm,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  children?: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className={cn(dialogClass, "sm:max-w-[480px]")}>
        <DialogHeader>
          <DialogTitle className="font-onest text-[20px] leading-[1.2] font-medium text-ink">
            {title}
          </DialogTitle>
          <DialogDescription className="font-onest text-[14px] leading-[1.5] font-light text-muted-text">
            {description}
          </DialogDescription>
        </DialogHeader>
        {children}
        <DialogFooter className="gap-2">
          <button
            type="button"
            className={outlineButton}
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={destructive ? dangerOutlineButton : primaryButton}
            onClick={onConfirm}
            disabled={pending}
            aria-busy={pending}
          >
            {pending ? "Please wait…" : confirmLabel}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
