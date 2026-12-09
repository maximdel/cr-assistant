// GET ?myTag=#TAG[&period=7d|30d|all][&deck=<deck key>]: everything on the Stats page
import { normalizeTag } from '@/lib/clashApi';
import { fillMissingFacts } from '@/lib/matchFacts';
import { prisma } from '@/lib/prisma';
import {
  form,
  keyQuestions,
  myDecks,
  numberSessions,
  opponentTypes,
  record,
  type StatsMatch,
} from '@/lib/stats';
import { deckKey } from '@/lib/deck';
import type { CardInfo } from '@/types/battle';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const PERIODS: Record<string, number> = { '7d': 7, '30d': 30 };

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const myTag = searchParams.get('myTag');
  if (!myTag) return NextResponse.json({ error: 'myTag required' }, { status: 400 });
  const period = searchParams.get('period') ?? 'all';
  const deck = searchParams.get('deck');

  await fillMissingFacts();
  const rows = await prisma.encounter.findMany({
    where: { myTag: normalizeTag(myTag) },
    orderBy: { playedAt: 'asc' },
    select: {
      playedAt: true,
      result: true,
      myDeck: true,
      opponentDeck: true,
      myArchetype: true,
      opponentArchetype: true,
      myLevel: true,
      opponentLevel: true,
      myElixirLeaked: true,
    },
  });

  // sessions over every match, so a period that starts mid-session still counts right
  const all: StatsMatch[] = numberSessions(
    rows.map((r) => ({
      ...r,
      myDeck: r.myDeck as unknown as CardInfo[],
      opponentDeck: r.opponentDeck as unknown as CardInfo[],
    }))
  );
  const since = PERIODS[period] ? Date.now() - PERIODS[period] * 86400_000 : 0;
  const inPeriod = all.filter((m) => m.playedAt.getTime() >= since);
  const matches = deck ? inPeriod.filter((m) => deckKey(m.myDeck) === deck) : inPeriod;

  return NextResponse.json({
    total: record(matches),
    form: form(matches),
    decks: myDecks(inPeriod), // every deck of the period, also when filtered on one
    opponents: opponentTypes(matches),
    questions: keyQuestions(matches, inPeriod),
    firstMatch: all[0]?.playedAt ?? null,
  });
}
