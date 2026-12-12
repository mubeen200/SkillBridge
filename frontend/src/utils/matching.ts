import type { SkillListing, User } from '../types/api';

export type SkillMatchKind = 'mutual' | 'swap' | 'goal' | 'none';

export interface SkillMatchInfo {
  /** Ranking weight for sorting only. Never shown: it is not a probability. */
  score: number;
  kind: SkillMatchKind;
  /** Both sides want what the other teaches. */
  isMutualSwap: boolean;
  /** The mentor wants something you teach, so a swap can be proposed (one-way or mutual). */
  canSwap: boolean;
  /** Your skill the mentor wants to learn. */
  wantedByMentor?: string;
  /** Your learning goal this listing serves. */
  matchesGoal?: string;
  /** One quiet line explaining the match, e.g. "Wants your Python · swap possible". */
  hint?: string;
  reasons: string[];
}

function normalize(str: string): string {
  return str.trim().toLowerCase();
}

function fuzzyIncludes(a: string, b: string): boolean {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return false;
  return na.includes(nb) || nb.includes(na);
}

/**
 * Explains how a listing relates to the signed-in user. "Mutual" only when the
 * mentor wants something you teach AND the listing serves one of your goals;
 * when only the first holds, a swap is still possible but one-way.
 */
export function computeSkillMatch(
  skill: SkillListing,
  user: User | null,
  commPrefs: string[] = [],
): SkillMatchInfo | null {
  if (!user || skill.mentorId === user.id) return null;

  let score = 0;
  const reasons: string[] = [];

  // 1. Does this listing serve a skill the user wants to learn?
  const matchesGoal = user.learnSkills.find(
    (goal) => fuzzyIncludes(skill.title, goal) || fuzzyIncludes(skill.category, goal),
  );
  if (matchesGoal) {
    score += 18;
    reasons.push(`Teaches your ${matchesGoal} goal`);
  }

  // 2. Does the mentor want to learn a skill the user can teach?
  const mentorWants = skill.mentorLearnSkills ?? [];
  let wantedByMentor: string | undefined;
  for (const myTeach of user.teachSkills) {
    if (mentorWants.some((w) => fuzzyIncludes(w, myTeach))) {
      wantedByMentor = myTeach;
      break;
    }
  }
  const canSwap = Boolean(wantedByMentor);
  const isMutualSwap = canSwap && Boolean(matchesGoal);
  if (wantedByMentor) {
    score += 16;
    reasons.unshift(`Wants your ${wantedByMentor}`);
  }
  if (isMutualSwap) score += 20;

  // 3. Language match
  const sharedLang = skill.languages.find((l) =>
    user.languages.some((ul) => normalize(ul) === normalize(l)),
  );
  if (sharedLang) {
    score += 2;
    reasons.push(`Speaks ${sharedLang}`);
  }

  // 4. Accessibility / communication preference match
  const sharedA11y = skill.accessibilityTags.find((t) =>
    commPrefs.some((p) => normalize(p) === normalize(t)),
  );
  if (sharedA11y) {
    score += 2;
    reasons.push(sharedA11y);
  }

  const kind: SkillMatchKind = isMutualSwap ? 'mutual' : canSwap ? 'swap' : matchesGoal ? 'goal' : 'none';
  let hint: string | undefined;
  if (kind === 'mutual') hint = `Wants your ${wantedByMentor} · teaches your ${matchesGoal} goal`;
  else if (kind === 'swap') hint = `Wants your ${wantedByMentor} · swap possible`;
  else if (kind === 'goal') hint = `Teaches your ${matchesGoal} goal`;

  return { score, kind, isMutualSwap, canSwap, wantedByMentor, matchesGoal, hint, reasons };
}
