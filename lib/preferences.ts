import type {
  ActivityId,
  DiscoveryCard,
  HobbyTag,
  RecommendationCandidate,
} from "./catalog";
import {
  historyLimit,
  type Preferences,
  type Rating,
} from "./stored-preferences";

// Explicit interest carries twice the weight of a bookmark.
const ratingWeight = 2;

export function summarizeInterests(
  s: Preferences,
  activities: Pick<RecommendationCandidate, "id" | "tags">[],
) {
  const scores = new Map<HobbyTag, number>();
  for (const { id, tags } of activities) {
    const rating = s.ratings[id]?.value ?? 0;
    const weight = rating * ratingWeight || Number(id in s.savedAt);
    if (weight === 0) continue;

    // The first tag names the main practice and gets more weight.
    for (const [index, tag] of tags.entries()) {
      scores.set(tag, (scores.get(tag) ?? 0) + weight * (index === 0 ? 2 : 1));
    }
  }

  const ranked = [...scores].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const tagsFor = (direction: 1 | -1) =>
    ranked.filter(([, score]) => score * direction > 0).map(([tag]) => tag);

  return { liked: tagsFor(1), disliked: tagsFor(-1) };
}

export function rate(
  s: Preferences,
  id: string,
  value: Rating | null,
  at = Date.now(),
): Preferences {
  const ratings = { ...s.ratings };
  if (value === null) {
    delete ratings[id];
  } else {
    ratings[id] = { value, at };
  }

  return { ...s, ratings };
}

function rejectedFamilies(
  cards: Pick<DiscoveryCard, "id" | "family">[],
  ratings: Preferences["ratings"],
) {
  const rejected = new Set<string>();
  for (const { id, family } of cards) {
    if (family && ratings[id]?.value === -1) rejected.add(family);
  }
  return rejected;
}

export function discoveryChoices(
  deck: DiscoveryCard[],
  ratings: Preferences["ratings"],
) {
  const rejected = rejectedFamilies(deck, ratings);
  return deck.filter(
    ({ id, family }) => !(id in ratings) && (!family || !rejected.has(family)),
  );
}

const discoveryLookahead = 16;

export function nextDiscoveryChoice(
  s: Preferences,
  deck: DiscoveryCard[],
  choices: DiscoveryCard[],
  id: ActivityId,
) {
  if (!choices.length) return { next: undefined, anchor: undefined };

  const recent = new Set(s.history.map((entry) => entry.id));
  recent.add(id);
  const anchorIndex = deck.findIndex((a) => a.id === s.discoveryAnchor);
  const start =
    anchorIndex < 0 ? deck.findIndex((a) => a.id === id) + 1 : anchorIndex;
  const eligible = new Set(choices);
  const isUpcoming = (a: DiscoveryCard) => eligible.has(a) && !recent.has(a.id);
  const rotation = [...deck.slice(start), ...deck.slice(0, start)];
  const first = rotation.findIndex(isUpcoming);
  // Keep the window fixed while cards jump ahead, so a lower-ranked card still comes up.
  const upcoming =
    first < 0
      ? []
      : rotation.slice(first, first + discoveryLookahead).filter(isUpcoming);

  // Keep the first unvisited card in the rotation when a stronger match jumps ahead.
  const anchor =
    upcoming[0] ??
    rotation.find((a) => eligible.has(a) && a.id !== id) ??
    choices[0];
  const signals = deck
    .map((source) => {
      const rating = s.ratings[source.id];
      const value = rating
        ? rating.value * ratingWeight
        : Number(source.id in s.savedAt);
      return { source, value };
    })
    .filter(({ value }) => value !== 0);

  let next = anchor;
  let best = -Infinity;
  for (const [position, candidate] of upcoming.entries()) {
    let interest = 0;
    for (const { source, value } of signals) {
      if (candidate === source) continue;

      const match = matchInterests(candidate, source);
      const similarity =
        match?.strength ??
        Number(
          candidate.categories.some((category) =>
            source.categories.includes(category),
          ),
        ) * 0.06;
      interest += similarity * value;
    }

    // Bound the boost so even strongly matched hobbies leave room for exploration.
    const score =
      ((discoveryLookahead / 2) * interest) / (1 + Math.abs(interest)) -
      position;
    if (score > best) {
      next = candidate;
      best = score;
    }
  }
  return { next, anchor: anchor.id };
}

/**
 * Advances the saved cursor only if the action targets the current card.
 * Omitting the rating advances to the next card without rating the current one.
 */
export function advance(
  s: Preferences,
  id: ActivityId,
  deck: DiscoveryCard[],
  value?: Rating,
): Preferences {
  const eligible = discoveryChoices(deck, s.ratings);
  const current = eligible.find((item) => item.id === s.cursor) ?? eligible[0];
  if (current?.id !== id) return s;

  const updated = value === undefined ? s : rate(s, id, value);
  const entry = {
    id,
    discoveryAnchor: s.discoveryAnchor,
    rating:
      value === undefined
        ? undefined
        : { before: s.ratings[id], applied: updated.ratings[id] },
  };

  const choices =
    value === undefined ? eligible : discoveryChoices(deck, updated.ratings);
  const { next, anchor } = nextDiscoveryChoice(updated, deck, choices, id);
  return {
    ...updated,
    cursor: next?.id ?? id,
    discoveryAnchor: anchor,
    history: [...s.history.slice(1 - historyLimit), entry],
  };
}

export function rewind(s: Preferences, deck: DiscoveryCard[]): Preferences {
  for (let i = s.history.length - 1; i >= 0; i--) {
    const entry = s.history[i];
    const current = s.ratings[entry.id];
    const change = entry.rating;
    // Keep any rating that was edited after this discovery action.
    const restored =
      current &&
      change &&
      current.value === change.applied.value &&
      current.at === change.applied.at
        ? rate(s, entry.id, change.before?.value ?? null, change.before?.at)
        : s;
    if (
      discoveryChoices(deck, restored.ratings).some(({ id }) => id === entry.id)
    ) {
      return {
        ...restored,
        cursor: entry.id,
        discoveryAnchor: entry.discoveryAnchor,
        history: s.history.slice(0, i),
      };
    }
  }
  return s;
}

/**
 * The first tag names the main practice. A single incidental detail is too
 * weak a link by itself, but two shared secondary tags can explain a match.
 */
function matchInterests(
  candidate: RecommendationCandidate,
  source: RecommendationCandidate,
) {
  const shared = source.tags.filter((tag) => candidate.tags.includes(tag));
  const primaryMatches =
    Number(shared.includes(source.tags[0])) +
    Number(shared.includes(candidate.tags[0]));

  if (primaryMatches === 0 && shared.length < 2) return null;

  // Normalize for tag count so a more heavily tagged hobby has no automatic advantage.
  const strength =
    (shared.length + primaryMatches) /
    (source.tags.length + candidate.tags.length);
  return { strength, shared };
}

/** Rank unseen hobbies and keep the evidence from the strongest positive match. */
export function recommendations(
  s: Preferences,
  activities: RecommendationCandidate[],
  scope: "saved" | "liked",
) {
  const signals = activities
    .map((source) => {
      const rating = (s.ratings[source.id]?.value ?? 0) * ratingWeight;
      const included = scope === "saved" ? source.id in s.savedAt : rating > 0;
      return { source, value: included ? rating || 1 : Math.min(rating, 0) };
    })
    .filter(({ value }) => value !== 0);

  if (!signals.some(({ value }) => value > 0)) return [];
  const rejected = rejectedFamilies(activities, s.ratings);

  const ranked = activities
    .flatMap((a) => {
      if (a.id in s.ratings || a.id in s.savedAt) return [];
      if (a.family && rejected.has(a.family)) return [];

      let score = 0;
      let best = 0;
      let reason:
        | { sourceId: ActivityId; tags: RecommendationCandidate["tags"] }
        | undefined;

      for (const { source, value } of signals) {
        const match = matchInterests(a, source);
        if (!match) continue;

        const contribution = match.strength * value;
        score += contribution;
        if (contribution > best) {
          best = contribution;
          reason = { sourceId: source.id, tags: match.shared };
        }
      }

      return reason && score > 0 ? [{ a, score, reason }] : [];
    })
    .sort((left, right) => right.score - left.score);

  // Give the best matches for different interests room in the same shortlist.
  const matchesPerSource = new Map<ActivityId, number>();
  for (const pick of ranked) {
    const position = (matchesPerSource.get(pick.reason.sourceId) ?? 0) + 1;
    matchesPerSource.set(pick.reason.sourceId, position);
    pick.score /= position;
  }
  const families = new Set<string>();
  return ranked
    .sort((left, right) => right.score - left.score)
    .filter(({ a }) => {
      if (!a.family) return true;
      if (families.has(a.family)) return false;
      families.add(a.family);
      return true;
    })
    .slice(0, 4);
}
