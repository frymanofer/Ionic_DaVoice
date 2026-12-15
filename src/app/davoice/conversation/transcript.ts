// Text helpers: joining what the recognizer hears, and cutting the answer into sentences to speak.

const words = (text: string) => [...text.matchAll(/[\p{L}\p{N}]+/gu)].map((m) => ({ word: m[0].toLowerCase(), end: (m.index ?? 0) + m[0].length }));
const plain = (text: string) => words(text).map((w) => w.word).join(' ');

/** Android can send one sentence in pieces that overlap: joins them without repeating words. */
export function joinHeard(previous: string, current: string): string {
  const a = plain(previous);
  const b = plain(current);
  if (!a || b.startsWith(a)) return current.trim();
  if (!b || a.startsWith(b)) return previous.trim();
  const left = words(previous).map((w) => w.word);
  const right = words(current);
  for (let n = Math.min(left.length, right.length); n >= 2; n -= 1) {
    if (left.slice(-n).join(' ') === right.slice(0, n).map((w) => w.word).join(' ')) {
      return `${previous.trim().replace(/[.,;:!?…]+$/, '')}${current.slice(right[n - 1].end)}`;
    }
  }
  return b.length >= a.length ? current.trim() : previous.trim();
}

/** The finished sentences in `text`, and the rest. A period inside "3.5" or "davoice.io" does not end a sentence. */
export function takeSentences(text: string): { sentences: string[]; rest: string } {
  const sentences: string[] = [];
  let rest = text;
  let end: RegExpExecArray | null;
  while ((end = /[.!?…]+["'”)\]]*\s+/.exec(rest))) {
    sentences.push(rest.slice(0, end.index + end[0].length).trim());
    rest = rest.slice(end.index + end[0].length);
  }
  return { sentences, rest };
}

/** No markdown or emojis read aloud. */
export function speakable(text: string): string {
  return text.replace(/[*_#`~]/g, '').replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim();
}
