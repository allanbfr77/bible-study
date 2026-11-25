export const BRACKET_NOTE =
  'Trecho entre colchetes: ausente em alguns dos manuscritos mais antigos do Novo Testamento. A ARA o mantém entre colchetes.';
export const BRACKET_NOTE_ID = 'bracket-note';

export function splitBrackets(text: string): Array<{ text: string; bracketed: boolean }> {
  const parts: Array<{ text: string; bracketed: boolean }> = [];
  const re = /\[[^\]]*\]/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index), bracketed: false });
    parts.push({ text: m[0], bracketed: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), bracketed: false });
  return parts.length ? parts : [{ text, bracketed: false }];
}

export function VerseText({ text }: { text: string }) {
  return (
    <>
      {splitBrackets(text).map((p, i) =>
        p.bracketed ? (
          <span key={i} className="bracketed" title={BRACKET_NOTE} aria-describedby={BRACKET_NOTE_ID} tabIndex={0}>
            {p.text}
          </span>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}
