'use client';

import { timeAgo } from '@/lib/format';
import { MIN_GAMES, type Answer, type WinLoss } from '@/lib/stats';
import { useMyTag } from '@/lib/useMyTag';
import { useSync } from '@/lib/sync';
import type { CardInfo } from '@/types/battle';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLocalStorage } from 'usehooks-ts';
import { DailyChart, FormChart, RateRange } from '../components/charts';
import DeckDisplay from '../components/DeckDisplay';
import KeyQuestions from '../components/KeyQuestions';
import { Card, EmptyState, ErrorText, SectionTitle, Spinner } from '../components/ui';

type Deck = WinLoss & {
  key: string;
  name: string;
  cards: CardInfo[];
  lastPlayed: string;
  avgLeaked: number | null;
  toughest: (WinLoss & { name: string })[];
};
type Stats = {
  total: WinLoss;
  form: {
    rolling: { at: string; rate: number; games: number }[];
    days: (WinLoss & { day: string })[];
    window: number;
  };
  decks: Deck[];
  opponents: (WinLoss & { name: string; cost: number })[];
  questions: Answer[];
  firstMatch: string | null;
};

const PERIODS = [
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: 'all', label: 'Everything' },
];

export default function StatsPage() {
  const [myTag] = useMyTag();
  const { version } = useSync();
  // filters are remembered, so the page opens the way you left it
  const [period, setPeriod] = useLocalStorage('statsPeriod', 'all', { initializeWithValue: false });
  const [deck, setDeck] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAllTypes, setShowAllTypes] = useState(false);

  useEffect(() => {
    if (!myTag) return;
    let cancelled = false;
    const url = new URL('/api/stats', location.origin);
    url.searchParams.set('myTag', myTag);
    url.searchParams.set('period', period);
    if (deck) url.searchParams.set('deck', deck);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- keep the old numbers dimmed while loading
    setLoading(true);
    fetch(url)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || 'Could not load your stats');
        if (!cancelled) {
          setStats(data);
          setError('');
        }
      })
      .catch((e) => !cancelled && setError((e as Error).message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [myTag, period, deck, version]);

  if (!myTag) {
    return <EmptyState>Save your player tag (top right) to see your stats.</EmptyState>;
  }

  const selectedDeck = stats?.decks.find((d) => d.key === deck);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Stats</h1>
          {stats?.firstMatch && (
            <p className="text-sm text-muted">
              From your saved matches since {new Date(stats.firstMatch).toLocaleDateString()}
            </p>
          )}
        </div>
        {loading && <Spinner />}
      </div>

      {/* filters: one row, they scope everything below */}
      <div className="flex flex-wrap items-center gap-2">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            onClick={() => setPeriod(p.key)}
            className={`rounded-full border px-3 py-1 text-sm transition ${
              period === p.key ? 'border-primary/60 bg-primary/15 text-primary' : 'border-border text-muted hover:text-fg'
            }`}
          >
            {p.label}
          </button>
        ))}
        <select
          value={deck ?? ''}
          onChange={(e) => setDeck(e.target.value || null)}
          className="rounded-full border border-border bg-bg px-3 py-1 text-sm"
        >
          <option value="">All my decks</option>
          {stats?.decks.map((d) => (
            <option key={d.key} value={d.key}>
              {d.name} ({d.games})
            </option>
          ))}
        </select>
      </div>

      <ErrorText>{error}</ErrorText>
      {!stats && !error && <p className="text-sm text-muted">Loading…</p>}

      {stats && stats.total.games === 0 && <EmptyState>No saved matches in this period.</EmptyState>}

      {stats && stats.total.games > 0 && (
        <div className={`space-y-6 transition-opacity ${loading ? 'opacity-50' : ''}`}>
          {selectedDeck && (
            <Card>
              <SectionTitle>Only this deck</SectionTitle>
              <DeckDisplay cards={selectedDeck.cards} size="sm" />
            </Card>
          )}

          <KeyQuestions answers={stats.questions} />

          <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
            <Card className="flex flex-col justify-center">
              <p className="text-sm text-muted">Win rate</p>
              <p className="text-5xl font-bold">{stats.total.rate}%</p>
              <p className="mt-1 text-sm text-muted">
                {stats.total.wins}W {stats.total.losses}L · {stats.total.games} games
              </p>
              <p className="mt-2 text-xs text-muted">
                With this many games, your real win rate is likely between {stats.total.low}% and{' '}
                {stats.total.high}%.
              </p>
            </Card>
            <Card>
              <SectionTitle>Form · win rate over your last {stats.form.window} games</SectionTitle>
              <FormChart points={stats.form.rolling} average={stats.total.rate} window={stats.form.window} />
            </Card>
          </div>

          <Card>
            <SectionTitle>Games per day</SectionTitle>
            <DailyChart days={stats.form.days} />
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-xs text-muted">Show as a table</summary>
              <table className="mt-2 w-full text-left text-sm tabular-nums">
                <thead className="text-xs text-muted">
                  <tr>
                    <th className="py-1">Day</th>
                    <th>Wins</th>
                    <th>Losses</th>
                    <th>Win rate</th>
                  </tr>
                </thead>
                <tbody>
                  {[...stats.form.days].filter((d) => d.games).reverse().map((d) => (
                    <tr key={d.day} className="border-t border-border">
                      <td className="py-1">{new Date(d.day).toLocaleDateString()}</td>
                      <td>{d.wins}</td>
                      <td>{d.losses}</td>
                      <td>{d.rate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </Card>

          <section>
            <SectionTitle>Your decks</SectionTitle>
            <div className="grid gap-3 md:grid-cols-2">
              {stats.decks.map((d) => (
                <Card key={d.key} className={`space-y-3 p-4 ${d.enough ? '' : 'opacity-60'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-accent">{d.name}</p>
                      <p className="text-xs text-muted">
                        {d.wins}W {d.losses}L · last played {timeAgo(d.lastPlayed)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold">{d.rate}%</p>
                      <RateRange rate={d.rate} low={d.low} high={d.high} enough={d.enough} average={stats.total.rate} />
                    </div>
                  </div>
                  <DeckDisplay cards={d.cards} size="xs" />
                  <div className="text-xs text-muted">
                    {d.avgLeaked != null && <>Elixir leaked {d.avgLeaked.toFixed(1)} on average · </>}
                    {d.toughest.length ? (
                      <>
                        Toughest:{' '}
                        {d.toughest.map((t, i) => (
                          <span key={t.name}>
                            {i > 0 && ', '}
                            {t.name} {t.wins}-{t.losses}
                          </span>
                        ))}
                      </>
                    ) : (
                      'Too few games against any deck type yet'
                    )}
                  </div>
                  {!d.enough && <p className="text-xs text-muted">Fewer than {MIN_GAMES} games</p>}
                  {deck !== d.key && (
                    <button onClick={() => setDeck(d.key)} className="text-xs text-primary hover:underline">
                      Only this deck →
                    </button>
                  )}
                </Card>
              ))}
            </div>
          </section>

          <section>
            <SectionTitle>Against each deck type</SectionTitle>
            <Card className="p-0">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-2">Deck type</th>
                    <th className="px-2 py-2 text-right">Games</th>
                    <th className="px-2 py-2 text-right">W-L</th>
                    <th className="px-2 py-2 text-right">Win rate</th>
                    <th className="hidden px-4 py-2 sm:table-cell">
                      <span title="dot = win rate, bar = likely range, line = your average">Range</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stats.opponents.filter((o) => o.enough || showAllTypes).map((o) => (
                    <tr key={o.name} className={`border-t border-border ${o.enough ? '' : 'text-muted'}`}>
                      <td className="px-4 py-2 font-medium">{o.name}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{o.games}</td>
                      <td className="px-2 py-2 text-right tabular-nums">
                        {o.wins}-{o.losses}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">{o.rate}%</td>
                      <td className="hidden px-4 py-2 sm:table-cell">
                        <RateRange rate={o.rate} low={o.low} high={o.high} enough={o.enough} average={stats.total.rate} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {stats.opponents.some((o) => !o.enough) && (
                <button
                  onClick={() => setShowAllTypes(!showAllTypes)}
                  className="w-full border-t border-border py-2 text-xs text-primary hover:bg-surface-2"
                >
                  {showAllTypes
                    ? 'Hide deck types with few games'
                    : `Show ${stats.opponents.filter((o) => !o.enough).length} more deck types with fewer than ${MIN_GAMES} games`}
                </button>
              )}
              <p className="border-t border-border px-4 py-2 text-xs text-muted">
                Sorted by how many games each type costs you compared to your average. Greyed: fewer than{' '}
                {MIN_GAMES} games. Deck types are named by{' '}
                <Link href="https://github.com/maximdel/cr-assistant/blob/main/src/lib/archetype.ts" className="underline">
                  simple rules
                </Link>
                .
              </p>
            </Card>
          </section>
        </div>
      )}
    </div>
  );
}
