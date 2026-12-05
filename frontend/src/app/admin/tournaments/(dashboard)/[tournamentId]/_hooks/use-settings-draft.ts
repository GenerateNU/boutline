"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { errorMessage } from "@/utils/error-message";

interface SettingsDraftOptions<S, V> {
  source: S;
  valuesFrom: (source: S) => V;
  check: (values: V) => string | undefined;
  submit: (values: V) => Promise<unknown>;
  savedMessage: string;
}

export interface SettingsDraftControls {
  editing: boolean;
  pending: boolean;
  edit: () => void;
  cancel: () => void;
  save: () => void;
}

export function useSettingsDraft<S, V>({
  source,
  valuesFrom,
  check,
  submit,
  savedMessage,
}: SettingsDraftOptions<S, V>) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState(() => valuesFrom(source));
  const [syncedSource, setSyncedSource] = useState(source);

  // router.refresh() keeps client state, so pick up a refreshed source here unless a draft is open.
  if (source !== syncedSource && !editing) {
    setSyncedSource(source);
    setValues(valuesFrom(source));
  }

  function change(patch: Partial<V>) {
    setValues((current) => ({ ...current, ...patch }));
  }

  function cancel() {
    setValues(valuesFrom(source));
    setEditing(false);
  }

  function save() {
    const problem = check(values);
    if (problem) {
      toast({ description: problem });
      return;
    }
    startTransition(async () => {
      try {
        await submit(values);
        toast({ description: savedMessage });
        setEditing(false);
        router.refresh();
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  return {
    values,
    change,
    editing,
    pending,
    edit: () => setEditing(true),
    cancel,
    save,
  };
}
