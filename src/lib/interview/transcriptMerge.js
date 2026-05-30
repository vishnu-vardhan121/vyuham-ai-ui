/**
 * Merge Gemini Live transcription chunks without syllable-split spacing
 * (e.g. "comp" + "uter" -> "computer", not "comp uter").
 */

export function cleanTranscriptText(value = "") {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

export function mergeStreamingTranscript(previous = "", incoming = "") {
  const prev = cleanTranscriptText(previous);
  const next = cleanTranscriptText(incoming);
  if (!next) return prev;
  if (!prev) return next;

  if (next === prev) return prev;
  if (next.startsWith(prev)) return next;
  if (prev.startsWith(next)) return prev;

  const prevLower = prev.toLowerCase();
  const nextLower = next.toLowerCase();
  if (prevLower.endsWith(nextLower)) return prev;
  if (nextLower.startsWith(prevLower)) return next;

  if (/^\s/.test(incoming)) {
    return `${prev}${incoming}`;
  }

  const maxOverlap = Math.min(prev.length, next.length, 48);
  for (let size = maxOverlap; size > 0; size -= 1) {
    if (prev.slice(-size).toLowerCase() === next.slice(0, size).toLowerCase()) {
      return prev + next.slice(size);
    }
  }

  if (next.length <= 5 && !/\s/.test(next)) {
    return prev + next;
  }

  return `${prev} ${next}`;
}
