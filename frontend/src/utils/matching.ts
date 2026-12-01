import type { SkillListing, User } from '../types/api';

export interface SkillMatchInfo {
  score: number;
  isMutualSwap: boolean;
  wantedByMentor?: string;
  badgeLabel?: string;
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
 * Computes transparent HCI match compatibility between the signed-in user
 * and a mentor's skill listing using real PostgreSQL profile data.
 */
export function computeSkillMatch(
  skill: SkillListing,
  user: User | null,
  commPrefs: string[] = [],
): SkillMatchInfo | null {
  if (!user || skill.mentorId === user.id) return null;

  let score = 62;
  const reasons: string[] = [];

  // 1. Does this listing match a skill the user wants to learn?
  const matchesLearnGoal = user.learnSkills.find(
    (goal) => fuzzyIncludes(skill.title, goal) || fuzzyIncludes(skill.category, goal),
  );
  if (matchesLearnGoal) {
    score += 18;
    reasons.push(`Matches your ${matchesLearnGoal} goal`);
  }

  // 2. Mutual Swap Check: does this mentor want to learn a skill the user can teach?
  const mentorWants = skill.mentorLearnSkills ?? [];
  let wantedByMentor: string | undefined;
  for (const myTeach of user.teachSkills) {
    const hit = mentorWants.find((w) => fuzzyIncludes(w, myTeach));
    if (hit) {
      wantedByMentor = myTeach;
      break;
    }
  }

  const isMutualSwap = Boolean(wantedByMentor);
  if (wantedByMentor) {
    score += 16;
    reasons.unshift(`Wants to learn ${wantedByMentor}`);
  }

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

  const cappedScore = Math.min(99, score);

  let badgeLabel: string | undefined;
  if (isMutualSwap && wantedByMentor) {
    badgeLabel = `Mutual Swap · Wants ${wantedByMentor}`;
  } else if (matchesLearnGoal) {
    badgeLabel = `${cappedScore}% Match · ${matchesLearnGoal}`;
  } else if (sharedA11y) {
    badgeLabel = `Inclusive Match · ${sharedA11y}`;
  }

  return {
    score: cappedScore,
    isMutualSwap,
    wantedByMentor,
    badgeLabel,
    reasons,
  };
}
