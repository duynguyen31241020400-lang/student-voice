/** Simple word-level diff for preview */
export function wordDiff(
  oldText: string,
  newText: string,
): { type: "same" | "add" | "remove"; text: string }[] {
  const oldWords = oldText.split(/(\s+)/);
  const newWords = newText.split(/(\s+)/);
  const result: { type: "same" | "add" | "remove"; text: string }[] = [];

  let i = 0;
  let j = 0;
  while (i < oldWords.length || j < newWords.length) {
    if (i >= oldWords.length) {
      result.push({ type: "add", text: newWords[j++] });
      continue;
    }
    if (j >= newWords.length) {
      result.push({ type: "remove", text: oldWords[i++] });
      continue;
    }
    if (oldWords[i] === newWords[j]) {
      result.push({ type: "same", text: oldWords[i++] });
      j++;
    } else {
      const lookAhead = newWords.slice(j, j + 3).join("");
      const lookBack = oldWords.slice(i, i + 3).join("");
      if (lookAhead.includes(oldWords[i]) || lookBack.includes(newWords[j])) {
        result.push({ type: "remove", text: oldWords[i++] });
      } else {
        result.push({ type: "add", text: newWords[j++] });
      }
    }
  }
  return result;
}
