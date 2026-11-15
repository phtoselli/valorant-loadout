/**
 * Ability descriptions use the client's inline markup: <whitebold>…</>, <debuffred>…</>, <teal>…</>.
 * Render those as styled spans instead of leaking raw tags.
 */
export function RichText({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  const re = /<(\w+)>(.*?)<\/>/gs;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(<span key={i++} className={`rt-${m[1]}`}>{m[2]}</span>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  // drop any stray, unpaired tags
  return <>{parts.map((p) => (typeof p === 'string' ? p.replace(/<\/?\w*>/g, '') : p))}</>;
}
