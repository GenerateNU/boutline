import { useRef, useState } from "react";

import { QueuedToast, ToastOptions } from "@/types/toast";

function useToastQueue() {
  const [toasts, setToasts] = useState<QueuedToast[]>([]);
  const nextId = useRef(0);

  function toast(options: ToastOptions) {
    const id = nextId.current++;
    setToasts((current) => [...current, { ...options, id }]);
  }

  function dismiss(id: number) {
    setToasts((current) => current.filter((queued) => queued.id !== id));
  }

  return { toasts, toast, dismiss };
}

export { useToastQueue };
