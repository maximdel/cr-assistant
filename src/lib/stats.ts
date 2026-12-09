// lib/stats.ts
// Everything on the Stats page, worked out from your saved matches (plain functions,
// no database: the API route loads the matches and passes them in).
// Every win rate comes with its number of games and a 95% range, so a "100%" from one
// game never looks like a finding.
import { deckKey } from '@/lib/deck';
import type { CardInfo } from '@/types/battle';

export const MIN_GAMES = 5; // fewer games than this: shown, but marked "too few games"
const SESSION_GAP = 30 * 60_000; // a longer break starts a new session

export type StatsMatch = {
  playedAt: Date;
  result: string; // win | loss | draw
  myDeck: CardInfo[];
  opponentDeck: CardInfo[];
  myArchetype: string | null;
  opponentArchetype: string | null;
  myLevel: number | null;
  opponentLevel: number | null;
  myElixirLeaked: number | null;
  sessionGame: number; // 1 = first game after a break
};

export type WinLoss = {
  games: number;
  wins: number;
  losses: number;
  rate: number; // 0-100, draws count as not won
  low: number; // 95% range of the "real" win rate (Wilson interval)
  high: number;
  enough: boolean; // at least MIN_GAMES
};

export function record(matches: { result: string }[]): WinLoss {
  const games = matches.length;
  const wins = matches.filter((m) => m.result === 'win').length;
  const losses = matches.filter((m) => m.result === 'loss').length;
  const [low, high] = wilson(wins, games);
  return {
    games,
    wins,
    losses,
    rate: games ? Math.round((100 * wins) / games) : 0,
    low: Math.round(100 * low),
    high: Math.round(100 * high),
    enough: games >= MIN_GAMES,
  };
}

function wilson(wins: number, games: number): [number, number] {
  if (!games) return [0, 1];
  const z = 1.96;
  const p = wins / games;
  const center = (p + (z * z) / (2 * games)) / (1 + (z * z) / games);
  const margin =
    (z * Math.sqrt((p * (1 - p)) / games + (z * z) / (4 * games * games))) / (1 + (z * z) / games);
  return [Math.max(0, center - margin), Math.min(1, center + margin)];
}

function groupBy<T>(items: T[], key: (item: T) => string | null) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    if (k == null) continue;
    groups.set(k, [...(groups.get(k) ?? []), item]);
  }
  return groups;
}

// Game number within its session, from matches sorted oldest first
export function numberSessions<T extends { playedAt: Date }>(sorted: T[]) {
  let n = 0;
  return sorted.map((m, i) => {
    const gap = i ? m.playedAt.getTime() - sorted[i - 1].playedAt.getTime() : Infinity;
    n = gap < SESSION_GAP ? n + 1 : 1;
    return { ...m, sessionGame: n };
  });
}

const cardName = (c: CardInfo) =>
  c.evolutionLevel === 1 ? `Evo ${c.name}` : c.evolutionLevel === 2 ? `Hero ${c.name}` : c.name;

// --- Form: rolling win rate and games per day -------------------------------------------

export function form(matches: StatsMatch[], window = 20) {
  // the line starts once it covers 10 games: a win rate over 1 or 2 games is just noise
  const start = Math.min(10, window, matches.length) - 1;
  const rolling = matches.slice(Math.max(0, start)).map((m, j) => {
    const i = j + Math.max(0, start);
    const last = matches.slice(Math.max(0, i - window + 1), i + 1);
    return { at: m.playedAt.toISOString(), rate: record(last).rate, games: last.length };
  });
  // every day from the first match to the last, days without games included, so the
  // chart's time axis is honest
  const byDay = groupBy(matches, (m) => m.playedAt.toISOString().slice(0, 10));
  const days: (WinLoss & { day: string })[] = [];
  if (matches.length) {
    const end = matches.at(-1)!.playedAt.toISOString().slice(0, 10);
    for (let d = new Date(matches[0].playedAt.toISOString().slice(0, 10)); ; d.setUTCDate(d.getUTCDate() + 1)) {
      const day = d.toISOString().slice(0, 10);
      days.push({ day, ...record(byDay.get(day) ?? []) });
      if (day >= end) break;
    }
  }
  return { rolling, days, window };
}

// --- Your decks --------------------------------------------------------------------------

export function myDecks(matches: StatsMatch[]) {
  return [...groupBy(matches, (m) => deckKey(m.myDeck)).entries()]
    .map(([key, ms]) => {
      const leaked = ms.map((m) => m.myElixirLeaked).filter((x) => x != null);
      return {
        key,
        name: ms[0].myArchetype ?? 'Deck',
        cards: ms.at(-1)!.myDeck, // as last played (evolution slots)
        lastPlayed: ms.at(-1)!.playedAt.toISOString(),
        ...record(ms),
        avgLeaked: leaked.length ? leaked.reduce((a, b) => a + b, 0) / leaked.length : null,
        // deck types this deck does worse against than usual (cost > 0), with 3+ games
        toughest: opponentTypes(ms).filter((t) => t.games >= 3 && t.cost > 0).slice(0, 3),
      };
    })
    .sort((a, b) => b.games - a.games);
}

// --- Against each deck type: sorted by how many games it costs you ----------------------

export function opponentTypes(matches: StatsMatch[]) {
  const baseline = record(matches).rate / 100;
  return [...groupBy(matches, (m) => m.opponentArchetype).entries()]
    .map(([name, ms]) => {
      const r = record(ms);
      // games lost compared to your usual win rate: what this deck type costs you
      return { name, ...r, cost: Math.round((baseline * r.games - r.wins) * 10) / 10 };
    })
    // enough games first: 2 losses out of 2 shouldn't outrank 11 out of 28
    .sort((a, b) => Number(b.enough) - Number(a.enough) || b.cost - a.cost || b.games - a.games);
}

// --- Key questions, answered from your data -----------------------------------------------

export type Answer = { question: string; answer: string; note?: string; enough: boolean };

const pct = (r: WinLoss) => `${r.rate}% (${r.games} game${r.games === 1 ? '' : 's'})`;

export function keyQuestions(matches: StatsMatch[], allDecks: StatsMatch[] = matches): Answer[] {
  const overall = record(matches);
  const answers: Answer[] = [];

  // 1. decks (over every deck, even when the page is filtered on one)
  const decks = myDecks(allDecks).filter((d) => d.enough);
  answers.push({
    question: 'Which of your decks works best?',
    answer: decks.length
      ? decks
          .slice(0, 3)
          .sort((a, b) => b.rate - a.rate)
          .map((d) => `${d.name} ${pct(d)}`)
          .join(' · ')
      : `No deck with ${MIN_GAMES}+ games yet`,
    note: decks.length === 1 ? `your only deck with ${MIN_GAMES}+ games` : undefined,
    enough: decks.length > 0,
  });

  // 2. cards that beat you
  const cards = [
    ...groupBy(
      matches.flatMap((m) => m.opponentDeck.map((c) => ({ ...m, card: cardName(c) }))),
      (x) => x.card
    ).entries(),
  ]
    .map(([name, ms]) => ({ name, ...record(ms) }))
    .filter((c) => c.games >= 8 && c.rate < overall.rate)
    .sort((a, b) => a.rate - b.rate);
  answers.push({
    question: 'Which cards beat you?',
    answer: cards.length
      ? cards
          .slice(0, 3)
          .map((c) => `${c.name} ${pct(c)}`)
          .join(' · ')
      : 'No card stands out yet',
    note: `against your ${overall.rate}% average, cards seen in 8+ games`,
    enough: cards.length > 0,
  });

  // 3. card levels
  const levelGroups = groupBy(matches, (m) => {
    if (m.myLevel == null || m.opponentLevel == null) return null;
    const d = m.myLevel - m.opponentLevel;
    return d >= 0.5 ? 'ahead' : d <= -0.5 ? 'behind' : 'even';
  });
  const lv = (k: string) => record(levelGroups.get(k) ?? []);
  answers.push({
    question: 'Do card levels matter?',
    answer: `Ahead ${pct(lv('ahead'))} · even ${pct(lv('even'))} · behind ${pct(lv('behind'))}`,
    note: 'your average card level vs theirs, half a level or more counts',
    enough: lv('ahead').enough || lv('behind').enough,
  });

  // 4. sessions
  const early = record(matches.filter((m) => m.sessionGame <= 6));
  const late = record(matches.filter((m) => m.sessionGame > 6));
  answers.push({
    question: 'Do long sessions hurt?',
    answer: `Games 1–6 of a session ${pct(early)} · game 7 and later ${pct(late)}`,
    note: 'a break of 30 min or more starts a new session',
    enough: late.enough,
  });

  // 5. elixir leaked
  const avgLeak = (result: string) => {
    const xs = matches
      .filter((m) => m.result === result)
      .map((m) => m.myElixirLeaked)
      .filter((x) => x != null);
    return xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : '–';
  };
  answers.push({
    question: 'How much elixir do you leak?',
    answer: `${avgLeak('win')} on average in wins · ${avgLeak('loss')} in losses`,
    note: 'partly because losing games drag on: a signal, not proof',
    enough: overall.wins > 0 && overall.losses > 0,
  });

  // 6. most common opponent
  const common = opponentTypes(matches).sort((a, b) => b.games - a.games)[0];
  answers.push({
    question: 'What do you face most?',
    answer: common ? `${common.name}: you win ${pct(common)}` : 'Nothing yet',
    note: common ? `${Math.round((100 * common.games) / matches.length)}% of your games` : undefined,
    enough: !!common?.enough,
  });

  return answers;
}
