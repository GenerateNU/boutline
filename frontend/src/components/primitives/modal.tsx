"use client";

import { cn } from "cn";
import CloseOutlined from "@mui/icons-material/CloseOutlined";
import { Dialog } from "radix-ui";

import { Button } from "@/components/primitives/button";

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  // An illustration above the title; the header and description then center under it.
  icon?: React.ReactNode;
  onCloseAutoFocus?: (event: Event) => void;
  className?: string;
  // Opens the modal when pressed; omit it when something else sets `open`.
  trigger?: React.ReactNode;
  children: React.ReactNode;
}

function Modal({
  open,
  onOpenChange,
  title,
  description,
  icon,
  onCloseAutoFocus,
  className,
  trigger,
  children,
}: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-obsidian/40 motion-safe:data-[state=open]:animate-fade-in motion-safe:data-[state=closed]:animate-fade-out" />
        <Dialog.Content
          data-slot="modal"
          onCloseAutoFocus={onCloseAutoFocus}
          {...(!description && { "aria-describedby": undefined })}
          className={cn(
            "fixed inset-x-2 top-1/2 z-50 mx-auto flex max-w-86.25 -translate-y-1/2 flex-col gap-5 rounded-3xl bg-background p-5 pt-6 font-manrope shadow-lg motion-safe:data-[state=open]:animate-pop-in motion-safe:data-[state=closed]:animate-pop-out",
            className,
          )}
        >
          <div
            className={cn(
              "flex items-center justify-between",
              icon && "relative flex-col gap-4 pt-6 text-center",
            )}
          >
            {icon}
            <Dialog.Title className="text-xl font-semibold text-obsidian">{title}</Dialog.Title>
            <div className={cn(icon && "absolute top-0 right-0")}>
              <ModalClose />
            </div>
          </div>
          {description && (
            <Dialog.Description
              className={cn("-mt-1 text-sm text-neutral-secondary", icon && "text-center")}
            >
              {description}
            </Dialog.Description>
          )}
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// The X in the top-right corner, shared by every dialog's header.
function ModalClose() {
  return (
    <Dialog.Close asChild>
      <Button
        type="button"
        variant="text"
        size="icon"
        aria-label="Close"
        className="-m-2 text-obsidian [&_svg]:size-6"
      >
        <CloseOutlined aria-hidden />
      </Button>
    </Dialog.Close>
  );
}

function ModalFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="modal-footer"
      className={cn("grid grid-cols-2 gap-2.5 pt-1.5 *:w-full *:rounded-lg", className)}
      {...props}
    />
  );
}

export { Modal, ModalClose, ModalFooter };
