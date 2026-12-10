"use client";

import { usePreferences } from "@/lib/usePreferences";
import { RatingBar } from "@/components/RatingBar";
import { rate } from "@/lib/preferences";

interface HobbyControlProps {
  id: string;
}

export const RateHobby = ({ id }: HobbyControlProps) => {
  const { state, update, ready } = usePreferences();
  return (
    <RatingBar
      questionAs="h3"
      onRate={(n) => update((s) => rate(s, id, n))}
      value={state.ratings[id]?.value}
      disabled={!ready}
    />
  );
};
