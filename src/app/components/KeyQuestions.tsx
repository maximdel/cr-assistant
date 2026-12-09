'use client';
// The key questions about your play, answered from your saved matches (lib/stats.ts).
import type { Answer } from '@/lib/stats';
import Link from 'next/link';
import { Card, SectionTitle } from './ui';

export default function KeyQuestions({
  answers,
  compact = false,
}: {
  answers: Answer[];
  compact?: boolean; // Home: no notes, with a link to the Stats page
}) {
  return (
    <Card>
      <SectionTitle
        right={
          compact && (
            <Link href="/stats" className="text-xs text-primary hover:underline">
              All stats →
            </Link>
          )
        }
      >
        Key questions
      </SectionTitle>
      <ul className={`grid gap-x-6 ${compact ? 'gap-y-3 md:grid-cols-2' : 'gap-y-4 md:grid-cols-2'}`}>
        {answers.map((a) => (
          <li key={a.question} className={a.enough ? '' : 'opacity-60'}>
            <p className="text-sm font-medium">{a.question}</p>
            <p className="text-sm text-fg/90">{a.answer}</p>
            {!compact && (a.note || !a.enough) && (
              <p className="text-xs text-muted">
                {a.enough ? a.note : `Not enough games yet${a.note ? ` · ${a.note}` : ''}`}
              </p>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
