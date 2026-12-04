"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { TextField } from "@/components/primitives/text-field";
import { useToast } from "@/components/primitives/toast";
import { errorMessage } from "@/utils/error-message";

import { generateTableau } from "../_services/generate-tableau";

interface GenerateTableauFormProps {
  directEliminationId: string;
  tableauHref: string;
}

function GenerateTableauForm({ directEliminationId, tableauHref }: GenerateTableauFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const advancePercent = Number(new FormData(event.currentTarget).get("advance_percent"));

    startTransition(async () => {
      try {
        await generateTableau(directEliminationId, advancePercent);
        toast({ description: "Tableau drawn" });
        router.push(tableauHref);
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextField
        label="Advance %"
        name="advance_percent"
        type="number"
        defaultValue={100}
        min={1}
        max={100}
        required
      />
      <Button type="submit" disabled={pending}>
        Generate tableau
      </Button>
    </form>
  );
}

export { GenerateTableauForm };
