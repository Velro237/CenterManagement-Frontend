import { NOUNS, type Noun } from '@/content/nouns';

/** Fisher–Yates shuffle with an injectable random source (tests pass a seeded one). */
export function shuffle<T>(items: readonly T[], rnd: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Deterministic PRNG (mulberry32) for reproducible rounds. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function nounRound(n: number, rnd?: () => number): Noun[] {
  return shuffle(NOUNS, rnd).slice(0, n);
}

/** German-aware normalisation for typed answers. */
export function norm(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[.,!?;:«»"„“]/g, '')
    .replace(/\s+/g, ' ');
}

/** Word-by-word comparison for dictation: case and punctuation are ignored, umlauts are not. */
export function dictationDiff(expected: string, typed: string): { word: string; ok: boolean }[] {
  const exp = norm(expected).split(' ').filter(Boolean);
  const got = norm(typed).split(' ').filter(Boolean);
  return exp.map((w, i) => ({ word: expected.replace(/[.,!?]/g, '').split(/\s+/)[i] ?? w, ok: got[i] === w }));
}

export function sentenceCorrect(order: string[], target: string[]): boolean {
  return order.join(' ') === target.join(' ');
}

/** Points shown to the student; the server stores score/max. */
export function stars(score: number, max: number): 0 | 1 | 2 | 3 {
  const r = max ? score / max : 0;
  return r >= 0.9 ? 3 : r >= 0.7 ? 2 : r >= 0.5 ? 1 : 0;
}
