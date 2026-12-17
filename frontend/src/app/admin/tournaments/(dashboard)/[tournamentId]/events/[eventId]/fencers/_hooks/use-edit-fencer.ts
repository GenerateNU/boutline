import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { fencerProfileBody } from "@/features/competitor/lib/fencer-profile-body";
import { apiRatingYear, fullRatingYear, isRatingYear } from "@/features/competitor/lib/rating-year";
import { updateCompetitor } from "@/features/competitor/services/update-competitor";
import type { Competitor } from "@/features/competitor/types/competitor";
import { errorMessage } from "@/lib/error-message";

export function useEditFencer(competitor: Competitor, onClose: () => void) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [firstName, setFirstName] = useState(competitor.firstName);
  const [lastName, setLastName] = useState(competitor.lastName);
  const [club, setClub] = useState(competitor.team);
  // "true" is present; the same values as the list filter.
  const wasCheckedIn = String(competitor.checkedInAt !== null);
  const [checkedIn, setCheckedIn] = useState(wasCheckedIn);
  const [rating, setRating] = useState(competitor.rating);
  const [ratingYear, setRatingYear] = useState(fullRatingYear(competitor.ratingYear));
  // Unrated fencers have no rating year. A changed rating needs the year it was earned; an unchanged
  // one may still lack it, as imports often do, and that shouldn't block other edits.
  const hasRatingYear = rating !== "U";
  const ratingYearRequired = hasRatingYear && rating !== competitor.rating;
  const ratingYearInvalid = hasRatingYear && (ratingYearRequired || ratingYear !== "") && !isRatingYear(ratingYear);
  const [gender, setGender] = useState(competitor.gender);
  const [birthdate, setBirthdate] = useState(competitor.birthdate);
  const [division, setDivision] = useState(competitor.division);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { team, primaryClub, ...name } = fencerProfileBody({ firstName, lastName, club });
    startTransition(async () => {
      try {
        await updateCompetitor(competitor.id, {
          ...name,
          ...(club !== competitor.team && { team, primaryClub }),
          rating,
          ...(hasRatingYear && ratingYear !== "" && { ratingYear: apiRatingYear(ratingYear) }),
          gender,
          birthdate,
          division,
          ...(checkedIn !== wasCheckedIn && { checkedIn: checkedIn === "true" }),
        });
        toast({ description: "Fencer updated" });
        router.refresh();
        onClose();
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  // A new rating was earned in a different year, so the old year can't carry over.
  function changeRating(value: string) {
    if (value !== rating) {
      setRatingYear("");
    }
    setRating(value);
  }

  return {
    pending,
    firstName,
    setFirstName,
    lastName,
    setLastName,
    club,
    setClub,
    checkedIn,
    setCheckedIn,
    rating,
    changeRating,
    ratingYear,
    setRatingYear,
    hasRatingYear,
    ratingYearRequired,
    ratingYearInvalid,
    gender,
    setGender,
    birthdate,
    setBirthdate,
    division,
    setDivision,
    handleSubmit,
  };
}
