import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { EMPTY_FORM } from "@/features/competitor/constants";
import { useToast } from "@/components/primitives/toast";
import { EventOption } from "@/features/competitor/lib/fencer-draft";
import { NO_RATING } from "@/features/competitor/lib/fencer-filters";
import { fencerProfileBody } from "@/features/competitor/lib/fencer-profile-body";
import { apiRatingYear, isRatingYear } from "@/features/competitor/lib/rating-year";
import { createCompetitor } from "@/features/competitor/services/create-competitor";
import { readFencerImport, FencerImport } from "@/features/competitor/services/read-fencer-import";
import { ApiError } from "@/services/api-request";
import { errorMessage } from "@/lib/error-message";

interface AddFencerFormOptions {
  tournamentId: string;
  events: EventOption[];
  fixedEvent?: EventOption;
}

export function useAddFencerForm({ tournamentId, events, fixedEvent }: AddFencerFormOptions) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fileError, setFileError] = useState<string>();
  const [review, setReview] = useState<FencerImport>();
  const [saving, setSaving] = useState(false);
  const [pending, startTransition] = useTransition();
  const eventId = fixedEvent?.id ?? form.event;

  const rating = !form.rating || form.rating === NO_RATING ? "U" : form.rating;
  // Any rating but U was earned in some year, and the API keeps it alongside the rating.
  const hasRatingYear = rating !== "U";
  const complete = Boolean(
    eventId &&
      form.firstName.trim() &&
      form.lastName.trim() &&
      form.gender &&
      form.birthdate &&
      form.division &&
      (!hasRatingYear || isRatingYear(form.ratingYear)),
  );

  function setField(name: keyof typeof EMPTY_FORM, value: string) {
    setForm({ ...form, [name]: value });
  }

  function field(name: keyof typeof EMPTY_FORM) {
    return {
      value: form[name],
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => setField(name, event.target.value),
    };
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        await createCompetitor({
          eventId,
          ...fencerProfileBody(form),
          gender: form.gender,
          birthdate: form.birthdate,
          division: form.division,
          rating,
          ...(hasRatingYear && { ratingYear: apiRatingYear(form.ratingYear) }),
        });
        toast({ description: "Fencer added" });
        router.refresh();
        setForm(EMPTY_FORM);
        setOpen(false);
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  function handleFile(file: File) {
    if (pending) {
      return;
    }
    setFileError(undefined);
    startTransition(async () => {
      try {
        setReview(await readFencerImport(file, { tournamentId, events, fixedEvent }));
      } catch (err) {
        // The file parsed but looking up who's already registered failed, so the file isn't the problem.
        if (err instanceof ApiError) {
          setFileError(`Couldn't check registered fencers: ${errorMessage(err)}`);
          return;
        }
        setFileError(`Invalid file: ${errorMessage(err)}`);
      }
    });
  }

  function handleOpenChange(next: boolean) {
    if (saving || pending) {
      return;
    }
    if (next) {
      setForm(EMPTY_FORM);
      setFileError(undefined);
      setReview(undefined);
    }
    setOpen(next);
  }

  return {
    open,
    form,
    setField,
    fileError,
    rejectFile: () => setFileError("Invalid file"),
    review,
    closeReview: () => setReview(undefined),
    // The review closes the sheet itself once saved, past the saving guard.
    finishReview: () => setOpen(false),
    setSaving,
    pending,
    hasRatingYear,
    complete,
    field,
    handleSubmit,
    handleFile,
    handleOpenChange,
  };
}
