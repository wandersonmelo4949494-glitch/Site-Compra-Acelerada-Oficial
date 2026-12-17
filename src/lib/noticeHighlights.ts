export interface NoticeSegment {
  text: string;
  highlighted: boolean;
}

/** Pair asterisks without changing stored content or interpreting HTML. */
export function noticeHighlights(message: string): NoticeSegment[] {
  const segments: NoticeSegment[] = [];
  const pattern = /\*([^*]+)\*/g;
  let cursor = 0;
  for (const match of message.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > cursor) segments.push({ text: message.slice(cursor, index), highlighted: false });
    segments.push({ text: match[1], highlighted: true });
    cursor = index + match[0].length;
  }
  if (cursor < message.length) segments.push({ text: message.slice(cursor), highlighted: false });
  return segments;
}