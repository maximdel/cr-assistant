// lib/screenText.ts
// Text read from an in-match screenshot (iOS "Extract Text from Image") -> guesses for
// the opponent's name and clan. They're at the top left of the screen, so they come
// first in reading order; the rest (timer, elixir, card costs, your own name) is noise.
import { nameSimilarity, simplify } from '@/lib/names';

// lines that are never a name: numbers, timers, "x2", game UI words
const JUNK = /^[\d\s:.,x×%+\-/()]*$/i;
const UI_WORDS = [
  'time left',
  'elixir',
  'overtime',
  'sudden death',
  'tiebreaker',
  'vs',
  'ranked',
  'ladder',
  'trophy road',
  'path of legends',
  'king',
  'level',
  'lvl',
  'next',
  'emote',
];

// what the game shows under a player without a clan (English, French, Dutch, German, Spanish)
const NO_CLAN = ['noclan', 'pasdeclan', 'geenclan', 'keinclan', 'sinclan'];
const isNoClan = (line = '') => NO_CLAN.includes(simplify(line));

// noClan: the screen says they have no clan
export type Guess = { name: string; clan: string; noClan?: boolean };

export function readScreenText(text: string, ignore: string[] = []) {
  const [myName, myClan] = ignore;
  const isMine = (line: string, mine?: string) => !!mine && nameSimilarity(line, mine) >= 0.9;

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .filter((l) => !JUNK.test(l))
    .filter((l) => !UI_WORDS.some((w) => simplify(l) === simplify(w) || l.toLowerCase().startsWith(`${w} `)))
    // your own name can be on screen too, with your clan right under it. Your clan alone
    // is kept: a clanmate (friendly battle) has the same clan
    .filter((l, i, all) => !isMine(l, myName) && !(isMine(l, myClan) && isMine(all[i - 1] ?? '', myName)));

  // most likely first: name + clan on the first two lines
  const [a, b, c] = lines;
  const guesses: Guess[] = [];
  if (a && isNoClan(b)) {
    guesses.push({ name: a, clan: '', noClan: true });
  } else {
    if (a) guesses.push({ name: a, clan: b ?? '' });
    if (a && b) guesses.push({ name: a, clan: '' }); // no clan, b was something else
    if (b && c) guesses.push(isNoClan(c) ? { name: b, clan: '', noClan: true } : { name: b, clan: c }); // something above the name was read too
    // iOS sometimes reads the name and the clan as one line ("MatHieu ! Arrakis 3!"):
    // also try that line split into name + clan at each space
    if (a) guesses.push(...splitLine(a));
  }

  return { lines, guesses };
}

// "MatHieu ! Arrakis 3!" -> MatHieu / ! Arrakis 3!, MatHieu ! / Arrakis 3!, ... (at most 4)
function splitLine(line: string): Guess[] {
  const words = line.split(/\s+/);
  return words.slice(1, 5).map((_, i) => ({
    name: words.slice(0, i + 1).join(' '),
    clan: words.slice(i + 1).join(' '),
  }));
}
