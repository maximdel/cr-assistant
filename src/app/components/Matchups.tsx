'use client';

import { deckArchetype } from '@/lib/archetype';
import type { WinLoss as WinLossRate } from '@/lib/stats';
import type { CardInfo } from '@/types/battle';
import type { Encounter } from '@/types/encounter';
import { useEffect, useState } from 'react';
import DeckDisplay from './DeckDisplay';
import MatchList from './MatchList';
import { Card, EmptyState, SectionTitle, Spinner } from './ui';

type WinLoss = { wins: number; losses: number; draws: number };
type MatchupData = {
  type: (WinLossRate & { name: string }) | null;
  total: number;
  bySimilarity: { [shared: number]: WinLoss };
  myDecks: ({ cards: CardInfo[] } & WinLoss)[];
  matches: Encounter[];
};

const games = (r: WinLoss) => r.wins + r.losses + r.draws;
const winRate = (r: WinLoss) => Math.round((r.wins / Math.max(1, games(r))) * 100);

// Your saved results against decks sharing 6+ cards with `deck`
export default function Matchups({ myTag, deck }: { myTag: string; deck: CardInfo[] }) {
  const [data, setData] = useState<MatchupData | null>(null);
  const names = deck.map((c) => c.name).join(';');
  const type = deckArchetype(deck);

  useEffect(() => {
    let cancelled = false;
    fetch(
      `/api/matchups?myTag=${encodeURIComponent(myTag)}&deck=${encodeURIComponent(names)}&type=${encodeURIComponent(type)}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => !cancelled && setData(d));
    return () => {
      cancelled = true;
      setData(null);
    };
  }, [myTag, names, type]);

  return (
    <Card className="space-y-4">
      <SectionTitle>How you do against this deck</SectionTitle>

      {/* against the deck type: more games than against this exact deck */}
      {data?.type && (
        <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg bg-surface-2 px-3 py-2">
          <p className="text-sm">
            Against all <span className="font-semibold text-accent">{data.type.name}</span> decks
          </p>
          {data.type.games ? (
            <p className={`text-sm ${data.type.enough ? '' : 'text-muted'}`}>
              <span className="font-semibold text-win">{data.type.wins}W</span>{' '}
              <span className="font-semibold text-loss">{data.type.losses}L</span> · {data.type.rate}% (
              {data.type.games} games{data.type.enough ? '' : ', too few to say much'})
            </p>
          ) : (
            <p className="text-sm text-muted">not met yet</p>
          )}
        </div>
      )}

      {!data ? (
        <Spinner />
      ) : data.total === 0 ? (
        <EmptyState>
          No saved matches against a deck like this yet (6+ shared cards).
          <br />
          Keep sync on and this fills up as you play.
        </EmptyState>
      ) : (
        <>
          {/* record per similarity level */}
          <div className="grid grid-cols-3 gap-2">
            {[8, 7, 6].map((shared) => {
              const r = data.bySimilarity[shared];
              return (
                <div key={shared} className="rounded-lg bg-surface-2 p-3">
                  <p className="text-xs text-muted">
                    {shared === 8 ? 'Exact deck' : `${shared}/8 cards`}
                  </p>
                  {games(r) ? (
                    <>
                      <p className="text-lg font-bold">
                        <span className="text-win">{r.wins}W</span>{' '}
                        <span className="text-loss">{r.losses}L</span>
                      </p>
                      <p className="text-xs text-muted">{winRate(r)}% win rate</p>
                    </>
                  ) : (
                    <p className="text-lg font-bold text-muted">-</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* your decks against it */}
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-muted">Your decks against it</p>
            <ul className="space-y-2">
              {data.myDecks.map((d, i) => (
                <li key={i} className="flex flex-wrap items-center gap-3">
                  <DeckDisplay cards={d.cards} size="xs" />
                  <span className="text-sm font-medium text-accent">{deckArchetype(d.cards)}</span>
                  <span className="text-sm">
                    <span className="font-semibold text-win">{d.wins}W</span> /{' '}
                    <span className="font-semibold text-loss">{d.losses}L</span>
                    <span className="text-muted"> · {winRate(d)}%</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-muted">Matches</p>
            <MatchList matches={data.matches} />
          </div>
        </>
      )}
    </Card>
  );
}
