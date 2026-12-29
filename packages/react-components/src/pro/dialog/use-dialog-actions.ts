import * as React from "react";
import { useControllableState } from "../../shared/utils.js";
import type { DialogCloseReason, DialogProps } from "../../ui/dialog/index.js";

export interface DialogActions extends Pick<DialogProps, "open" | "defaultOpen" | "onOpenChange"> {
  maskClosable?: boolean;
  onOk?: () => void | boolean | Promise<void | boolean>;
  onCancel?: (reason?: DialogCloseReason) => void;
}

export function useDialogActions({
  open: controlledOpen,
  defaultOpen = false,
  maskClosable,
  onCancel,
  onOk,
  onOpenChange,
}: DialogActions) {
  const [open, setOpen] = useControllableState({ value: controlledOpen, defaultValue: defaultOpen });
  const [loading, setLoading] = React.useState(false);
  const pending = React.useRef<symbol | undefined>(undefined);

  // Suspense tears down layout effects when temporarily hiding a mounted
  // panel. Only an actual close or unmount should invalidate its submission.
  React.useLayoutEffect(() => {
    if (open) return;
    pending.current = undefined;
    setLoading(false);
  }, [open]);
  React.useEffect(
    () => () => {
      pending.current = undefined;
    },
    [],
  );

  const handleOpenChange = (next: boolean, reason?: DialogCloseReason) => {
    if (!next && reason === "overlay" && !maskClosable) return;
    setOpen(next);
    if (!next) onCancel?.(reason);
    onOpenChange?.(next, reason);
  };

  const confirm = async () => {
    if (!open || pending.current) return;
    const submission = Symbol();
    pending.current = submission;
    setLoading(true);
    try {
      const result = await onOk?.();
      if (pending.current === submission && result !== false) handleOpenChange(false, "programmatic");
    } finally {
      if (pending.current === submission) {
        pending.current = undefined;
        setLoading(false);
      }
    }
  };

  return { open, loading, handleOpenChange, confirm };
}
