import { wordDiff } from "../utils/diff";

interface Props {
  before: string;
  after: string;
}

export function DiffPreview({ before, after }: Props) {
  if (!after) return null;
  const parts = wordDiff(before, after);
  return (
    <div className="diff">
      {parts.map((p, i) => (
        <span key={i} className={p.type === "same" ? "" : p.type}>
          {p.text}
        </span>
      ))}
    </div>
  );
}
