// lib/candidates.ts
import type { Candidate } from '@/types/search';

// One player clearly stands out (candidates sorted best first): show them straight away.
// Otherwise you pick from the list.
export function clearWinner(candidates: Candidate[]) {
  const [best, second] = candidates;
  return best && best.score >= 0.85 && (!second || best.score - second.score >= 0.25) ? best : null;
}
