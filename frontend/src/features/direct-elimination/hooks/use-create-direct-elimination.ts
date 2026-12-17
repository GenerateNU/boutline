import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { errorMessage } from "@/lib/error-message";

import { createDirectElimination } from "@/features/direct-elimination/services/create-direct-elimination";

export function useCreateDirectElimination(eventId: string) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      try {
        await createDirectElimination(eventId);
        toast({ description: "Direct elimination created" });
        router.refresh();
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  return { pending, handleClick };
}
