// lib/matchFacts.ts
// The facts the stats are built on, worked out from a saved battle. They're stored on each
// match (Encounter), so the stats don't have to re-read every full battle.
// Changed a rule here (or in lib/archetype.ts)? Bump FACTS_VERSION: every match is
// recalculated from its saved battle the next time facts are checked.
import { deckArchetype } from '@/lib/archetype';
import { cardLevel } from '@/lib/deck';
import { prisma } from '@/lib/prisma';
import { record } from '@/lib/stats';
import type { BattleLogEntry, CardInfo } from '@/types/battle';

export const FACTS_VERSION = 1;

const averageLevel = (cards: CardInfo[]) => {
  const levels = cards.map(cardLevel).filter((l) => l != null);
  return levels.length ? levels.reduce((a, b) => a + b, 0) / levels.length : null;
};

export function matchFacts(b: BattleLogEntry) {
  const [me, opp] = [b.team[0], b.opponent[0]];
  return {
    factsVersion: FACTS_VERSION,
    myArchetype: deckArchetype(me.cards),
    opponentArchetype: deckArchetype(opp.cards),
    myLevel: averageLevel(me.cards),
    opponentLevel: averageLevel(opp.cards),
    myElixirLeaked: me.elixirLeaked ?? null,
    opponentElixirLeaked: opp.elixirLeaked ?? null,
    league: b.leagueNumber ?? null,
  };
}

// Fill in facts for matches saved before them, or with an older version of the rules
export async function fillMissingFacts() {
  const stale = await prisma.encounter.findMany({
    where: { factsVersion: { lt: FACTS_VERSION } },
    select: { id: true, raw: true },
  });
  // one transaction: a few writes would otherwise each lock the database
  await prisma.$transaction(
    stale.map((e) =>
      prisma.encounter.update({
        where: { id: e.id },
        data: matchFacts(e.raw as unknown as BattleLogEntry),
      })
    )
  );
  return stale.length;
}

// Your record against one deck type ("Log Bait"). Opponents almost never repeat, so this
// says more than your record against the player.
export async function recordVsType(myTag: string, archetype: string) {
  const matches = await prisma.encounter.findMany({
    where: { myTag, opponentArchetype: archetype },
    select: { result: true },
  });
  return record(matches);
}
