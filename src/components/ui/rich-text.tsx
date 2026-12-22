/** Renders the small text format used in settings: "## heading", "- list item", blank line = paragraph. */
export function RichText({ text }: { text: string }) {
  return (
    <div className="space-y-4 text-[17px] leading-relaxed text-ink/80">
      {text.split(/\n{2,}|\n(?=## )/).map((b) => b.trim()).filter(Boolean).flatMap((block, i) => {
        const [first, ...rest] = block.split("\n");
        const heading = first.startsWith("## ") ? <h2 key={`${i}h`} className="pt-5 text-2xl font-semibold text-ink">{first.slice(3)}</h2> : null;
        const lines = heading ? rest : [first, ...rest];
        if (!lines.length) return [heading];
        const body = lines.every((l) => l.startsWith("- "))
          ? <ul key={i} className="list-disc space-y-1.5 pl-5">{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>
          : <p key={i} className="whitespace-pre-line">{lines.join("\n")}</p>;
        return [heading, body];
      })}
    </div>
  );
}
